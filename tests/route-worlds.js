'use strict';
// The old atlas and frozen readings have no new exploration hints. Keep them
// separate from the new showcase stories and the paired card experiments.
const assert=require('node:assert/strict'),fs=require('node:fs');
const mod=k=>require('../skill/strataweft-2/scripts/'+k),W=mod('world'),R=mod('review');
const X=mod('route-lab'),M=mod('route-motion'),S=mod('route-search');
const {clone,digest,asset}=mod('core'),L=mod('library').library();
const baseline=require('./reference-2.2.json'),{sample}=require('./route-baseline');
const readings=require('./independent/stories.json'),interpretation=require('./independent/generate').draft;
const stages=['applicable','selected','built','verified'];
function checked(w,g){
 const at=w.snapshots.at(-1),x=w.exploration;
 const stops=Object.keys(g.nodes).filter(k=>!k.startsWith('surface.'));
 for(const k of stops)assert.ok(g.labels[k]?.trim(),w.title+'/'+g.id+' · unnamed goal '+k);
 assert.equal(new Set(stops.map(k=>g.labels[k])).size,stops.length,w.title+'/'+g.id+' · ambiguous goals');
 const sight=g.plan?.cue?require('./route-sight').check(X.project(w),g):null;
 if(sight)assert.ok(sight.samples.length&&sight.samples.every(s=>s.visible),w.title+'/'+g.id+' · obscured cue '+g.plan.cue);
 const {rows}=X.examine(w,{model:g.id});
 for(const row of rows){
   assert.equal(row.status,'pass',w.title+'/'+g.id+'/'+row.id);
   assert.ok(row.result?.finished&&!row.changed,'viewer changed stored solution '+g.id+'/'+row.id);
   assert.equal(row.result.frames.length,row.path.length);
   const saved=X.sequence(x,g,row);
   if(row.path.length)assert.equal(saved.at(saved.total).node,row.result.state.node);
 }
 const field=X.base(at,x,g);
 for(const replica of g.discovery.registered){
   const get=S.run(g,{finish:{node:replica.from},first:true});
   assert.ok(get.path,'approach to discovery');
   let run=M.replay(field,g,get.path.concat(replica.route||[replica.id]),{finish:{node:replica.to}});
   if(!run.finished){
     // A ledge can require a late unlock. Use a reachable state which
     // includes it rather than assuming the player starts with the skill.
     const ids=replica.route||[replica.id];
     const prefix=S.run(g).toEdge(ids[0]);
     assert.ok(prefix,'unreachable discovery '+replica.id);
     run=M.replay(field,g,prefix.concat(ids.slice(1)),{finish:{node:replica.to}});
   }
   assert.ok(run.ok&&run.finished&&replica.saving>0,'unverified discovery '+replica.id);
 }
 return {id:g.id,name:g.name,states:g.audit.states,unsafe:g.audit.unsafe,paths:rows.map(r=>({id:r.id,
    distance:+r.distance.toFixed(4),commands:r.path.length})),signals:g.audit.signals,sight,
   comparison:g.audit.comparison||g.audit.contrast,savings:g.audit.savings,plan:g.plan,repairs:g.attempts,
   crossings:g.discovery.registered.length,protected:g.discovery.protected.length,probes:g.discovery.surfaces};
}
function assess(source,id,group){
 const copy=clone(source),r=R.review(source);
 assert.deepEqual(r.conflicts,[],id);const w=R.build(R.approve(r));
 X.validate(w);R.checkWorld(w);
 const x=w.exploration,summary=x.summary;
 const scenes=X.models(x).map(g=>checked(w,g));
 const a=x.main.audit;assert.equal(a.unsafe,0);
 assert.ok(scenes.every(o=>o.unsafe===0));
 for(const z of x.districts.filter(z=>!z.exception)){
   assert.equal(z.decisions.length,132);
   assert.equal(z.audit.contrast.status,'distinct');
   for(const c of z.decisions.filter(c=>c.status==='selected')){
     assert.ok(c.scope&&c.sources.length&&c.basis.length);
     assert.equal(z.plan[c.slot],c.id);
     const record=z.audit.proofs[c.id];
     assert.ok(record.tested&&record.path);
   }
 }
 let legacy;
 if(group==='original'){
   const before=baseline.items[id],after=sample(w,copy),{trials,...expected}=before;
   assert.deepEqual(after,expected,'original scene changed '+id);
   legacy={snapshots:after.snapshots.length,same:true,walks:after.walks,trials};
 }
 // Fresh inputs and a fresh review. Persist the digest so that independent
 // Node invocations and the offline bundle can be compared as well.
 const fingerprint=digest(x);
 const again=R.build(R.approve(R.review(copy)));
 assert.equal(digest(again.exploration),fingerprint,id);
 const records=x.districts.flatMap(d=>(d.decisions||[]).filter(k=>['selected','alternative','fit'].includes(k.status)).map(k=>({
    site:d.site,id:k.id,status:k.status,scope:k.scope,object:Object.keys(d.elements||{}).find(o=>d.elements[o].pattern===k.id),
    proof:d.audit?.proofs[k.id]?.effect})));
 const result={group,id,label:w.title,source:digest(copy),fingerprint,legacy,scenes,records,summary,
    examples:a.examples.map(({id,controls,closed,distance})=>({id,controls,closed,distance})),order:x.progression.order};
 for(const k of ['selected','built','verified'])assert.deepEqual(result.summary[k],summary.verified);
 return result;
}
function test(){
 const index=asset('../examples/index'),added=asset('../examples/routes').filter(r=>!baseline.items[r.id]);
 assert.equal(index.length,18);assert.equal(readings.length,12);assert.equal(added.length,4);
 const worlds=[...index.map(r=>assess(W.example(r.id),r.id,'original')),
    ...readings.map(r=>assess(interpretation(r,L,true),r.caseId,'readings')),
    ...added.map(r=>assess(W.example(r.id),r.id,'showcase'))];
 const groups={};
 for(const g of ['original','readings','showcase','all']){
   const cases=worlds.filter(w=>g==='all'||w.group===g),locations=cases.flatMap(w=>w.scenes.filter(o=>o.id!=='$world'));
   groups[g]={stories:cases.length,areas:locations.length,exceptions:cases.flatMap(w=>w.summary.exceptions).length,
    shortcuts:cases.reduce((a,r)=>a+r.summary.shortcuts,0),applications:cases.reduce((a,r)=>a+r.summary.applications,0),
    ...Object.fromEntries(stages.map(k=>[k,new Set(cases.flatMap(w=>w.summary[k])).size]))};
 }
 const snapshots=worlds.reduce((n,w)=>n+(w.legacy?.snapshots||0),0);assert.equal(snapshots,40);
 const cards=L.topology.patterns.map(c=>({id:c.id,family:c.family,title:c.title,scale:c.scale,
    ...Object.fromEntries(stages.map(k=>[k,worlds.filter(w=>w.summary[k].includes(c.id)).map(w=>w.group+'/'+w.id)]))}));
 return {library:L.lock.topology,comparison:baseline.version,snapshots,groups,cards,worlds};
}
if(require.main===module){
 const report=test();
 if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 console.log(report.groups);
}
module.exports={test,assess,stages};
