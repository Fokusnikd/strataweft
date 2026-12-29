'use strict';
const assert=require('node:assert/strict');
const tools='../skill/strataweft-2/scripts/';
const {example}=require(tools+'world');
const {compile}=require(tools+'compile');
const {Motion}=require('./renderer').context();
const {Walk,auditEdges}=require(tools+'proof');
const {lerp}=require(tools+'space');
function test(){
 const latest=id=>compile(example(id)).snapshots.at(-1);
 const cups=latest('cups'),arms=cups.parts.filter(t=>['shore:yard','gorge:city.yard'].includes(t.owner)&&t.physics==='water');
 assert.ok(arms.some(p=>p.owner==='shore:yard')&&arms.some(p=>p.owner==='gorge:city.yard'));
 const riverLevel=Number((arms[0].p[2]+arms[0].size[2]).toFixed(4));
 for(const p of arms){
   assert.ok(Math.abs(p.p[2]+p.size[2]-riverLevel)<.0001);
   assert.ok(Motion.active(p,new Set())&&Motion.active(p,new Set(['sluice','valve'])));
 }
 const open=latest('river'),field=new Motion.Field(open),poly=open.links[0].path;
 assert.ok(open.entities['saddle:spring.basin']&&!open.entities['gorge:spring.basin']);
 const shoulders=[];
 for(const j of [3,5,6]){
   const middle=field.settle(lerp(poly[j],poly[j+1],.5));
   const on=field.floor(...middle);
   assert.equal(on.owner,open.links[0].owner);
   const q=field.walk(middle,0,4.7);
   assert.ok(Math.abs(q[1]-middle[1]-4.7)<.001);
   assert.equal(field.floor(...q).owner,'saddle:spring.basin');
   const back=field.walk(q,0,-4.7);
   assert.ok(Motion.range(back,middle)<.001);
   shoulders.push([j,4.7]);
 }
 const arid=example('valley');arid.sites[1].terrain='plain';arid.links[0].kind='pass';
 const pass=compile(arid).snapshots.at(-1);
 assert.equal(pass.entities['saddle:shares.market'].properties.terrain,'pass');
 assert.equal(pass.terrain.at(-1).mat,'sand');
 assert.deepEqual(auditEdges(pass),[]);
 arid.links[0].kind='bridge';
 const bridge=compile(arid).snapshots.at(-1);
 assert.equal(bridge.entities['gorge:shares.market'].properties.water,false);
 assert.ok(!bridge.parts.some(t=>t.physics==='water'&&t.owner==='gorge:shares.market'));
 const pier=latest('marsh'),channel=pier.parts.find(p=>p.owner==='jetty:keep'&&p.physics==='water');
 const blocked=new Motion.Field(pier);
 const z=blocked.floor(channel.p[0],channel.p[1],.2).z;
 assert.equal(blocked.collision(channel.p[0],channel.p[1],z),channel.owner);
 const dock=new Walk(pier).go('keep.jetty').end();
 const priory=new Walk(latest('enclosure')).go('keep.lodge.priory').end();
 assert.ok(dock.drift===0&&priory.drift===0);
 const quarry=compile(example('quarry'));
 const cavern='pass.cave';
 for(const sc of quarry.snapshots){
   assert.equal(sc.entities['cave:pass'].origin,null);
   assert.equal(sc.entities['cave:pass'].parent,'terrain:pass');
   assert.deepEqual(auditEdges(sc),[]);
   const point=sc.nodes[cavern].at,f=new Motion.Field(sc);
   assert.equal(f.collision(...point),null);
   assert.equal(f.collision(point[0],point[1],point[2]+2.67),'cave:pass');
 }
 const walk=new Walk(quarry.snapshots.at(-1)).go(cavern).go(cavern+'.far').end();
 assert.ok(walk.steps.some(s=>s.id===cavern+'.in')&&walk.steps.some(s=>s.id===cavern+'.out'));
 assert.equal(walk.drift,0);
 for(const text of ['Храм у пещеры','The cave beside the temple']){
   assert.equal(require(tools+'interview').propose(text).source.sites[0].cave,true);
 }
 const catalogue=require(tools+'library').library();
 let approaches=0;
 for(const use of ['Храм','Город','Кладбище','Крепость','Архив','Мастерская ремонта','Завод','Рынок','Обсерватория','Источник']){
   for(const text of [use+' и пещера','Деревня, далее '+use+' и пещера в горах']){
     for(const seed of [2,6,13,21,37]){
       const source=require(tools+'interview').propose(text,{seed}).source;
       const scene=compile(require(tools+'intent').complete(source,catalogue).source).snapshots.at(-1);
       assert.ok(scene.edges.some(e=>e.id.endsWith('.cave.approach')));
       assert.deepEqual(auditEdges(scene).filter(e=>e.edge.includes('.cave')),[],text+' '+seed);
       approaches++;
     }
   }
 }
 return {cave:walk.length,approaches,riverLevel,unaffectedBySluice:arms.length,shoulders,passChecked:true,dryGorge:true,
   pier:dock.length,priory:priory.length};
}
if(require.main===module)console.log(test());
module.exports={test};
