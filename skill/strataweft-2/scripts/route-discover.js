'use strict';
const {round,move}=require('./core');
const {xy,range}=require('./motion'),M=require('./route-motion'),{arc}=require('./route-space');
// Compare with an unladen traveller who already has the same movement kit.
// No narrative flag may be gained or spent on this comparison route.
function freeDistances(g,start,skills=g.initial){
 const dist=new Map([[start,0]]),pending=new Set([start]),prior=new Map();
 const known=new Set(skills);
 const plain=g.edges.filter(e=>!['use','visit','rest'].includes(e.kind)&&!e.link&&!e.found&&
   (e.need||[]).every(k=>k.startsWith('skill.')&&known.has(k))&&
   (e.not||[]).every(k=>k===g.escort||k===g.cargo)&&!e.any&&!e.threshold&&!e.once&&
   !e.set?.length&&!e.clear?.length&&!e.flip?.length&&!e.within&&!e.timer);
 while(pending.size){
   let n;for(const x of pending)if(!n||dist.get(x)<dist.get(n))n=x;
   pending.delete(n);
   for(const e of plain)if(e.from===n&&dist.get(n)+e.length<(dist.get(e.to)??Infinity)){
     dist.set(e.to,dist.get(n)+e.length);prior.set(e.to,e);pending.add(e.to);
   }
 }
 dist.pathTo=end=>{
   const path=[];
   while(end!==start){
     const via=prior.get(end);if(!via)return null;
     path.push(via.id);end=via.from;
   }
   return path.reverse();
 };
 return dist;
}
function scan(sc,g,progression){
 const skills=progression.available.map(k=>'skill.'+k);
 const flags=new Set([...g.initial,...skills]);
 const st={flags,time:0},f=M.field(sc,g,flags),free=new Map();
 const planned=new Set(g.edges.map(e=>e.from+'>'+e.to));
 const sequences=['jump',...['jump2','jump3','dash','dash2'].filter(id=>skills.includes('skill.'+id))];
 const points=Object.entries(g.nodes).filter(([k])=>!['street'].includes(k));
 const proposals=[],refused=[],accepted=[];
 let tested=0;
 for(const [a,p] of points)for(const [b,q] of points){
   if(a===b||planned.has(a+'>'+b)||Math.abs(p[2]-q[2])>2.1||xy(p,q)>10||xy(p,q)<1.39)continue;
   if(!free.has(a))free.set(a,freeDistances(g,a,skills));
   const before=free.get(a).get(b)??Infinity;
   if(before<range(p,q)*1.24)continue;
   const modes=['walk',...sequences.filter(k=>Math.abs(M.reach(M.jumpPlan(k),p[2]-q[2])-xy(p,q))<.53)];
   for(const mode of modes){
     const jump=mode!=='walk',need=jump&&mode!=='jump'?['skill.'+mode]:[];
     const e={from:a,to:b,kind:jump?'jump':'walk',via:[],need,...jump?{sequence:M.jumpPlan(mode)}:{}};
     tested++;
     const t=M.transfer(f,g,e,st,st,{quick:true});
     if(!t.ok)continue;
     const item={from:a,to:b,mode,length:t.length};
     if(!Number.isFinite(before)){
       refused.push({...item,reason:'protected'});break;
     }
     if(before-t.length<Math.max(1,before*.08))continue;
     if(jump&&!M.calibrate(f,g,e,st,st).ok)continue;
     proposals.push({e,item:{...item,previous:round(before),saving:round(before-t.length)}});break;
   }
 }
 proposals.sort((a,b)=>b.item.saving-a.item.saving);
 for(const {e,item} of proposals){
   // Exclude redundant discoveries after a stronger shortcut was inserted.
   const key=[e.from,e.to].sort().join('|');
   if(accepted.some(a=>a.key===key))continue;
   if(accepted.some(a=>a.from===e.from&&a.mode===item.mode))continue;
   const owner=g.id==='$world'?sc.nodes[e.from].owner:Object.keys(g.elements).find(k=>g.elements[k].slot==='street');
   const edges=g.edges.length;
   const id='discovered.'+edges;
   arc(g,e.from,e.to,{...e,id,owner,found:true});
   accepted.push({...item,id,key});
 }
 const distances=n=>{
   if(!free.has(n))free.set(n,freeDistances(g,n,skills));
   return free.get(n);
 };
 const surfaces=require('./route-surfaces').discover(g,f,st,g.id==='$world'?sc.parts:g.parts,
   distances,skills,g.edges.length);
 // Do not publish a chord-length saving for a curved jump, steep ramp or
 // airborne arc. Replay both comparable segments with exactly the same kit.
 const registered=[],kept=new Set();
 for(const proposal of [...accepted,...surfaces.registered]){
   const {from,to}=proposal,prior=distances(from).pathTo(to),route=proposal.route||[proposal.id];
   const options={start:from,flags,finish:{node:to}};
   const before=prior&&M.replay(sc,g,prior,options),after=M.replay(sc,g,route,options);
   if(!before?.finished||!after.finished||before.distance-after.distance<Math.max(1,before.distance*.08)){
     refused.push({...proposal,reason:'not-shorter'});continue;
   }
   for(const id of route)kept.add(id);
   if(proposal.mode==='roof'&&proposal.owner===g.shelter?.owner){
     for(const id of route){
       const to=g.edges.find(e=>e.id===id).to;
       if(to.startsWith('surface.'))g.labels[to]=g.shelter.name;
     }
   }
   registered.push({...proposal,prior,previous:round(before.distance),length:round(after.distance),
       saving:round(before.distance-after.distance)});
 }
 g.edges=g.edges.filter(e=>!e.found||kept.has(e.id));
 prune(g);
 return {tested:tested+surfaces.tests,registered,
   protected:[...refused,...surfaces.rejected],surfaces:{roofs:surfaces.roofs,ledges:surfaces.ledges,tests:surfaces.tests}};
}
function prune(g){
 for(const k of Object.keys(g.nodes))if(k.startsWith('surface.')&&!g.edges.some(e=>e.from===k||e.to===k)){
   delete g.nodes[k];delete g.labels[k];
 }
}
function remove(g,why,report={}){
 const list=g.discovery.registered;
 if(!list.length)return;
 const legs=o=>o.route||[o.id];
 // Remove the last new crossing that participates in the counterexample.
 // A regional limit without a witness is rechecked after removing the
 // least useful candidate. Every iteration strictly reduces the graph.
 const blame=[...(report.failure?.steps||[]),...(report.errors||[]).map(e=>e.edge)].reverse();
 const suspect=blame.find(id=>list.some(o=>legs(o).includes(id)));
 const row=list.find(o=>legs(o).includes(suspect))||list.reduce((a,b)=>a.saving<b.saving?a:b);
 // A newly discovered hop can reach an optional lesson before its return
 // ability is available. Retract only the generated training pad and its
 // handle. Do not alter authored architecture or the skill schedule.
 const lesson=why==='ability-order'&&suspect&&g.training?.find(t=>t.point===report.failure?.node&&row.to===t.point);
 if(lesson&&!lesson.deployedBy){
   const skill='skill.'+lesson.id,point=g.nodes[lesson.point];
   const owner=g.edges.find(e=>e.id===lesson.edge)?.owner;
   const pieces=g.parts.filter(p=>p.owner===owner&&xy(p.p,point)<.85);
   if(!report.failure.flags.includes(skill)&&pieces.some(p=>p.physics==='floor')&&
      pieces.every(p=>!p.show&&!p.hide)&&g.edges.filter(e=>!e.found&&e.to===lesson.point).every(e=>e.need?.includes(skill))){
     lesson.deployedBy=skill;
     for(const p of pieces)p.show=skill;
     for(const c of list.filter(c=>c.to===lesson.point||c.from===lesson.point)){
       c.after=skill;
       c.needs=[...new Set(legs(c).flatMap(id=>g.edges.find(e=>e.id===id).need||[]).concat(skill))];
       for(const e of g.edges)if(legs(c).includes(e.id))e.need=c.needs;
     }
     g.discovery.protected.push({from:row.from,to:row.to,mode:row.mode,reason:why,stage:report.stage,
        deferred:skill,failure:report.failure});
     return;
   }
 }
 g.discovery.protected.push({...row,reason:why,stage:report.stage,failure:report.failure});
 g.discovery.registered=list.filter(c=>c!==row);
 g.edges=g.edges.filter(e=>!legs(row).includes(e.id));
 prune(g);
}
module.exports={scan,freeDistances,remove};
