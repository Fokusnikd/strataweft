'use strict';
const assert=require('node:assert/strict');
const base='../skill/strataweft-2/scripts/';
const {asset,digest,round,clone,move}=require(base+'core');
const {route,Walk,traverse,auditEdges}=require(base+'proof');
const {compile}=require(base+'compile');
const Motion=require(base+'motion');
const demo=name=>asset('../examples/'+name);
const last=w=>w.snapshots.at(-1);
const walkLength=(s,f,t,flags=[])=>round(route(s,f,t,new Set(flags)).reduce((n,x)=>n+x.e.length,0));
function verifyGates(scene,ids,withFlags=[]){
  const f=new Motion.Field(scene,new Set(withFlags));
  for(const id of ids){
    const e=scene.edges.find(e=>e.id===id);
    assert.ok(e,id);
    for(const forward of [true,false]){
      const p=scene.nodes[forward?e.a:e.b].at;
      const traffic=traverse(scene,f,p,e,forward);
      assert.ok(!traffic.ok&&traffic.blocked!=='edge',id+' must have a physical barrier '+JSON.stringify(traffic));
    }
  }
}
function walkCups(){
 const raw=demo('cups');
 for(const key of ['links','actions','mission'])assert.ok(!Object.hasOwn(raw,key));
 const s=require(base+'intent').complete(raw).source,w=compile(raw),scene=last(w);
 assert.deepEqual(compile(s),w);
 for(const f of w.snapshots)assert.deepEqual(auditEdges(f),[],f.phase.name);
 const W=a=>new Walk(scene,a);
 const proofs=[];
 for(const [closed,via,actions] of [
   ['channel','bridge',['city_trace','unbar','seam','chest','sluice','yard_trace','valve']],
   ['bridge','channel',['sluice','valve']]
 ]){
   const walk=W(['close:'+closed]);
   verifyGates(scene,[closed],['close:'+closed]);
   assert.deepEqual(auditEdges(scene,walk.field.flags),[]);
   for(const a of actions)walk.act(a);
   const p=walk.end(s.mission.goal);p.closed=closed;
   assert.ok(p.length>0&&p.drift<=.01);
   assert.deepEqual(p.actions,actions);assert.deepEqual(p.touched,[via]);
   assert.deepEqual(p.steps.filter(e=>e.link).map(e=>e.link),[via,via]);
   assert.ok(!p.steps.some(e=>e.id===closed||e.id.startsWith(closed+'.')));
   assert.deepEqual(auditEdges(scene,walk.field.flags),[]);
   proofs.push(p);
 }
 const facts=scene.entities;
 assert.equal(facts['poi:chest'].origin,null);
 assert.equal(facts['poi:chest'].availableFrom,'shrine');
 assert.equal(facts['poi:city_trace'].origin,'forge');
 assert.equal(facts['poi:city_trace'].availableFrom,'shrine');
 assert.equal(facts['poi:city_trace'].creator,'guild');
 assert.equal(facts['poi:valve'].availableFrom,'breach');
 assert.equal(facts['poi:valve'].origin,null);
 assert.equal(facts['chamber:city.archive'].origin,'forge');
 assert.equal(facts['chamber:city.archive'].firstSeen,'shrine');
 assert.equal(facts['belfry:city'].origin,'shrine');
 assert.equal(facts['grave:yard.0.0'].origin,'court');
 assert.equal(facts['lookout:city'].origin,'vow');
 const withDate=clone(s),dated=withDate.actions.find(a=>a.id==='chest');
 dated.made='forge';dated.maker='guild';
 assert.equal(last(compile(withDate)).entities['poi:chest'].origin,'forge');
 dated.made='breach';assert.throws(()=>compile(withDate),/after discovery/);
 const f=new Motion.Field(scene);
 verifyGates(scene,['city.shortcut','city.alcove','yard.drain.stairs']);
 assert.equal(f.can('unbar',scene.nodes['city.latch.outside'].at),false);
 for(const id of ['chest','valve','yard_trace'])assert.equal(f.use(id,scene.nodes[scene.actions[id].node].at),false);
 assert.equal(route(scene,scene.start,'yard.drain.end',f.flags),null);
 assert.equal(route(scene,scene.start,'city.alcove',f.flags),null);
 const before=walkLength(scene,'city.room.2',scene.start);
 const after=walkLength(scene,'city.room.2',scene.start,['unbar']);
 assert.ok(after<before*.9,'A one-sided door must save real distance');
 const reverse=W().act('unbar').end();
 assert.ok(reverse.steps.some(e=>e.id==='city.shortcut'));
 const flags=new Set(['unbar','seam','sluice','valve']);
 const ordinary=()=>scene.parts.filter(p=>Motion.active(p,flags)&&!['water:yard','poi:valve','receiver:yard','poi:sluice'].includes(p.owner));
 const dry=digest(ordinary());
 flags.delete('sluice');flags.delete('valve');
 assert.equal(digest(ordinary()),dry);assert.ok(flags.has('seam')&&flags.has('unbar'));
 // Same cabinet, different hosts, preserving distinct evidence of later handling.
 for(const [i,c] of w.snapshots.entries()){
   assert.equal(c.entities['item:old'].origin,'forge');
   assert.equal(c.entities['item:old'].repair.door,i>=3?'timber':undefined);
   assert.equal(!!c.entities['item:west'],i>=2);
   assert.equal(c.parts.some(t=>t.owner==='water:yard'),i===5);
   assert.equal(c.entities['building:city'].type,['arch.foundry','form.archive','form.archive','hall.resumed-cathedral','hall.resumed-cathedral','hall.resumed-cathedral'][i]);
   assert.equal(c.entities['building:yard']?.type,[undefined,undefined,'arch.dualwater','arch.dualwater','arch.hypogeum','arch.hypogeum'][i]);
   assert.deepEqual(c.sites[0].entry,w.layout.city.center);
   assert.equal(c.links.length,i>=2?2:0);
 }
 assert.equal(scene.entities['building:yard'].origin,'court');
 const changed=clone(s);changed.overrides={samples:{oak:{material:'clay'},sister:{material:'stone'}}};
 const c=last(compile(changed));
 for(const [a,b,mat] of [['left','right','clay'],['east','west','stone']]){
   const A=c.entities['item:'+a],B=c.entities['item:'+b];
   assert.equal(A.variant,B.variant);assert.equal(c.samples[A.variant].material,mat);
   for(const id of [a,b])assert.equal(c.parts.find(p=>p.owner==='item:'+id&&p.type==='prop').mat,mat);
 }
 assert.equal(c.entities['item:west'].condition,'damaged');
 assert.equal(c.entities['item:east'].condition,'intact');
 assert.equal(c.entities['item:left'].components.lock.initial,'locked');
 assert.equal(c.entities['item:right'].condition,'worn');
 assert.deepEqual(c.entities['item:old'],scene.entities['item:old']);
 return {proofs,before,after,phases:w.snapshots.map(x=>x.phase.id),approaches:scene.links.map(l=>[l.name,l.length])};
}
function river(){
 const s=demo('river'),open=last(compile(s)),variant=clone(s);
 variant.sites[0].history.at(-1).rights='monopoly';
 const locked=last(compile(variant));
 assert.equal(open.entities['class:spring'].name,'Класс с образцами');
 assert.equal(locked.entities['class:spring'].name,'Окно выдачи');
 for(const id of ['class:spring','booth:spring','bar:spring','poi:spring.permit']){
   assert.equal(locked.entities[id].origin,'now');assert.equal(locked.entities[id].creator,'ferrymen');
 }
 assert.equal(locked.entities['machine:regulator'].origin,'grid');
 assert.ok(!open.entities['bar:spring']&&locked.entities['bar:spring']);
 for(const k of ['terrain','links','player','hydraulics'])assert.deepEqual(open[k],locked[k]);
 assert.equal(route(locked,locked.start,'spring.room.1',new Set()),null);
 verifyGates(locked,['spring.entry']);
 const acc='spring.permit',w=new Walk(locked);
 assert.equal(w.field.use(acc,w.pos),false);
 w.act(acc);
 const p=w.go('spring.room.1').end(),q=new Walk(open).go('spring.room.1').end();
 assert.deepEqual(p.actions,[acc]); assert.deepEqual(q.actions,[]);
 for(const [scene,flags] of [[open,[]],[locked,[]],[locked,[acc]]])assert.deepEqual(auditEdges(scene,new Set(flags)),[]);
 const road=scene=>new Walk(scene).go('basin.square').end();
 assert.deepEqual(road(locked),road(open));
 const disconnected=clone(s);disconnected.machine.connected=false;
 const dry=last(compile(disconnected));
 assert.equal(dry.hydraulics.supply,false);
 assert.deepEqual(open.entities['machine:regulator'],dry.entities['machine:regulator']);
 assert.deepEqual(open.entities['class:spring'],dry.entities['class:spring']);
 assert.deepEqual(open.accounts,dry.accounts);
 assert.deepEqual(dry.parts,open.parts.filter(x=>!(x.owner==='outlet:regulator'&&['water','foam'].includes(x.mat))));
 const secular=clone(s);secular.sites[0].history.at(-1).belief='secular';
 assert.equal(last(compile(secular)).hydraulics.supply,true);
 const bad=clone(s);bad.machine.source=bad.machine.outlet;assert.throws(()=>compile(bad),/напора/);
 const plain=clone(s);plain.sites[0].history.at(-1).rights='open';plain.machine.skills.at(-1).teach=false;
 plain.sites[0].history.at(-1).rights='school';assert.throws(()=>compile(plain),/передать/);
 return {school:q.length,permit:p.length,road:road(open).length,residual:p.drift,gate:'bar:spring'};
}
if(require.main===module){
 const data=walkCups();for(const p of data.proofs){delete p.steps;delete p.trace}
 console.log(JSON.stringify({river:river(),cups:data},null,2));
}
module.exports={walkCups,river};
