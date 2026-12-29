'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const {grade,total,passed}=require('./score');
const original=require('./blind-summary.json');
const {generate,draft}=require('./generate');
const prompts=require('./stories.json'),rubric=require('./expectations.json');
const root='../../skill/strataweft-2/scripts/';
const {library}=require(root+'library'),{review,approve,build}=require(root+'review');
function guards(record){
 const {id,w,mode}=record;
 if(!w||mode!=='agent')return;
 const stages=w.snapshots,scene=stages.at(-1),objects=Object.values(scene.entities);
 if(id==='furnace'||id==='press'){
   const station=objects.find(e=>e.properties?.function==='apprenticeship');
   assert.ok(station&&station.causes.some(v=>record.facts.some(f=>f.id===v&&f.tags.includes('apprentice'))));
   assert.equal(objects.filter(e=>e.kind==='machine').length,0);
 }
 if(id==='permit'){
   const rooms=sc=>Object.values(sc.entities).filter(e=>e.kind==='room').map(e=>[e.id,e.at,e.parent,e.role]);
   assert.deepEqual(rooms(stages[0]),rooms(scene));
 }
 if(id==='voice'){
   assert.equal(objects.filter(e=>e.role==='device.body').length,1);
   assert.equal(objects.filter(e=>['device.repair','device.manufacture','gear'].includes(e.role)).length,0);
   assert.ok(w.decisions.every(d=>!d.activities.some(a=>['wash','grain','press','food','metal'].includes(a.key))));
 }
}
function interventions(L){
 const input=x=>draft(prompts.find(q=>q.caseId===x),L,true);
 function without(id,tag){
   const q=input(id);
   q.source.meaning.facts=q.source.meaning.facts.filter(f=>!f.tags.includes(tag));
   const r=review(q,null,L);
   assert.deepEqual(r.conflicts,[]);
   return build(approve(r,L),L).snapshots.at(-1);
 }
 const market=without('orchard','measure'),foundry=without('furnace','apprentice');
 assert.ok(!Object.values(market.entities).some(e=>e.role==='balance'||e.role==='scales'));
 assert.ok(!Object.values(foundry.entities).some(e=>e.properties?.function==='apprenticeship'));
 assert.ok(Object.values(foundry.entities).some(e=>e.role==='flame'));
 const bare=without('voice','listen');
 const devices=Object.values(bare.entities).filter(e=>e.device).map(e=>e.role);
 assert.deepEqual(devices.sort(),['device.body','device.controls']);
 const crossing=without('ferry','crossing');
 assert.equal(crossing.sites.length,1);
 assert.ok(Object.values(crossing.entities).some(e=>e.role==='shelf'));
 return {noMeasurement:'no scales',noApprentice:'furnace remains',noBelief:devices,noCarriage:'school with shelves'};
}
function test(){
 for(const [file,sig] of Object.entries(original.hashes)){
   const source=fs.readFileSync(path.join(__dirname,file),'utf8').replace(/\r\n/g,'\n');
   assert.equal(createHash('sha256').update(source).digest('hex'),sig,file+' changed after freeze');
 }
 assert.equal(prompts.length,12);assert.equal(new Set(prompts.map(p=>p.caseId)).size,12);
 const L=library(),rows=[];
 generate(record=>{
   const result=grade(record);
   guards(record);
   rows.push({...result,facts:record.facts.map(f=>({id:f.id,quote:f.quote,role:f.role,stance:f.stance,
    actor:f.actor,from:f.from,until:f.until,tags:f.tags,at:f.site,mode:f.mode,access:f.access,purpose:f.purpose,right:f.right}))});
 },L,true);
 const group=(data,mode)=>total(data.filter(r=>r.mode===mode));
 const groups=arr=>({agent:group(arr,'agent'),offline:group(arr,'offline')});
 const summary={first:groups(original.rows),current:groups(rows)};
 for(const r of rows)assert.ok(passed(r),r.id+'/'+r.mode+' '+JSON.stringify({...r,facts:undefined}).slice(0,470));
 assert.equal(summary.current.agent.clean,12);
 assert.equal(summary.current.offline.clean,12);
 const cases=prompts.map(p=>{
  const byMode=(rows,mode)=>rows.find(r=>r.id===p.caseId&&r.mode===mode);
  return {id:p.caseId,story:p.story,language:p.language,expected:rubric[p.caseId],
    first:{agent:byMode(original.rows,'agent'),offline:byMode(original.rows,'offline')},
    agent:byMode(rows,'agent'),offline:byMode(rows,'offline')};
 });
 return {method:original.method,originalLock:original.lock,hashes:original.hashes,summary,
  repeatable:summary.current.agent.built,verifiedInput:summary.current.agent.built,controls:interventions(L),cases};
}
module.exports={test};
if(require.main===module)console.log(test().summary);
