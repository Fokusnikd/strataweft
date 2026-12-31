/* Offline analysis of an already compiled world. The reader never loads the
 * authoring catalogue or makes planning decisions. CommonJS tests and the
 * standalone viewer deliberately share the same experiment and replay code. */
const RouteLab=((S,M,Motion)=>{
'use strict';
const has=(r,k)=>!!r&&Object.hasOwn(r,k),arr=Array.isArray;
const geo=p=>arr(p)&&p.length===3&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<1e6);
const models=exp=>[exp.main,...exp.districts].filter(r=>r?.nodes);
function validate(w){
 const x=w.exploration;
 if(!x){if(w.lock?.topology&&!w.preview)throw Error('Missing route data / Нет маршрутов');return w}
 const scene=w.snapshots.at(-1);
 const require=(ok,id)=>{if(!ok)throw Error('Маршруты / Routes · '+id)};
 require(x.schema==='strataweft.routes/1'&&x.phase===scene.phase.id&&x.library===w.lock.topology&&
   arr(x.districts)&&x.main?.id==='$world'&&x.summary?.status==='pass'&&arr(x.progression?.order),'version');
 const seen=new Set();
 for(const g of models(x)){
   require(g&&typeof g.id==='string'&&!seen.has(g.id)&&has(g.nodes,g.start)&&g.audit?.status==='pass'&&
      arr(g.initial)&&arr(g.parts)&&arr(g.edges)&&arr(g.marks)&&arr(g.audit.path)&&g.finish&&
      (g===x.main||has(scene.entities,'zone:'+g.site)&&g.site===g.id&&arr(g.decisions)),g.id);
   seen.add(g.id);
   const valid=id=>has(g.elements,id)||has(scene.entities,id);
   for(const [k,pos] of Object.entries(g.nodes))require(geo(pos),k);
   const used=new Set();
   for(const [id,el] of Object.entries(g.elements))require(id===el.id&&el.site===g.site&&
      !has(scene.entities,id)&&id.startsWith('route:')&&typeof el.name==='string',id);
   for(const e of g.edges){
     require(typeof e.id==='string'&&!used.has(e.id)&&has(g.nodes,e.from)&&has(g.nodes,e.to)&&valid(e.owner)&&
       arr(e.via)&&e.via.every(geo)&&e.length>=0&&e.length<1e5&&(!e.handle||geo(e.handle))&&(!e.aim||geo(e.aim))&&
       (e.kind!=='visit'||x.districts.some(d=>d.nodes&&d.site===e.district&&has(d.nodes,e.arrival||'street')&&
          Motion.range(g.nodes[e.from],d.nodes.street)<.001&&Motion.range(g.nodes[e.to],d.nodes[e.arrival||'street'])<.001))&&
       (e.kind!=='ride'||e.car?.period<=600&&M.boarding(e.car))&&
       (e.timer==null||Number.isInteger(e.timer)&&e.timer>0&&e.timer<=180)&&
       (e.ticks==null||Number.isSafeInteger(e.ticks)&&e.ticks>0)&&
       (!e.within||Number.isInteger(e.within)&&e.within>0&&e.within<=180)&&
       ['need','not','set','clear','flip','count'].every(k=>!e[k]||arr(e[k])&&e[k].every(a=>typeof a==='string')),e.id);
     used.add(e.id);
   }
   for(const p of g.parts){
     const size=['box','prop'].includes(p.type)?p.size:p.type==='run'&&geo(p.end)?[p.w,p.d,Motion.xy(p.p,p.end)]:null;
     require(valid(p.owner)&&geo(p.p)&&geo(size)&&size.every(n=>n>0&&n<2e4)&&
        (p.type==='run'?(size[0]+size[2])**2<4e6:size[0]*size[1]<4e6)&&
        (!p.physics||['solid','barrier','floor','water'].includes(p.physics))&&
        (p.angle===undefined||Number.isFinite(p.angle)),p.owner);
   }
   for(const m of g.marks)require(valid(m.owner)&&has(g.nodes,m.node)&&geo(m.at),m.node);
   for(const v of g.audit.signals||[])require(geo(v.eye)&&geo(v.point)&&valid(v.owner)&&has(g.nodes,v.from)&&
     has(g.nodes,v.to)&&(!v.path||arr(v.path)&&v.path.every(k=>used.has(k))),g.id+' · sight');
   for(const t of g.terrain||[])require(valid(t.owner)&&geo([...t.p,t.base])&&t.step>0&&
     Number.isInteger(t.rows)&&Number.isInteger(t.cols)&&t.rows>0&&t.cols>0&&t.rows*t.cols<2e5&&
     t.cut?.length===t.rows*t.cols&&t.heights?.length===(t.rows+1)*(t.cols+1)&&t.heights.every(Number.isFinite),t.owner);
   require(g.audit.path.every(id=>used.has(id)),g.id);
 }
 return w;
}
function base(sc,x,g){
 const others=models(x).filter(m=>m!==g);
 return {...sc,parts:sc.parts.concat(others.flatMap(m=>m.parts)),terrain:sc.terrain.concat(others.flatMap(m=>m.terrain||[])),
   projected:others.map(m=>m.id),exploration:x};
}
function project(w){
 const sc=w.snapshots.at(-1),exp=w.exploration;
 if(!exp)return sc;
 const out=base(sc,exp,null);
 out.entities={...sc.entities};out.views=[...sc.views];
 for(const g of exp.districts.filter(r=>r.nodes)){
   const parent='zone:'+g.id,zone=sc.entities[parent],ids=Object.keys(g.elements);
   out.entities[parent]={...zone,children:zone.children.concat(ids)};
   for(const [id,r] of Object.entries(g.elements)){
     const places=g.parts.filter(p=>p.owner===id).map(p=>p.p);
     const at=places.length?[0,1,2].map(i=>places.reduce((n,p)=>n+p[i],0)/places.length):g.nodes.in;
     out.entities[id]={...r,id,parent,at,children:[],kind:'passage',site:g.site,
       properties:{},decisions:[],name:r.name||g.name};
   }
   out.views.push({name:g.name+' · '+(w.language==='ru'?'Проходы':'Passages'),owner:'route:'+g.id+':street',
     at:M.mix(g.nodes.in,g.nodes.out,.5),yaw:.2,pitch:-1,span:49});
 }
 return out;
}
function presets(g){
 if(g.id==='$world')return [{id:'main',path:g.audit.path},...g.audit.examples.map(t=>({
    id:'link:'+t.id,label:t.name,closed:t.closed,path:t.path}))];
 return [{id:'tour',path:g.audit.path},...g.audit.approaches.map((a,i)=>({
    id:'side:'+a.side,side:i,ban:a.block,finish:{node:'out'},path:a.path}))];
}
function stages(x,g,n){
 const keys=x.progression.order.slice(0,n).map(o=>'skill.'+o.id);
 return [...g.initial.filter(v=>!v.startsWith('skill.')),...x.progression.initial.map(k=>'skill.'+k),...keys];
}
function options(world,g,config,preset){
 const x=world.exploration,initial=config.flags??stages(x,g,config.stage??(g===x.main?0:x.progression.order.length));
 const flags=new Set(initial),without=new Set(config.without||[]),ban=new Set([...(preset.ban||[]),...config.ban||[]]);
 if(without.has('jump2'))without.add('jump3');
 if(without.has('dash'))without.add('dash2');
 if(preset.closed){flags.add('close:'+preset.closed);ban.add(preset.closed)}
 for(const l of world.snapshots.at(-1).links)if(ban.has(l.id))flags.add(l.gate);
 for(const e of g.edges)if(ban.has(e.id))for(const key of e.set||[])flags.delete(key);
 for(const [key,v] of Object.entries(config.switches||{}))if(v)flags.add(key);else flags.delete(key);
 if(!config.time)for(const flag of g.temporary||[])flags.delete(flag);
 for(const skill of without)flags.delete('skill.'+skill);
 const finish=config.goal?{node:config.goal}:preset.finish||g.finish;
 const start=config.start||g.start;
 return {flags:[...flags],start,ban,without,time:config.time??0,finish,explain:true};
}
// A change of state invalidates previous testimony. Search and execute a new
// path. Unreachable positions and the first failing old command are separate.
function examine(w,req={}){
 const exp=w.exploration,sc=w.snapshots.at(-1);
 const g=models(exp).find(q=>q.id===req.model)||exp.main;
 const f=base(sc,exp,g),sets=presets(g);
 const assembled=M.field(f,g),measure=M.sweeper(assembled,g);
 const visitPaths=new Map();
 const custom=!!req.goal||!!req.start;
 const rows=[];
 if(req.goal&&!has(g.nodes,req.goal))throw Error('Unknown destination');
 for(const p of custom?[{id:'custom',path:req.remaining}]:sets){
   const opt=options(w,g,req,p);
   if(!has(g.nodes,opt.start))throw Error('Unknown origin');
   let r;
   const visits=new Map();
   const pass=(e,st,next)=>{
     if(e.kind!=='visit')return measure(e,st,next).test.ok;
     const key=e.id+':'+S.stateKey(st);
     if(!visits.has(key))visits.set(key,M.solveVisit(f,e,st,{...opt,visitPaths},assembled).ok);
     return visits.get(key);
   };
   // Restrict only the outbound comparison to one branch. A revoked branch
   // is a test case, not an assertion that every side room has an exit.
   const a=S.run(g,{...opt,pass,limit:req.limit});
   if(a.path)r=M.replay(f,g,a.path,{...opt,visitPaths});
   const prior=p.path&&M.replay(f,g,p.path,{...opt,visitPaths});
   const status=a.status==='unknown'?'unknown':!a.path?'blocked':!r.ok||!r.finished?'invalid':
     a.unsafe&&!p.ban&&!p.closed&&!custom?'trap':'pass';
   const seen=new Set(a.observed);
   const trouble=prior&&!prior.ok?prior:r&&!r.ok?r:null;
   const why=trouble?{id:trouble.blocked,reason:trouble.reason,at:trouble.state.node}:
       !a.path?{at:a.failure?.node,reason:Object.values(a.blocks).find(n=>!['closed','already'].includes(n))||'closed'}:null;
   const unreachable=Object.keys(g.nodes).filter(k=>!seen.has(k));
   rows.push({...p,opt,status,why,path:a.path||[],steps:r?.frames||[],result:r,states:a.states,unsafe:a.unsafe,
     failure:a.failure,seen,unreachable,distance:r?.distance??0,changed:!!p.path&&JSON.stringify(a.path)!==JSON.stringify(p.path)});
 }
 const primary=rows.find(r=>r.id===req.route)||rows[0];
 return {g,rows,primary,models:models(exp),sc:f};
}
// Flatten nested visits for the timeline without dropping the parent state.
// An event at a control is applied after its command has completed.
function sequence(exp,g,row){
 let total=0;
 const seq=[],start=S.initial(g,row.opt);
 function expand(graph,steps,initial,outer=[],parent=null){
   let current=initial;
   for(const [index,r] of steps.entries()){
     const e=graph.edges.find(a=>a.id===r.id);
     if(e.kind==='visit'&&r.action.frames?.length){
       const local=exp.districts.find(a=>a.site===e.district);
       expand(local,r.action.frames,{node:'street',flags:current.flags,time:0},[],index);
       seq.at(-1).flags=r.flags;
       seq.at(-1).parentEnd=true;
     }else{
       const action=r.action,duration=Math.max(.46,action.seconds||0),trace=action.trace||[graph.nodes[e.from],graph.nodes[e.to]];
       seq.push({model:graph.id,e,index,parent,from:total,to:total+duration,trace,action,before:[...new Set([...outer,...current.flags])],
          flags:[...new Set([...outer,...r.flags])],time:r.time,initial:current.time});
       total+=duration;
     }
     current={node:r.end,flags:new Set(r.flags),time:r.time};
   }
 }
 expand(g,row.steps,start);
 function at(t){
   const j=seq.findIndex(q=>q.to>t+.00001),i=j<0?seq.length-1:j;
   if(i<0)return {point:g.nodes[start.node],index:0,flags:[...start.flags],node:start.node,time:start.time};
   const frame=seq[i],dt=t-frame.from,done=t>=total-.00001;
   const part=frame.action.platform,scale=Math.max(.01,frame.to-frame.from-(part?.wait||0));
   const f=Math.max(0,Math.min(1,(dt-(part?.wait||0))/scale));
   const point=M.interpolate(frame.trace,frame.e.kind==='transfer'?Number(f>=.65):f);
   return {point,frame,index:i,flags:done?frame.flags:frame.before,node:done?frame.e.to:frame.e.from,
      time:done?frame.time:frame.initial,progress:f,done};
 }
 return {steps:seq,total,at};
}
// Optional guided moves at real anchors in first-person inspection. The same
// collision code drives the proofs. Free walking elsewhere remains continuous.
class Controls{
 constructor(w,scene,walker){
   this.w=w;this.walker=walker;this.scene=scene;this.flags=walker.field.flags;
   this.clocks=new Map();this.guided=null;this.index=0;
   const x=w.exploration;
   this.graphs=models(x);
   // Resetting the walker cancels active timers. Never strand their
   // temporary flags in a permanent open state after returning to spawn.
   for(const g of this.graphs)for(const k of g.temporary||[])this.flags.delete(k);
   const all=Object.values(scene.actions);
   this.actions=new Map(all.map(r=>[r.id,r]));
   this.inputs=this.graphs.flatMap(g=>g.edges.filter(e=>!e.found&&e.kind!=='visit'&&
      (e.kind!=='walk'||e.set?.length||e.clear?.length)).map(e=>({g,e})));
 }
 get seconds(){return this.clocks.get(this.graph?.id)||0}
 note(){
   const p=this.walker.p;
   for(const g of this.graphs){
     if(g.target&&Motion.range(p,g.nodes[g.target])<.75)this.flags.add(g.visit||'$visited');
     if(g.id!=='$world'&&Motion.range(p,g.nodes[g.connection?.local||'street'])<.78&&S.satisfied(g.finish,this.flags))
       this.flags.add('@visit/'+g.site);
   }
 }
 choices(){
   if(this.guided)return [];
   this.note();
   const p=this.walker.p,items=[];
   for(const {g,e} of this.inputs){
     const a=this.actions.get(e.action),node=g.nodes[e.from];
     const distance=Motion.range(p,a?.at||node);
     if(a?!this.walker.field.can(a.id,p):distance>.96)continue;
     if(!a&&e.handle&&Motion.range(M.plus(p,[0,0,.67]),e.handle)>(e.range||1.55))continue;
     const state={node:e.from,flags:this.flags,time:this.clocks.get(g.id)||0};
     if(S.explain(e,state))continue;
     const name=e.label||g.labels[e.to]||g.elements[e.owner]?.name||e.kind;
     items.push({id:g.id+'/'+e.id,g,e,a,state,name,distance:distance+(e.kind==='use'&&e.flip?1:0)});
   }
   return items.sort((x,y)=>x.distance-y.distance||x.id.localeCompare(y.id));
 }
 closest(cycle=false){
   const choices=this.choices();
   if(!choices.length){this.index=0;return null}
   if(cycle)this.index++;
   this.index%=choices.length;
   const use=choices[this.index];use.count=choices.length;use.idx=this.index;return use;
 }
 begin(choice){
   if(!choice||this.guided)return {ok:false,reason:'range'};
   const found=this.choices().find(v=>v.id===choice.id);if(!found)return {ok:false,reason:'condition'};
   const {g,e,a,state}=found,after=S.advance(g,state,e);
   if(!after)return {ok:false,reason:'blocked'};
   const f=this.walker.field,p=this.walker.p,node=g.nodes[e.from];
   // The user must actually be able to reach the intervention point from
   // this side. Merely standing across the wall within trigger radius fails.
   if(!a){
     const at=f.walk(p,node[0]-p[0],node[1]-p[1]);
     if(Motion.range(node,at)>.21)return {ok:false,reason:'side'};
   }
   const test=M.transfer(f,g,e,state,after);f.flags=this.flags;
   if(!test.ok)return test;
   this.graph=g;
   this.guided={state,after,test,e,elapsed:0};
   this.index=0;
   if(e.kind==='use')this.finish(false);
   return {ok:true,name:a?.reward||found.name,guided:!!this.guided};
 }
 finish(move){
   const {after}=this.guided;this.guided=null;
   if(this.flags!==after.flags){this.flags.clear();for(const k of after.flags)this.flags.add(k)}
   this.clocks.set(this.graph.id,after.time);
   if(move){
     const w=this.walker;
     w.p=this.graph.nodes[after.node].slice();w.safe=w.p.slice();w.v=w.jumps=w.dashes=0;w.flying=false;
   }
   this.walker.skills=M.kit(this.scene.player,this.flags);this.note();
 }
 tick(dt){
   const step=this.guided;
   let changed=false;
   for(const [id,time] of this.clocks){
     if(time<=0||step&&id===this.graph.id)continue;
     this.clocks.set(id,Math.max(0,time-dt));
     if(time<=dt){
       for(const k of this.graphs.find(g=>g.id===id).temporary)this.flags.delete(k);
       if(step)for(const k of this.graphs.find(g=>g.id===id).temporary)step.after.flags.delete(k);
       changed=true;
     }
   }
   if(!step)return changed;
   const {test,e}=step;
   step.elapsed+=dt;
   const wait=test.platform?.wait||0;
   const k=Math.min(1,Math.max(0,(step.elapsed-wait)/Math.max(.001,test.seconds-wait)));
   this.walker.p=M.interpolate(test.trace,e.kind==='transfer'?Number(k>=.68):k);
   if(k>=1)this.finish(true);
   return true;
 }
}
return {validate,base,models,project,presets,examine,stages,options,sequence,Controls};
})(typeof module!=='undefined'?require('./route-search'):RouteSearch,typeof module!=='undefined'?require('./route-motion'):RouteMotion,typeof module!=='undefined'?require('./motion'):Motion);
if(typeof module!=='undefined')module.exports=RouteLab;
