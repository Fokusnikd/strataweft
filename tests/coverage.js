'use strict';
const assert=require('node:assert/strict');
const base='../skill/strataweft-2/scripts/';
const {asset,clone,stable,digest,isText}=require(base+'core');
const {library,patterns,fire}=require(base+'library');
const {checkStory,stateAt}=require(base+'contract');
const {compile}=require(base+'compile');
const {auditEdges,route}=require(base+'proof');
const {example}=require(base+'world');
const L=library();
const histogram=(rows,prop)=>rows.reduce((bag,x)=>{const k=prop(x);bag[k]=(bag[k]||0)+1;return bag},{});
function evidence(){
 const cards=Object.values(L.cards),families=Object.values(L.families).filter(f=>f.members.length);
 assert.equal(cards.length,769);assert.equal(L.lenses.length,84);assert.equal(Object.keys(L.members).length,398);
 const citations=new Set(),roles={},plans=new Set();
 for(const c of cards){
   assert.ok(c.use&&c.use.role&&isText(c.use.limit)&&isText(c.use.effect),c.id);
   assert.equal(c.use.application,c.scope?'family':'analogy',c.id);
   assert.equal(!!L.members[c.id],!!c.scope,c.id);
   const row=L.describe(c.id);assert.equal(row.id,c.id);
   assert.ok(row.bibliography.length,c.id);
   for(const s of row.bibliography){assert.match(s.url,/^https?:\/\//);citations.add(s.url)}
 }
 for(const f of families){
   assert.ok([f.ru,f.en,f.avoid,f.requires,f.plan,f.inference,f.section].every(isText),f.id);
   assert.ok(f.span.every(n=>n>0)&&f.rise>0);
   assert.ok(f.rooms.every(r=>r.length===2&&r.every(isText)),f.id);
   for(const key of f.members)assert.equal(L.family(key).id,f.id);
   assert.ok(f.sources.length);
   for(const s of f.sources){assert.ok(s.title&&s.note);assert.match(s.url,/^https?:\/\//);plans.add(s.url)}
 }
 for(const h of [...Object.values(L.horizons),...L.lenses]){
   assert.ok(h.evidence.length&&h.evidence.every(k=>L.cards[k]),h.id);
 }
 for(const p of Object.values(L.programs))for(const id of p.models)assert.ok(L.family(id).id);
 return {cards:cards.length,chapters:histogram(cards,c=>c.chapter),roles:histogram(cards,c=>c.use.role),
    sources:Object.values(L.sources).reduce((n,x)=>n+Object.keys(x).length,0),citedURLs:citations.size,
    horizons:Object.keys(L.horizons).length,lenses:L.lenses.length,scope:histogram(cards.filter(c=>c.scope),c=>c.scope),
    families:families.length,forms:histogram(families,r=>r.pattern),planURLs:plans.size,wayfindingSources:Object.keys(L.navigation).length};
}
const horizonByPeriod={early:'stores',ancient:'works',traditional:'craft',regional:'craft',medieval:'craft',earlymodern:'print',
  interwar:'power',industrial:'industry',postwar:'automatic',contemporary:'network',late:'network',demonstrator:'autonomy'};
function specimen(type){
 const c=L.cards[type],f=L.family(type),purpose=c?.group||Object.values(L.programs).find(p=>p.models.includes(type))?.purpose||'work';
 const terrain=({'arch.rockchurch':'cliff','arch.floodhouse':'bank','arch.raisedgranary':'bank','arch.portoffices':'bank',
   'hall.circular-palace':'ridge','hall.unfinished-marsh':'marsh'})[type]||'plain';
 const h={from:'seen',name:c?.name_ru||f.ru,change:'found',purpose,type};
 if(type==='arch.tulou')h.patron='community';
 if(type==='arch.communitycemetery'){h.use='open';h.belief='remembrance'}
 if(type==='modern.sciencegrid')h.use='distributed';
 if(type==='modern.physicsdata')h.supply='network';
 if(type==='arch.portoffices')h.supply='water';
 return {schema:'strataweft.story/2',language:'ru',title:'Пробный участок',story:'Отдельная модель назначения и границ.',seed:32,
   phases:[{id:'seen',name:'Период',event:'Возведение',horizon:horizonByPeriod[c?.period]||'craft',culture:'local'}],
   cultures:[{id:'local',name:'Участники',motive:'Удержать место'}],
   sites:[{id:'base',name:'Участок',region:'Округа',terrain,height:1,purpose:'Проверить назначение',history:[h]}],
   player:{start:'base',jumps:1,dashes:0}};
}
function verifyAccess(scene,tag){
 const flags=new Set(),errors=auditEdges(scene,flags);
 assert.equal(errors.length,0,tag+' '+JSON.stringify(errors[0]));
 for(const node of Object.values(scene.nodes))assert.ok(route(scene,scene.start,node.id,flags),tag+' unreachable '+node.id);
 for(const e of Object.values(scene.entities)){
   if(e.id!=='world')assert.ok(scene.entities[e.parent].children.includes(e.id));
   if(e.variant)assert.ok(scene.samples[e.variant]);
 }
 for(const a of scene.parts)assert.ok(scene.entities[a.owner]&&a.p.every(Number.isFinite));
}
function matrix(){
 const results=[],bad=[];
 let partial=0,landmarks=0,blocked=0;
 for(const id of [...Object.keys(L.members),...Object.keys(L.families).filter(k=>!L.families[k].members.length)]){
  try{
    const s=specimen(id),z=s.sites[0],h=z.history[0],f=L.family(id);
    const db=checkStory(s),r=stateAt(s,db,z,0),sc=compile(s).snapshots[0];
    assert.equal(r.family.id,f.id);assert.equal(sc.sites[0].programme.pattern,f.pattern);
    const e=sc.entities['building:base'],area=e.area;
    assert.equal(e.type,id);assert.ok(area.width>0&&area.depth>0);
    const rooms=o=>Object.values(o.entities).filter(e=>e.kind==='room');
    verifyAccess(sc,id);
    const roomCount=rooms(sc).length;
    if(r.significance==='landmark'){
      assert.equal(roomCount,0,id);assert.equal(area.floors,0);
      if(r.scope==='network'||f.pattern==='linear')assert.ok(area.network>0);
      assert.ok(Object.values(sc.entities).some(e=>['network','district','structure'].includes(e.kind)));
      h.significance='full';assert.throws(()=>compile(s),/корпус/);delete h.significance;
      landmarks++;
    }else{
      const isRound=r.brief.shape==='round',plaza=r.brief.name==='park',high=!!e.access;
      assert.ok(roomCount>=(isRound?1:2)&&area.floors>0);
      const special=f.pattern==='tower';
      const parts=(s)=>Object.values(s.entities).filter(x=>['room','sector','court'].includes(x.kind));
      for(const i of special?[1,2]:[0,1,2,3,4])assert.ok(parts(sc).some(x=>x.name===f.rooms[i][0]),id+' role '+i);
      if(isRound)assert.equal(roomCount,1);
      if(plaza){
        const c=sc.entities['plaza:base'];
        assert.ok(c?.properties.openSky&&c.kind==='court');
        assert.ok(!sc.parts.some(v=>v.owner===c.id&&v.type==='roof'));
      }
      if(high)assert.ok(sc.nodes['base.roof']&&sc.nodes['base.lip']);
      if(['cluster','terrace'].includes(f.pattern)&&!high)assert.ok(Object.values(sc.entities).filter(x=>x.kind==='wing').length===(plaza?4:5));
      if(f.pattern==='terrace')assert.ok(Object.values(sc.entities).some(e=>e.kind==='terrace'));
      if(special)assert.ok(Object.values(sc.entities).filter(x=>x.kind==='level').length>=2);
      h.significance='partial';s.seed=73;
      const part=compile(s).snapshots[0];verifyAccess(part,id+' partial');
      if(isRound)assert.equal(parts(part).length,parts(sc).length-2);
      else assert.ok(rooms(part).length>0&&rooms(part).length<=(special?3:roomCount-1),id);
      h.significance='landmark';const facade=compile(s).snapshots[0];verifyAccess(facade,id+' landmark');assert.equal(rooms(facade).length,0);
      delete h.significance;partial++;
    }
    z.boundary=[area.width-.2,area.depth];assert.throws(()=>compile(s),/доступно/,id);blocked++;
    const main=e.applications.find(x=>x.ref===id);
    assert.ok(main?.entity&&sc.parts.some(p=>p.owner===main.entity),id+' visible activity');
    assert.equal(sc.entities[main.entity].role,r.brief.mark);
    if(e.plan?.required&&Array.isArray(e.plan.forbidden)){
       const door=(a,b)=>sc.entities['door:base.'+a+'-'+b];
       for(const [a,b] of e.plan.required)assert.ok(door(a,b)?.connects?.length===2,id+' mandatory door');
       for(const [a,b] of [...e.plan.forbidden,...e.plan.partitions])assert.ok(!door(a,b),id+' prohibited door');
    }
    const nodes=Object.values(sc.nodes),number=id=>nodes.findIndex(q=>q.id===id);
    const graph={start:number(sc.start),nodes:nodes.map(n=>({p:n.at,label:sc.entities[n.owner].name,role:n.role})),
      edges:sc.edges.map(e=>[number(e.a),number(e.b),e.via||[]])};
    assert.ok(graph.start>=0&&graph.edges.every(([a,b])=>a>=0&&b>=0));
    results.push({id,graph,mark:main.mark,placement:main.status,slot:main.actual,requested:main.requested,factor:main.factor,levels:e.realized.section.map(x=>x.z),
      doors:e.realized.doors,roles:Object.keys(e.realized.hosts),policy:e.plan?.policy,shape:e.plan?.layout||e.access?.actual||r.family.pattern,brief:r.brief.name,topology:require('./comparison').connectivity(sc),family:r.family.id,form:f.pattern,detail:r.significance,rooms:roomCount,scope:r.scope,
      edges:sc.edges.length,extent:[area.width,area.depth],network:area.network,geometry:digest(sc.parts)});
  }catch(err){bad.push([id,err.message.slice(0,170)])}
 }
 assert.equal(bad.length,0,JSON.stringify(bad.slice(0,12)));
 return {members:results.length-7,prototypes:7,partial,landmarks,undersized:blocked,geometries:new Set(results.map(x=>x.geometry)).size,results};
}
if(require.main===module){
 console.log(JSON.stringify(evidence()));const {results,...summary}=matrix();console.log(summary);
}
module.exports={matrix,specimen,evidence,verifyAccess};
