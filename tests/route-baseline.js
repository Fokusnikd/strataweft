'use strict';
// Compare the same first-completion objective with one branch closed. The
// exhaustive sightseeing walks in the old viewer include optional detours.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const base='../skill/strataweft-2/scripts/',load=k=>require(base+k);
const {digest,round}=load('core'),M=load('route-motion'),S=load('route-search'),R=load('route-region');
function sample(w,source){
 const hashes=w.snapshots.map(s=>({
   phase:s.phase.id,history:digest([s.phase,s.sequence,s.sites,s.accounts,s.references,s.decisions]),
   geometry:digest([s.parts,s.terrain,s.nodes,s.edges,s.actions,s.links,s.start]),
   objects:Object.keys(s.entities).length,parts:s.parts.length
 }));
 return {source:digest(source),narrative:digest([w.title,w.story,w.phases,w.cultures,w.charters,w.mission,w.journey]),
   snapshots:hashes,walks:w.walks.map(t=>t.length)};
}
function prior(w,source){
 const sc=w.snapshots.at(-1);
 const script={...source,mission:w.mission};
 const g=R.region(script,sc,[],{initial:[],available:[],order:[]},{noGates:true});
 const trials=(w.mission?.trials||[]).map(t=>{
   const flags=['close:'+t.closed];
   const r=S.run(g,{flags});
   assert.ok(r.path,t.closed);
   const replay=M.replay(sc,g,r.path,{flags});
   assert.ok(replay.ok&&replay.finished,t.closed);
   return {via:t.via,closed:t.closed,distance:round(replay.distance),
     controls:r.path.filter(k=>k.startsWith('use:')),unsafe:r.unsafe};
 });
 return {...sample(w,source),trials};
}
function capture(folder){
 const root=path.resolve(folder,'scripts'),W=require(path.join(root,'world')),C=require(path.join(root,'core'));
 assert.equal(C.VERSION,'2.2.0','Supply the archived Strataweft 2.2.0 skill');
 const menu=C.asset('../examples/index');
 const items=Object.fromEntries(menu.map(({id})=>[id,prior(W.demos(id)[0],W.example(id))]));
 return {version:C.VERSION,library:require(path.join(root,'library')).library().lock,items};
}
if(require.main===module){
 const b=capture(process.argv[2]);
 fs.writeFileSync(process.argv[3],JSON.stringify(b,null,2)+'\n',{flag:'wx'});
 console.log(Object.keys(b.items).length,'worlds',Object.values(b.items).reduce((n,x)=>n+x.snapshots.length,0),'snapshots',b.items.cups.trials);
}
module.exports={sample,prior,capture};
