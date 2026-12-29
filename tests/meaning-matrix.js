'use strict';
// Catalogue-derived challenges establish reachability and exclusions.
// They are NOT free-text accuracy tests. Independent stories run separately.
const assert=require('node:assert/strict');
const base='../skill/strataweft-2/scripts/';
const {clone,digest}=require(base+'core'),{library}=require(base+'library');
const {compile}=require(base+'compile'),{complete}=require(base+'intent'),{suggest}=require(base+'selection');
const ledger=require(base+'ledger'),Basis=require(base+'explain');
const {specimen,verifyAccess}=require('./coverage'),{testHost,visible}=require('./transfer');
const L=library();
function native(id,t=L.architecture[id]){
 const s=specimen(id),z=s.sites[0],h=z.history[0];
 delete h.type;h.name=z.name='Место';s.story=t.map(k=>L.concepts[k]).join(', ');
 const f={id:'siteFacts',site:'base',from:'seen',role:'place',stance:'stated',tags:t,quote:s.story};
 s.meaning={version:1,facts:[f]};
 if(t.includes('network')||t.includes('compute')&&t.includes('measure'))h.supply='network';
 if(t.includes('flood')&&t.includes('marsh'))h.status='unfinished';
 if(t.includes('guest')&&t.includes('command'))h.setting='ceremony';
 if(t.includes('reuse')&&t.includes('fort')){
   h.setting='inherited';h.from='seen';h.change='reuse';s.phases.unshift({...s.phases[0],id:'older'});z.history.unshift({from:'older',change:'found',name:'Ранее',purpose:h.purpose});
 }
 return s
}
function rank(c){
 const s=complete(c,L).source,z=s.sites[0],h=z.history.at(-1);return suggest(z,{...h,previous:z.history.length>1,horizon:s.phases.at(-1).horizon,seed:s.seed},L)
}
function context(a,L,terms=L.criteria[a.ref][0]){
 const s=testHost(a),z=s.sites[0],h=z.history.at(-1);
 delete h.influences;s.story=terms.map(k=>L.concepts[k]).join(" · ");
 const name={mythology:"belief",beliefs:"practice",society:"practice",material:"practice",layers:"change",settlements:"place",technology:"skill"}[a.chapter];
 const f={id:'claim',site:z.id,from:h.from,actor:'community',tags:terms,quote:s.story,role:name,stance:name==='belief'?'tradition':'stated'};
 if(name==='skill')f.mode='make';
 s.meaning={version:1,facts:[f]};
 return s;
}
function verify(s,id){
 const w=compile(s,L),sc=w.snapshots.at(-1),b=sc.entities['building:base'];
 for(const scene of w.snapshots){verifyAccess(scene,id);ledger.validate(scene,w)}
 const record=b.applications.find(q=>q.refs.includes(id));
 const receipt=Basis.describe(w,sc,'base',id);
 assert.ok(record?.entity&&sc.entities[record.entity]?.evidenceRefs.includes(id),id+' has no physical result');
 assert.ok(sc.parts.some(t=>t.owner===record.entity&&t.layer!=='collision'),id+' has no visible shapes');
 assert.ok(['applied','adapted','merged'].includes(receipt.mode),id+' '+receipt.mode);
 assert.ok(receipt.basis.length,id+' passage missing');
 assert.ok(w.contribution.direct.includes(id),id+' missing usage');
 return {w,sc,b,record,receipt};
}
function count(rows,key){
 return rows.reduce((n,r)=>n+Number(!!r[key]),0);
}
function architecture(id){
 const s=native(id),h=s.sites[0].history.at(-1);
 assert.equal(h.type,undefined);assert.equal(h.prefer,undefined);
 assert.ok(!JSON.stringify(s).includes('"'+id+'"'));
 const {w,sc,b,record,receipt}=verify(s,id);
 assert.equal(b.type,id);assert.equal(receipt.reason,'selection');
 assert.ok(w.contribution.meaning.automatic.includes(id));
 const bare=clone(s);bare.meaning.facts=[];
 const lower=rank(bare).filter(q=>!q.blocked.length),neutral=lower.find(q=>q.id===id);
 assert.ok(neutral&&receipt.score>neutral.score,'No gain from architectural facts '+id);
 // A real negative is an authored prohibition. The score is recalculated
 // with the very same contextual cues and the refusal is a hard constraint.
 const no=clone(s);no.sites[0].history.at(-1).rejectedTypes=[id];
 const denied=rank(no),lost=denied.find(q=>q.id===id);
 assert.ok(lost.blocked.some(reason=>reason.includes('отверг')),id+' ignored refusal');
 assert.ok(!denied.some(q=>q.id===id&&!q.blocked.length));
 const fallback=denied.find(q=>!q.blocked.length);
 const tie=rank(s).filter(q=>!q.blocked.length&&q.score===receipt.score);
 return {id,chapter:L.cards[id].chapter,title:L.cards[id].name_ru,kind:'architecture',tags:L.architecture[id],
   effect:receipt.mode,mark:record.mark,object:record.entity,host:b.type,score:receipt.score,neutral:neutral.score,
   before:lower[0].id,changed:id!==lower[0].id,refused:lost.blocked[0],instead:fallback?.id||null,paths:sc.edges.length,ties:tie.length};
}
function concept(id){
 const a=L.hands[id],s=context(a,L);
 assert.ok(!JSON.stringify(s).includes('"'+id+'"'),id+' appeared in test input');
 const {w,sc,b,record,receipt}=verify(s,id);
 const open=clone(s);
 for(const z of open.sites)for(const h of z.history){delete h.type;h.name='Участок'}
 const free=verify(open,id);
 assert.equal(free.receipt.reason,'facts');
 assert.equal(free.sc.entities['zone:base'].evidence.receipts[id].entity,free.record.entity);
 assert.equal(receipt.reason,'facts');assert.ok(receipt.basis.some(q=>q.id==='claim'));
 assert.equal(record.mark,a.mark);assert.ok(w.contribution.meaning.automatic.includes(id));
 const without=clone(s);without.meaning.facts=[];
 const clean=compile(without,L).snapshots.at(-1);
 const no=clone(s);no.meaning.facts[0].stance='denied';
 const denied=compile(no,L),off=denied.snapshots.at(-1);
 for(const scene of [clean,off]){
    verifyAccess(scene,id+' off');
    assert.ok(!scene.entities['building:base'].applications.some(q=>q.refs.includes(id)),id+' applied without a cause');
    assert.notEqual(visible(scene),visible(sc),id+' has only a label');
 }
 const weak=clone(s);weak.meaning.facts[0].tags=weak.meaning.facts[0].tags.slice(1);
 const find=q=>complete(q,L).source.sites[0].history.at(-1).reading.hits.find(t=>t.ref===id);
 if(!L.criteria[id].some(keys=>keys.every(k=>weak.meaning.facts[0].tags.includes(k))))
   assert.ok(!find(weak),id+' applied on missing condition');
 for(const other of L.criteria[id].slice(1))assert.ok(find(context(a,L,other)),id+' alternative not selected');
 const refused=clone(s);
 refused.sites[0].history.at(-1).influences=[{ref:id,decision:'reject',why:'Local restriction'}];
 const rejected=compile(refused,L).snapshots.at(-1);
 assert.ok(!rejected.entities['building:base'].applications.some(q=>q.refs.includes(id)));
 const refusal=rejected.entities['zone:base'].evidence.receipts[id];
 assert.equal(refusal.reason,'authorRefusal',id);
 return {id,kind:'practice',title:L.cards[id].name_ru,chapter:a.chapter,tags:L.criteria[id][0],effect:receipt.mode,
     mark:record.mark,object:record.entity,host:b.type,paths:sc.edges.length,changed:true,
     operation:a.operation,freeHost:free.b.type,freeMark:free.record.mark,freeStatus:free.receipt.mode,off:Basis.describe(denied,off,'base',id).mode,refused:refusal.detail,
     difference:[visible(clean).slice(0,12),visible(sc).slice(0,12)],variants:L.criteria[id].length};
}
function matrix(){
 const rows=[],failed=[];
 for(const id of Object.keys(L.cards).sort())try{
   rows.push(L.hands[id]?concept(id):architecture(id));
 }catch(e){failed.push([id,e.message.slice(0,140),e.stack.split('\n').find(line=>line.includes('meaning-matrix.js'))?.split('meaning-matrix.js:').at(-1)])}
 assert.equal(failed.length,0,JSON.stringify(failed.slice(0,14)));
 const places=rows.filter(r=>r.kind==='architecture'),practice=rows.filter(r=>r.kind==='practice');
 assert.equal(places.length,398);assert.equal(practice.length,371);
 const result={tested:rows.length,architectural:places.length,practices:practice.length,traits:Object.keys(L.concepts).length,
   contextualChange:count(places,'changed'),semanticGain:places.filter(r=>r.score>r.neutral).length,
   visibleChange:count(practice,'changed'),unpinnedHosts:count(practice,'freeHost'),distinctHosts:new Set(practice.map(x=>x.freeHost)).size,excluded:count(rows,'refused'),clauses:practice.reduce((n,r)=>n+r.variants,0),
   exact:rows.filter(r=>r.effect==='applied').length,merged:rows.filter(r=>r.effect==='merged').length,adapted:rows.filter(r=>r.effect==='adapted').length,
   paths:rows.reduce((n,r)=>n+r.paths,0)};
 return {result,rows};
}
module.exports={matrix,architecture,concept,native,context};
if(require.main===module)console.log(matrix().result);
