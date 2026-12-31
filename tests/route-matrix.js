'use strict';
// The test oracle is external to the input. Neither the id nor the slot is
// given to the planner. A twin removes just one admissibility fact.
const assert=require('node:assert/strict'),fs=require('node:fs');
const base='../skill/strataweft-2/scripts/',load=id=>require(base+id);
const {specimen}=require('./coverage'),B=require('./route-briefs');
const {review,approve,build,checkWorld}=load('review');
const {project,describe}=load('route-compile'),{clone,digest}=load('core');
const L=load('library').library(),M=load('route-motion'),S=load('route-search');
function target(row,negative=false){
 const [type,text,variable,reason]=row;
 const conditions=text.split(' ').filter(Boolean);
 const s=specimen(type),z=s.sites[0];
 s.language='ru';s.title=z.name=z.history[0].name;s.story=z.purpose=reason;
 const traits=conditions.filter(k=>!k.startsWith('skill.')),abilities=conditions.filter(k=>k.startsWith('skill.')).map(k=>({id:k.slice(6),start:true}));
 if(!negative)traits.push(variable);
 s.exploration={facts:[{site:z.id,traits,absent:negative?[variable]:[],reason}],abilities};
 return s;
}

function result(story){
 const r=review(story);
 assert.deepEqual(r.conflicts,[],story.story);
 const w=build(approve(clone(r)));
 const sc=w.snapshots.at(-1),exp=w.exploration,d=exp.districts[0];
 assert.equal(checkWorld(w).at(-1).routes.status,'pass');
 assert.equal(d.audit.unsafe,0);
 assert.equal(d.audit.contrast.status,'distinct');
 for(const k of Object.keys(d.nodes))assert.ok(d.labels[k]?.trim(),story.story+' · unnamed goal '+k);
 return {exp,d,sc,field:project(sc,exp,d)};
}
// Exclude ids, labels, rule names, appearance and provenance from comparisons.
// Moving a control, changing a physical crossing, a right or a visible signal
// counts. A renamed approach, different colours or a card in a ledger cannot.
function measure({d},slot){
 const keys=Object.values(d.elements).filter(r=>r.slot===slot).map(r=>r.id);
 const parts=d.parts.filter(p=>keys.includes(p.owner));
 const moves=d.edges.filter(e=>keys.includes(e.owner));
 const cues=d.marks.filter(e=>keys.includes(e.owner)&&e.kind==='cue');
 const solids=parts.filter(p=>p.physics);
 const trace=moves.map(({from,to,via,kind,need,not,flip,clear,set,within,threshold,count,any,handle})=>
   [d.nodes[from],via,d.nodes[to],kind,need,not,flip,clear,set,within,threshold,count,any,handle]);
 const read=d.audit.signals.filter(x=>cues.some(e=>e.node===x.from&&e.target===x.to));
 return {crossings:moves.filter(e=>e.from!==e.to).length,uses:moves.filter(e=>e.kind==='use'||e.kind==='rest').length,
   solids:solids.length,readable:read.filter(m=>m.visible||m.volume>.2).length,
   rise:Math.max(0,...moves.map(e=>Math.abs(d.nodes[e.from][2]-d.nodes[e.to][2]))),
   geometry:digest([trace,solids.map(p=>[p.type,p.p,p.end,p.size,p.w,p.physics,p.show,p.hide]),cues.map(m=>m.at),read.map(x=>[x.visible,x.volume])])};
}
function exercise({d,field,exp,sc},pattern){
 const id=pattern.id,solution=S.run(d),proof=d.audit.proofs[id];
 const moves=d.edges.filter(e=>d.elements[e.owner]?.pattern===id);
 assert.equal(solution.status,'pass',id);
 assert.ok(proof?.tested&&proof.path,id);
 const link=describe(exp,d.site,id)[0].produced;
 assert.equal(link.object.pattern,id);
 assert.equal(link.parts,proof.effects);
 assert.deepEqual(link.transitions,moves.map(e=>e.id));
 assert.ok(proof.effects||proof.transitions,id);
 let sight;
 if(pattern.family==='sight'){
   assert.ok(measure({d},pattern.slot).readable>0,id+' sightline');
   const scene=load('route-lab').project({snapshots:[sc],exploration:exp});
   sight=require('./route-sight').check(scene,d);
   assert.ok(sight.samples.length&&sight.samples.every(s=>s.visible),id+' hidden by geometry or vegetation');
   if(id==='feedback')assert.equal(sight.samples[0].before,0);
   if(id==='landmark')assert.equal(new Set(sight.samples.map(o=>o.from)).size,2);
   if(id==='gesture')assert.notEqual(sight.samples[0].from,sight.samples[0].to);
   if(id==='false-route')assert.ok(!d.edges.some(e=>e.from==='dead'&&e.to==='a'));
   if(id==='breadcrumb')for(const [i,o] of sight.samples.entries())if(i)assert.equal(sight.samples[i-1].to,o.from);
   if(id==='sound'){
     const {volume,behind}=d.audit.signals.find(s=>s.volume!=null);
     assert.ok(volume>behind+.25&&behind>=0);
     assert.ok(sight.samples.length>=2&&sight.samples[1].visible);
     sight.sound={volume,behind};
   }
 }
 const path=solution.toEdge,run=keys=>M.replay(field,d,keys);
 if(id==='feedback'){
   const signal=d.audit.signals.find(x=>x.when);
   assert.ok(signal?.changed&&signal?.visible&&signal?.command);
   assert.ok(run(signal.path).state.flags.has(signal.when));
   const broken=clone(d);
   broken.parts=broken.parts.filter(x=>x.show!==signal.when);
   const fail=load('route-signs').sight(broken,M.field(field,broken),solution).find(x=>x.when);
   assert.equal(fail.visible,false);
 }
 const primary=run(proof.path);
 assert.ok(primary.ok,id+' '+primary.reason);
 const recorded=[],touched=new Set();
 // Verify both directions, even when the first completion uses one side.
 for(const e of moves){
   const witness=path(e.id);assert.ok(witness,id+' unreachable '+e.id);
   const m=run(witness);
   assert.equal(m.ok,true,id+' '+e.id+' '+m.reason);
   const last=m.frames.at(-1);
   for(const k of e.set||[])assert.ok(m.state.flags.has(k),id+' set '+k);
   for(const k of e.clear||[])assert.ok(!m.state.flags.has(k),id+' clear '+k);
   if(e.from!==e.to)assert.ok(last.action.length>0,id+' no displacement');
   const split=witness.length>>1,save=S.play(d,witness.slice(0,split)).state;
   const resumed=M.replay(field,d,witness.slice(split),clone({start:save.node,flags:[...save.flags],time:save.time}));
   assert.ok(resumed.ok&&S.stateKey(resumed.state)===S.stateKey(m.state),id+' resume');
   for(const k of [...e.set||[],...e.clear||[],...e.flip||[]])touched.add(k);
   recorded.push([e.id,e.kind,last.action.length]);
 }
 return {modes:[...new Set(recorded.map(a=>a[1]))],commands:recorded.length,states:d.audit.states,
   changes:[...touched],path:proof.path,shortening:d.audit.savings,sight};
}
function bounds(){
 const raw=require('../research/topology/patterns.json');
 const {patterns,vocabulary}=L.topology;
 assert.equal(B.length,132);assert.equal(patterns.length,132);
 assert.equal(new Set(patterns.map(a=>a.family)).size,15);
 assert.deepEqual((raw.patterns||raw).map(r=>r.id),patterns.map(r=>r.id));
 const words=new Set(patterns.flatMap(p=>p.conditions.map(c=>c.key)));
 assert.equal(words.size,245);assert.deepEqual(new Set(Object.keys(vocabulary)),words);
 for(const card of patterns){
   for(const c of card.conditions){
     assert.ok(c.any.length&&c.any.every(list=>list.length&&list.every(k=>L.topology.traits[k])),c.key);
   }
 }
}
function test(){
 bounds();
 const pairs=[];
 for(const [i,card] of L.topology.patterns.entries()){
   const row=B[i],a=target(row),b=target(row,true);
   const yes=result(a),no=result(b);
   const {id,family,slot}=card;
   assert.equal(yes.d.plan[slot],id,'Positive '+id);
   const drop=no.d.decisions.find(o=>o.id===id);
   assert.equal(drop.status,'facts','Negative '+id);assert.ok(drop.missing.length,id);
   for(const k of ['applicable','selected','built','verified']){
     assert.ok(yes.exp.summary[k].includes(id),id+' '+k);
     assert.ok(!no.exp.summary[k].includes(id),id+' not removed at '+k);
   }
   const before=measure(yes,slot),after=measure(no,slot);
   assert.notEqual(before.geometry,after.geometry,id+' no physical difference');
   const exercised=exercise(yes,card);
   pairs.push({id,family,story:a.story,traits:a.exploration.facts[0].traits,removed:row[2],refusal:drop.missing,
     replacement:no.d.plan[slot]||null,before,after,...exercised});
 }
 return {automatic:pairs.length,negative:pairs.length,families:new Set(pairs.map(p=>p.family)).size,
    commands:pairs.reduce((n,p)=>n+p.commands,0),library:L.lock.topology,pairs};
}
if(require.main===module){
 const {pairs,...summary}=test();if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify({...summary,pairs},null,2)+'\n',{flag:'wx'});
 console.log(summary);
}
module.exports={target,measure,result,test};
