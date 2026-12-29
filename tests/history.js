'use strict';
const assert=require('node:assert/strict');
const base='../skill/strataweft-2/scripts/';
const {asset,clone,digest,changes}=require(base+'core');
const {example}=require(base+'world');
const {checkWorld,review,approve,build}=require(base+'review');
const {compile}=require(base+'compile');
const {Walk,auditEdges,route}=require(base+'proof');
const {library,fire}=require(base+'library');
const {specimen}=require('./coverage');
const last=w=>w.snapshots.at(-1);
function ground(mode){
 const d=example('river'),h=d.sites[0].history;
 h[1].change=mode==='reopen'?'fill':mode;
 h[2].change=mode==='reopen'?'reopen':'reuse';
 return d;
}
function test(){
 const L=library(),seen=new Map(),negative=[],evidence=[];
 function cover(tag,w){
   for(const sc of w.snapshots){
     const world=Object.keys(sc.entities);
     for(const site of sc.sites){
       const z=sc.entities[site.owner];
       assert.deepEqual(z.effects.filter(x=>!x.key.startsWith('mark.')&&x.key!=='roofEntry').map(x=>x.key).sort(),Object.keys(z.properties).sort());
       for(const x of z.effects){
         assert.ok(x.source&&x.explanation&&x.mode,tag+' '+JSON.stringify(x));
         if(x.entity)assert.ok(sc.entities[x.entity]);
       }
     }
     for(const row of [...sc.decisions,...sc.sites.flatMap(a=>sc.entities[a.owner].decisions)]){
       if(!L.byRule[row.rule]||row.omitted||!Object.keys(row.applied).length)continue;
       if(!seen.has(row.rule))seen.set(row.rule,tag+'/'+sc.phase.id);
     }
   }
 }
 for(const r of Object.values(L.byRule)){
   assert.ok(fire(r,r.when),r.id);
   const without=clone(r.when);delete without[Object.keys(r.when)[0]];
   assert.equal(fire(r,without),false,r.id);negative.push(r.id);
   assert.ok(r.except&&r.target&&r.source.every(k=>L.cards[k]||L.navigation[k]));
   if(L.rules.includes(r)){
     const yes=L.resolve({horizon:'craft',...r.when}),no=L.resolve({horizon:'craft',...without});
     for(const [key,value] of Object.entries(r.set))assert.deepEqual(yes.values[key],value,r.id+' '+key);
     assert.ok(!no.log.some(v=>v.rule===r.id&&!v.omitted),r.id);
   }
 }
 const scenes={};
 for(const recipe of asset('../examples/index')){
   const d=example(recipe.id),w=build(approve(review(d)));checkWorld(w,false);cover(recipe.id,w);
   scenes[recipe.id]=last(w);
 }
 const clear=compile(ground('clear')),filled=compile(ground('fill')),reopen=compile(ground('reopen'));
 for(const [name,w] of Object.entries({clear,filled,reopen})){checkWorld(w);cover(name,w)}
 const fabric='fabric:spring',brace='brace:spring';
 assert.equal(last(clear).entities[fabric].properties.relation,'rock');
 assert.equal(last(filled).entities[fabric].properties.relation,'filled');
 assert.deepEqual(last(filled).parts.filter(p=>p.layer==='buried'),filled.snapshots[1].parts.filter(p=>p.layer==='buried'));
 for(const s of [last(clear),last(filled),reopen.snapshots[1]]){
   assert.ok(!s.nodes['spring.archive.low']&&!s.entities[brace]);
   assert.equal(s.entities[fabric].properties.enterable,false);
 }
 assert.equal(last(reopen).entities[brace].origin,'now');
 assert.equal(last(reopen).entities['chamber:spring.archive'].origin,'grid');
 assert.equal(last(reopen).entities[fabric].properties.relation,'braced');
 assert.ok(last(reopen).parts.some(p=>p.owner===brace&&p.physics==='solid'));
 const down=new Walk(last(reopen)).go('spring.archive.end').end();
 assert.ok(down.drift===0&&down.steps.some(x=>x.id==='spring.archive.stairs'));
 const impossible=ground('reopen');impossible.sites[0].history[1].change='clear';
 assert.throws(()=>compile(impossible),/сохранившегося/);
 assert.equal(last(clear).parts.some(p=>p.layer==='buried'),false);
 const cold=specimen('form.archive');cold.sites[0].climate='snow';
 const winter=compile(cold);cover('snow',winter);
 assert.equal(last(winter).entities['zone:base'].properties.pitch,1.15);
 const skip=specimen('form.rest');skip.sites[0].climate='snow';
 assert.ok(last(compile(skip)).entities['zone:base'].decisions.some(x=>x.rule==='roof.snow'&&x.omitted));
 const altar=specimen('form.temple');
 Object.assign(altar.sites[0].history[0],{purpose:'worship',belief:'procession',public:true});
 const procession=last(compile(altar));
 assert.ok(procession.entities['votive:base']);
 assert.ok(!procession.parts.some(x=>x.owner==='votive:base'&&x.mat==='water'));
 const [v,g,j]=['valley','gardens','court'].map(k=>scenes[k]);
 for(const id of ['gardens','court']){
   const delta=changes(example('valley'),example(id));
   assert.equal(delta.length,1);assert.ok(delta[0].path.endsWith('/institution'));
 }
 const assembly=[v,g,j].map(s=>s.entities['institution:shares']);
 assert.deepEqual(assembly.map(x=>x.properties.function),['sun','meeting','hearing']);
 assert.ok(v.nodes['shares.measure']&&g.nodes['shares.west']&&g.nodes['shares.east']&&j.nodes['shares.witness']&&j.nodes['shares.plaintiff']);
 for(const scene of [g,j]){
   assert.deepEqual(v.terrain,scene.terrain);assert.deepEqual(v.links,scene.links);assert.ok(!scene.hydraulics);
   assert.notEqual(digest(v.parts),digest(scene.parts));
   assert.deepEqual(scene.parts.filter(p=>scene.entities[p.owner].site==='market'),v.parts.filter(p=>v.entities[p.owner].site==='market'));
 }
 const forts=['enclosure','embassy','ridge','marsh'].map(id=>scenes[id]);
 assert.ok(forts[0].entities['perimeter:keep']&&forts[0].entities['keep:keep']);
 assert.ok(forts[1].entities['level.1:keep']&&forts[1].entities['stairs:keep']);
 assert.ok(forts[2].entities['annulus:keep']&&forts[2].entities['circuit:keep']);
 assert.ok(forts[3].entities['settingOut:keep']&&forts[3].entities['jetty:keep']);
 assert.equal(new Set(forts.map(s=>digest(s.parts.map(({type,p,size,end})=>({type,p,size,end}))))).size,4);
 assert.deepEqual(Object.keys(L.byRule).filter(id=>!seen.has(id)),[]);
 const closed=example('river'),z=closed.sites[0];z.history.at(-1).rights='closed';
 assert.ok(!last(compile(closed)).entities['interior:spring']);
 const p=example('cups'),w=compile(p);
 assert.deepEqual(w.phases.map(x=>x.year),[45,88,148,151,157,229]);
 for(const [i,s] of w.snapshots.entries()){
   assert.equal(s.entities['zone:city'].origin,'forge');
   assert.equal(!!s.entities['water:yard'],i===5);
   assert.equal(!!s.entities['building:yard'],i>=2);
   assert.equal(!!s.entities['item:east'],i>=2);
   assert.equal(!!s.entities['item:west'],i>=2);
   assert.equal(s.entities['building:city'].type,i===0?'arch.foundry':i<=2?'form.archive':'hall.resumed-cathedral');
   assert.equal(!!s.entities['item:old'].repair.door,i>=3);
   assert.equal(s.entities['item:old'].origin,'forge');
   assert.ok(s.accounts.some(x=>x.kind==='unknown'&&x.id==='channelDate'));
   if(i<2)assert.ok(!s.links.length&&!s.entities['votive:city']);
   if(i>=3)assert.ok(s.entities['loggia:city']&&s.entities['gallery:city']);
 }
 const d=example('river');assert.ok(d.phases.every(q=>!Object.hasOwn(q,'year')));
 const closedEra=compile(d);
 assert.equal(closedEra.snapshots[1].phase.horizon,last(closedEra).phase.horizon);
 assert.notEqual(closedEra.snapshots[1].phase.id,last(closedEra).phase.id);
 const variants=new Set();
 for(let seed=0;seed<32;seed++){
   const sample=compile({...p,seed});
   assert.deepEqual(auditEdges(last(sample)),[]);
   assert.equal(sample.walks.length,2);assert.ok(sample.walks.every(q=>q.drift<=.005));
   variants.add(digest(last(sample).parts));
 }
 assert.ok(variants.size>=30);
 return {applications:Object.fromEntries(seen),negative:negative.length,oldFloor:down.length,seedVariants:variants.size,
   halls:assembly.map(x=>x.name),castles:forts.map(s=>s.entities['building:keep'].name),phases:w.phases.map(x=>x.year)};
}
if(require.main===module)console.log(JSON.stringify(test(),null,2));
module.exports={test,ground};
