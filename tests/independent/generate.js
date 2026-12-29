'use strict';
// No oracle, card ids, preferred building types or manually accepted practices
// are available here. Keep the extraction and evaluation inputs separate.
const assert=require('node:assert/strict');
const base='../../skill/strataweft-2/scripts/';
const {propose}=require(base+'interview');
const {digest}=require(base+'core');
const {review,approve,build}=require(base+'review');
const {context}=require('../renderer');
const {library}=require(base+'library');
const prompts=require('./stories.json');
const readings=require('./readings.json');
function draft(p,L,agent){
 const q=propose(p.story,{language:p.language,seed:37},L);
 if(agent){
  const {caseId,...interpretation}=readings.find(r=>r.caseId===p.caseId);
  assert.equal(caseId,p.caseId);
  Object.assign(q.source,structuredClone(interpretation),{accounts:[]});
  q.source.player.start=q.source.sites[0].id; // replace the sketch’s former spawn id along with its sites
  for(const z of q.source.sites)for(const h of z.history){
   for(const field of ['prefer','type','activities','needs','influences','services','relatedGroups','rejectedTypes'])assert.ok(!(field in h),caseId);
  }
  assert.equal(q.source.meaning.readBy,'agent');
  assert.equal(q.source.story,p.story);
 }
 return q;
}
function run(p,L,agent,viewer,repeat=false){
 const d=draft(p,L,agent);
 // An offline raw sketch needs the old interview as well. Inspect its unassisted
 // source separately without inventing any human responses to those questions.
 const record={id:p.caseId,mode:agent?'agent':'offline',facts:d.source.meaning?.facts||[],sites:d.source.sites};
 try{
  const r=review(agent?d:d.source,null,L);
  if(r.conflicts.length||r.brief.questions.length)return {...record,questions:r.brief.questions,conflicts:r.conflicts};
  const design=approve(r,L),w=build(design,L);
  if(agent&&repeat){
   // Run the checked claims independently from the keyword findings. The
   // order, shape and data of the built result must be identical.
   const direct=review(structuredClone(d.source),null,L);
   assert.deepEqual(direct.conflicts,[]);
   assert.deepEqual(direct.decisions,r.decisions);
   assert.equal(direct.geometryDigest,r.geometryDigest);
   assert.deepEqual(design.authored.meaning,d.source.meaning);
   assert.deepEqual(w.meaning,d.source.meaning);
   assert.equal(w.seed,d.source.seed);
   assert.equal(w.story,p.story);
  }
  if(repeat){
   assert.equal(digest(build(structuredClone(design),L)),digest(w));
   assert.deepEqual(w.lock,L.lock);
  }
  assert.equal(viewer.Session.validate(w),w);
  const meshes=w.snapshots.map(sc=>{
   const mesh=viewer.Studio.build(sc,true);
   assert.deepEqual([...mesh.unknown],[]);
   assert.ok(mesh.batches.every(b=>sc.entities[b.id]&&b.tris.every(Number.isFinite)));
   return [...new Set(mesh.batches.map(b=>b.id))].sort();
  });
  return {...record,w,meshes};
 }catch(e){return {...record,error:e.message,location:e.stack?.split('\n').find(x=>x.includes('scripts'))?.trim()}}
}
function generate(receive,L=library(),repeat=false){
 const viewer=context();
 for(const p of prompts)for(const agent of [true,false])receive(run(p,L,agent,viewer,repeat&&agent));
}
module.exports={draft,run,generate};
