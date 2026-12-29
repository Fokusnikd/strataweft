/* Compile the exact JSON sent to the browser. Keep movement and geometry checks distinct. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const dir=path.resolve(__dirname,'../skill/strataweft');
const S=require(dir+'/scripts/spatial.js'),P=require(dir+'/scripts/proof.js'),L=require(dir+'/scripts/land.js')(S);
const A=vm.runInNewContext(['raster','terrain','atelier'].map(k=>fs.readFileSync(dir+'/viewer/'+k+'.js','utf8')).join('\n')+'\nAtelier',{Spatial:S,Land:L});
const mesh=(d,g,c=S.context(d,g))=>A.build(d,g,c,{types:{},eras:{},variants:{},instances:{}});

function verify(d) {
 const g=S.compile(d),m=mesh(d,g),audit=P.report(d,g,m);
 assert.equal(g.problems.length,0,JSON.stringify(g.problems.slice(0,2)));
 assert.equal(audit.errors.length,0,JSON.stringify(audit.errors.slice(0,2)));
 assert(!audit.counts.missing, 'broken registry references');
 for(const [zone,v] of Object.entries(d.knowledge.climate||{})) {
  assert.deepEqual(g.land.climate[zone],v);
  assert.equal(v.id,d.records[d.records['zone:'+zone].decision].values.climate);
 }
 for(const [id,v] of Object.entries(g.items)) {
  assert(!v.fallback,id);
  assert.equal(v.variant,d.records[id].variant);
 }
 return {g,report:{meshGroups:m.length,items:Object.keys(g.items).length,points:Object.keys(g.markers).length,
    discoveries:Object.keys(g.finds).length,counts:audit.counts}};
}

function journey(d,g,below) {
 const block=below?d.design.crossing.over:g.side;
 const ctx=S.context(d,g,[block]),x=P.walker(S,d,g,ctx,block);
 const {act,edge,outside}=x;
 if(below){
  edge('school.__entrance');outside();act('find:trace_tower');
  edge('tower.turn_spur');edge('tower.turn_spur');outside(true);edge('school.__entrance');
 } else {
  if(d.design.zones.school.access==='guarded')act('action:school.permit');
  edge('school.entry_heart');edge('school.heart_spur');act('find:trace_school');edge('school.heart_spur');
  edge('school.heart_turn');act('point:school_trace');edge('school.turn_out');
  edge('world.beam');edge('tower.entry_heart');edge('tower.heart_turn');edge('tower.turn_out');
  edge('tower.turn_out');edge('tower.heart_turn');edge('tower.entry_heart');edge('world.beam');
  edge('school.turn_out');edge('school.heart_turn');edge('school.entry_heart');
 }
 assert.equal(x.loc.id,'room:school.entry');
 return {closed:block,lengthH:+x.length.toFixed(2),actions:x.events,end:x.loc.id};
}

function scenario(d,tag) {
 const {g,report}=verify(d);
 const again=S.compile(d);
 assert.deepEqual(g,again);
 report.repeated=true;
 if(tag==='cups17'){
  const routes=[false,true].map(side=>{
   const q=P.mission(S,d,g,side);
   assert(q.won);
   return {closed:q.closed,actions:q.events,lengthH:q.length,won:q.won};
  });
  return {...report,routes};
 }
 if(!['institute','permit','systems'].includes(tag))return report;
 const locked=tag!=='institute',gate='connection:school.heart_spur';
 const trial=P.walker(S,d,g,S.context(d,g));
 trial.edge('school.entry_heart');
 if(locked){
  assert.throws(()=>trial.edge('school.heart_spur'),/locked/);
  assert.equal(trial.loc.id,'room:school.heart');
  assert.deepEqual(g.barriers[gate].controls,['action:school.permit']);
 }else {
  trial.edge('school.heart_spur');
  assert.equal(trial.loc.id,'room:school.spur');
  assert(!g.barriers[gate]);
 }
 assert.equal(g.markers['point:school_trace'].carrier,'instance:author.old');
 assert.equal(g.markers['point:school_trace'].part,'door');
 assert.equal(g.markers['point:school_trace'].mark,'scale');
 assert.deepEqual(g.finds['find:trace_school'].requires,locked?['action:school.permit']:[]);
 const routes=[false,true].map(side=>journey(d,g,side));
 assert.notEqual(routes[0].closed,routes[1].closed);
 assert.equal(g.items['instance:author.left'].variant,g.items['instance:author.right'].variant);
 const oldID='instance:author.old';
 const mismatch=structuredClone(d);
 mismatch.records[oldID].origin.year++;
 assert(P.report(mismatch,g).errors.some(q=>q.id===oldID&&q.check==='provenance'));
 const material=mesh(d,g),old=material.find(batch=>batch.id===oldID&&batch.appearance);
 assert.equal(old.appearance.door,'timber');
 old.appearance.door='ceramic';
 old.appearance.material='timber';
 const issues=P.report(d,g,material).errors.filter(q=>q.id===oldID).map(q=>q.check);
 assert(issues.includes('appearance')&&issues.includes('repair'));
 const invalid=structuredClone(d);
 invalid.knowledge.zones.school.push('era.missing');
 assert.throws(()=>S.compile(invalid),/profile/);
 const missing=structuredClone(d);
 delete missing.knowledge.roles.place.institute;
 assert.throws(()=>S.compile(missing),/3D role/);
 const broken=structuredClone(d);
 delete broken.knowledge.sources[Object.keys(broken.knowledge.sources)[0]];
 assert.throws(()=>S.compile(broken),/missing source/);
 return {...report,routes,locked,gate};
}

const input=fs.readFileSync(0,'utf8').trim(),out={};
if(process.argv.includes('--matrix')){
 for(const line of input.split('\n')){
  const {doc,tag}=JSON.parse(line);
  try {
   const {g,report}=verify(doc);
   out[tag]={items:report.items,finds:report.discoveries,meshGroups:report.meshGroups,counts:report.counts};
  } catch(e) {console.error(tag+' · '+e.message.slice(0,200));process.exitCode=1}
 }
} else {
 const sample=JSON.parse(input);
 for(const [tag,d] of Object.entries(sample))out[tag]=scenario(d,tag);
}
process.stdout.write(JSON.stringify(out));
