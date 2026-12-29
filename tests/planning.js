'use strict';
const assert=require('node:assert/strict');
const base='../skill/strataweft-2/scripts/';
const {library}=require(base+'library');
const {asset,clone,digest,changes}=require(base+'core');
const {example}=require(base+'world');
const {propose,brief}=require(base+'interview');
const {complete,independent}=require(base+'intent');
const {compile}=require(base+'compile');
const {approve,review,build,checkWorld}=require(base+'review');
const {auditSurface}=require(base+'obligations');
const {Field}=require(base+'motion');
const {Walk,route}=require(base+'proof');
const {specimen}=require('./coverage');
const L=library(),last=w=>w.snapshots.at(-1);
function run(s,previous=null){
 const r=review(s,previous);
 assert.deepEqual(r.conflicts.map(x=>[x.site,x.why]),[]);
 const d=approve(clone(r)),w=build(clone(d));
 assert.equal(d.geometryDigest,r.geometryDigest);
 return {r,d,w,sc:last(w)};
}
function interview(){
 const results=[];
 const prompts=[
   ['ru','Паломники поднимаются на кровлю святилища и спускаются к реликвии. Позже община превратила нижний зал в хранилище под замком.'],
   ['en','Pilgrims climb through the roof of a shrine to reach a relic. Later the hall became a locked storehouse.']
 ];
 for(const [language,story] of prompts){
   const input=propose(story,{language,seed:49}),b=brief(input.source,input);
   const [first,second]=input.source.sites[0].history;
   assert.equal(first.purpose,'worship');assert.equal(second.change,'reuse');assert.equal(second.purpose,'store');
   assert.ok(b.questions.some(q=>q.id==='threshold'));assert.ok(b.questions.some(q=>q.id==='strata'));
   assert.ok(b.offers.some(q=>q.kind==='practices'&&q.candidates.some(c=>c.ref==='tech.storage')));
   assert.ok(b.offers.filter(q=>q.kind==='places').every(o=>o.candidates.length&&o.candidates[0].axes.length));
   assert.throws(()=>approve(review(input)),/answers/);
   // These are the author's structured corrections, independent of the wording
   // of the interview response. Unaccepted analogies are left in consideration.
   input.source.accounts.push({id:'vessel',text:story,kind:'fact'});
   first.patron='people';first.belief='procession';first.activities=['procession','offering'];
   second.patron='people';second.access='key';second.belief='none';
   second.influences=[{ref:'tech.storage',decision:'adopt',mode:'use',why:'The keeper weighs the reserve.'}];
   for(const q of b.questions)input.answers[q.id]={answer:'Keep the roof. A key is issued in the court.',applied:'source.sites[0].history'};
   const {r,d,w,sc}=run(input);
   assert.equal(d.source.story,story);assert.ok(d.lock.library&&d.authored);
   assert.equal(d.source.journey.objective,'relic');
   assert.equal(sc.entities['building:origin'].foundation.origin,'age1');
   assert.ok(sc.entities['mark:origin.tech.storage']);
   assert.deepEqual(w.walks[0].actions,['origin.credential','goal']);
   assert.equal(digest(build(clone(d))),digest(w));
   results.push({language,questions:b.questions.map(q=>q.id),decisions:r.decisions.map(a=>[a.type,a.ties.length]),proof:w.walks[0].length});
 }
 const early=propose('На холме в бронзовом веке стоял храм. В средневековье к подножию перенесли рынок.');
 assert.deepEqual(early.source.sites.map(z=>z.history[0].from),['age1','age2']);
 const q=propose('В одном средневековом храме хранят копии договоров.');
 assert.ok(!brief(q.source,q).questions.some(k=>k.id.startsWith('use.')));
 const undecided=propose('В Средневековье построили храм.');
 const t=brief(undecided.source,undecided).questions;
 assert.ok(t.some(v=>v.id.startsWith('use.')&&v.choices?.length));
 const mapping=require(base+'discovery').lensIndex(L);
 assert.deepEqual(mapping.map(x=>x.id),L.lenses.map(x=>x.id));assert.equal(new Set(mapping.map(x=>x.aspect)).size,14);
 return {mapping,examples:results};
}
function shrine(){
 const records=[];
 for(const [terrain,size,mode] of [['plain',[30,34],'inner'],['plain',[15,16],'outer'],['slope',[11,12],'slope']]){
   const s=example('salt'),zone=s.sites[1];zone.terrain=terrain;zone.boundary=size;
   const {r,d,w,sc}=run(s),early=w.snapshots[0];
   assert.deepEqual(Object.values(w.layout).map(q=>q.center),s.sites.map(z=>z.entry));
   const host=sc.entities['building:vault'],former=early.entities['building:vault'];
   assert.equal(host.access.actual,mode);assert.equal(former.access.actual,mode);
   assert.equal(host.area.width,former.area.width);assert.equal(host.area.depth,former.area.depth);
   for(const code of ['approach','up','roof','lip','entry']){
     assert.deepEqual(sc.nodes['vault.'+code].at,early.nodes['vault.'+code].at);
   }
   assert.equal(host.foundation.origin,'gift');assert.ok(early.entities['mark:vault.rite.travelling-relic']);
   assert.ok(!sc.entities['mark:vault.rite.travelling-relic']);
   assert.equal(sc.entities['footing:vault'].origin,'gift');
   const key='vault.credential',target=sc.actions.goal.node;
   assert.ok(!route(sc,sc.start,target,new Set()));assert.ok(route(sc,sc.start,sc.actions[key].node,new Set()));
   const walk=new Walk(sc);walk.act(key).act('goal');
   const nodes=walk.steps.map(u=>u.b);
   assert.ok(nodes.indexOf('vault.roof')>=0&&nodes.indexOf('vault.roof')<nodes.indexOf('vault.lip')&&nodes.indexOf('vault.lip')<nodes.indexOf('vault.entry'));
   const trip=walk.end('goal');
   const cut={...sc,edges:sc.edges.filter(e=>e.a!=='vault.roof'&&e.b!=='vault.roof')};
   assert.equal(route(cut,sc.start,target,new Set([key])),null);
   assert.equal(trip.drift,0);
   const orders=r.resolutions.filter(x=>x.constraint==='roofEntry');assert.ok(orders.every(x=>x.verified.physical));
   assert.equal(orders[0].status,mode==='inner'?'exact':'substituted');
   const before=early.nodes['vault.room.0'].at,after=early.nodes['vault.room.1'].at;
   assert.ok(new Field(early).collision(before[0],(before[1]+after[1])*.5,before[2],1,.37));
   const snapshot={mode,surface:size,actual:[host.area.width,host.area.depth],length:trip.length,returnDrift:trip.drift,resolutions:r.resolutions.map(x=>[x.from,x.requested,x.actual,x.status])};
   if(mode==='outer'){
     const ritual=clone(s);ritual.charters[0].belief='local';
     const plain=run(ritual),actual=plain.w.snapshots[0];
     assert.notEqual(digest(actual.edges),digest(early.edges));
     assert.equal(new Field(actual).collision(before[0],(before[1]+after[1])*.5,before[2],1,.37),null);
     assert.deepEqual(plain.sc.nodes,sc.nodes);
     const open=clone(s);open.charters[1].access='public';open.sites[1].history[1].needs=open.sites[1].history[1].needs.filter(a=>a!=='locked');
     const out=run(open);assert.ok(!out.sc.actions[key]&&route(out.sc,out.sc.start,out.sc.actions.goal.node,new Set()));
     assert.deepEqual(out.w.snapshots[0],early);
     const retained=clone(s);delete retained.sites[1].boundary;delete retained.sites[0].entry;
     const repeat=review(retained,d);
     assert.ok(repeat.protection.kept.includes('vault/boundary'));assert.equal(repeat.geometryDigest,r.geometryDigest);
     const bad=clone(s);bad.sites[1].history[0].approach='inner';
     const impossible=review(bad);
     assert.equal(impossible.conflicts[0].site,'vault');
     assert.ok(impossible.preview.preview);assert.deepEqual(last(impossible.preview).sites.map(x=>x.id),['base']);
     assert.throws(()=>approve(impossible),/конфликт/);
     snapshot.unresolved=impossible.conflicts[0].why;
   }
   records.push(snapshot);
 }
 return records;
}
function tri(i=0){const s=specimen('form.guild');s.sites.push(specimen('arch.cathedral').sites[0],specimen('form.archive').sites[0]);s.sites.forEach((z,j)=>{z.id=['base','middle','end'][j];z.height=[i,6,0][j];z.name=['Workshop','Upper Market','Library'][j];z.terrain=['bank','ridge','plain'][j];});s.journey={objective:'relic',destination:'end',approaches:2,reason:'The ruined ridge stands between two quays',name:'Recover the lost measure',return:true};return s}
function roads(){
 const grouped=specimen('form.guild');
 grouped.sites=['worship','trade','industry','burial','supply'].map((purpose,i)=>{
   const z=specimen('form.guild').sites[0];delete z.history[0].type;
   z.history[0].purpose=purpose;z.id=i?purpose:'base';return z;
 });
 const related=run(grouped),listed=run({...grouped,spacing:'listed'});
 const neighbours=related.sc.sites.map(z=>z.id);
 assert.deepEqual(neighbours.slice(0,2),['base','burial']);
 assert.deepEqual(listed.sc.sites.map(z=>z.id),grouped.sites.map(z=>z.id));
 assert.equal(related.r.brief.suggestions.filter(s=>s.kind==='neighbour').length,4);
 const proof=[];
 for(const h of [0,3,-7,11]){
  const s=tri(h),{w,sc}=run(s);
  assert.equal(w.walks.length,2);
  const [chain,rim]=w.walks;
  assert.deepEqual([...chain.touched].sort(),['route.1','route.2']);
  assert.deepEqual(rim.touched,['bypass']);assert.equal(rim.drift+chain.drift,0);
  const prop=sc.entities['link:bypass'].properties;
  assert.ok(prop.clearance>2&&prop.around.includes('middle'));
  const shelf=sc.terrain.find(t=>t.owner==='shelf:bypass.middle');
  assert.ok(shelf&&shelf.heights.length===(shelf.cols+1)*(shelf.rows+1));
  const span=sc.edges.find(e=>e.id==='bypass').via;
  assert.ok(span.length===5&&span[2][1]>span[0][1]+5);
  for(const step of rim.steps)assert.ok(!step.a.startsWith('middle.')&&!step.b.startsWith('middle.'));
  proof.push({height:h,clearance:prop.clearance,lengths:w.walks.map(t=>t.length),returned:!rim.drift&&!chain.drift});
 }
 const raw=tri();raw.links=complete(raw,L).source.links;
 const manual=run(raw);assert.equal(manual.w.walks.length,2);
 raw.links.find(l=>l.id==='bypass').via=[[-11,0,0],[0,0,0],[11,0,0]];
 const conflict=review(raw);assert.equal(conflict.conflicts[0].site,'bypass');assert.equal(last(conflict.preview).sites.length,3);
 const moved=example('orchards');moved.sites[0].entry=[10,5,3];moved.sites[2].entry=[174,7,0];
 const shifted=run(moved);assert.ok(shifted.w.layout.bench.shift);assert.deepEqual(shifted.w.layout.ledger.center,moved.sites[2].entry);
 const field=shifted.w.layout.bench;
 assert.ok(field.bounds[0]>shifted.w.layout.base.bounds[2]&&field.bounds[2]<shifted.w.layout.ledger.bounds[0]);
 const arcs=['ab','bc','ce','bd','de','af','fc'].map(id=>({id,a:id[0],b:id[1]}));
 const [first,second]=independent(arcs,'a','e');assert.ok(first&&second&&!first.some(i=>second.includes(i)));
 const single=tri();single.sites[1].boundary=[6,6];
 const local=review(single);assert.deepEqual(last(local.preview).sites.map(z=>z.id),['base','end']);
 return {neighbours,unlocked:field.shift,proof,manualConflict:conflict.conflicts[0].why};
}
function machines(){
 const a=example('voice'),b=example('relic');
 const edits=changes(a,b);assert.equal(edits.length,1);assert.ok(edits[0].path.endsWith('/service'));
 const workable=run(a),stored=run(b,workable.d);
 const types=w=>last(w).entities['building:base'].type;
 assert.equal(types(workable.w),'form.guild');assert.equal(types(stored.w),'form.archive');
 assert.deepEqual(workable.w.snapshots.slice(0,-1),stored.w.snapshots.slice(0,-1));
 assert.deepEqual(workable.sc.terrain,stored.sc.terrain);
 assert.deepEqual(workable.sc.links,stored.sc.links);
 assert.ok(workable.sc.entities['mark:base.tech.interchange']&&!stored.sc.entities['mark:base.tech.interchange']);
 assert.ok(!workable.sc.actions['base.credential']&&stored.sc.actions['base.credential']);
 assert.ok(!stored.r.changes.affected.some(x=>x.id.includes(':ford')));
 const free=run(example('orchards'));
 assert.equal(free.w.knowledge.length,0);assert.ok(free.sc.entities['mark:bench.myth.several-stones']);
 assert.ok(free.sc.entities['mark:bench.soc.wayuu']);
 assert.equal(free.w.walks.length,2);
 return {only:edits[0],facilities:[types(workable.w),types(stored.w)],routes:[workable.w,stored.w].map(w=>w.walks[0].actions),
   preserved:stored.r.changes.unchanged,independent:free.sc.sites.map(z=>z.type)};
}
function protection(){
 {
 const s=specimen('form.temple'),z=s.sites[0],h=z.history[0];h.access='key';s.journey={destination:'base',objective:'relic',name:'Найти меру',reason:'Сравнить права доступа'};
const append=(from,access)=>{s.phases.push({...s.phases[0],id:from});z.history.push({...h,from,change:'reuse',access})};
append('open','public');
 const open=run(s);
 assert.deepEqual(open.w.walks[0].actions,['goal']);
 assert.ok(!open.sc.actions['base.credential']);
 append('restored','permit');
 const restored=run(s);
 const [former,publicHall,current]=restored.w.snapshots;
 assert.equal(former.actions['base.credential.seen'].kind,'key');
 assert.equal(current.actions['base.credential'].kind,'permit');
 assert.equal(restored.w.walks[0].actions.join('/'),'base.credential/goal');
 assert.deepEqual([former,publicHall,current].map(s=>s.edges.filter(e=>e.needs?.length).length),[1,0,1]);
 const invalid=clone(restored.d.source);invalid.actions.find(a=>a.id==='goal').requires=['base.credential.seen'];
 assert.throws(()=>review(invalid),/expires first/);
 }
 const earlier=tri();
 earlier.phases.push({...earlier.phases[0],id:'later',event:'Расширение промысла'});
 earlier.sites[0].history.push({...earlier.sites[0].history[0],from:'later',change:'replace',name:'Новая мастерская'});
 const initial=run(earlier),enlarged=clone(earlier);
 enlarged.sites[0].history[1].properties={scale:1.43};
 const revised=run(enlarged,initial.d),unchanged=run(enlarged,revised.d);
 assert.ok(revised.w.layout.base.w>initial.w.layout.base.w);
 assert.deepEqual(revised.w.snapshots[0],initial.w.snapshots[0]);
 for(const id of ['middle','end'])assert.deepEqual(revised.w.layout[id].center,initial.w.layout[id].center);
 assert.ok(!revised.r.changes.affected.some(x=>x.id.startsWith('seen/')));
 assert.deepEqual(unchanged.r.changes.affected,[]);
 assert.equal(revised.d.geometryDigest,unchanged.d.geometryDigest);
 for(const field of ['actions','links']){
   const requested=example('cups');requested[field]=[];
   const considered=review(requested);
   assert.deepEqual(considered.source[field],[]);assert.ok(considered.conflicts.length);
   assert.equal(last(considered.preview).sites.length,2);assert.throws(()=>approve(considered),/конфликт/);
 }
 const empty=specimen('form.guild');empty.links=[];empty.actions=[];
 const proposal=review(specimen('form.guild'),run(empty).d);
 assert.deepEqual(proposal.source.actions,[]);assert.deepEqual(proposal.source.links,[]);
 const f=specimen('arch.communitycemetery'),record=f.sites[0].history[0];
 delete record.type;record.needs=['inside'];record.prefer='arch.communitycemetery';record.purpose='burial';
 const other=run(f);
 assert.notEqual(other.d.decisions[0].type,record.prefer);
 assert.equal(other.r.resolutions[0].requested,record.prefer);
 assert.ok(other.r.resolutions[0].requestedName.ru);
 assert.ok(other.r.resolutions[0].cost&&other.r.resolutions[0].verified.physical);
 record.type=record.prefer;delete record.prefer;
 assert.ok(review(f).conflicts.length);
 const locked=specimen('form.temple');const h=locked.sites[0].history[0];h.access='key';
 const gate=complete(locked,L).source;gate.actions[0].anchor='inner';
 const rejection=review(gate);assert.ok(rejection.conflicts.length);
 const secret=example('cups'),prepared=complete(secret,L).source,scene=compile(prepared).snapshots.at(-1);
 assert.ok(scene.actions.seam);assert.ok(!scene.actions.valve.requires.includes('seam'));
 const altered=clone(scene),id=altered.edges.find(e=>e.needs?.includes('seam'));
 id.needs=['seam','sluice'];
 assert.ok(auditSurface(altered).failures.some(x=>x.edge===id.id));
 assert.equal(auditSurface(scene).failures.length,0);
 return {credentialPeriods:['key','public','permit'],lateEnlargement:[initial.w.layout.base.w,revised.w.layout.base.w],previousDatesStable:true,explicitEmpty:true,circularKey:rejection.conflicts[0].why,substitute:other.d.decisions[0].type,intermediateMismatchDetected:true};
}
function detours(){
 const rows=[];
 for(let n=3;n<=7;n++)for(let i=0;i<5;i++){
   const s=tri((i-2)*3);s.seed=62+i*3+n;s.spacing='listed';
   const more=Array.from({length:n-3},(_,j)=>({...clone(s.sites[1]),id:'place'+j,height:(3*j+i*2)%10-5,
     terrain:['bank','plain','slope','ridge'][j]}));
   s.sites.splice(2,0,...more);
   if(i%2===1)s.sites[1].height=-2;
   const p=review(s);
   assert.deepEqual(p.conflicts.map(x=>x.why),[],'detour '+n+'/'+i);
   const w=compile(p.source),sc=last(w),[route,rim]=w.walks;
   assert.equal(route.touched.length,n-1);
   assert.equal(route.drift+rim.drift,0);
   assert.deepEqual(rim.touched,['bypass']);
   assert.equal(sc.terrain.filter(t=>t.owner.startsWith('shelf:')).length,n-2);
   const border=sc.entities['link:bypass'].properties.terrainEdge,edge=sc.edges.find(e=>e.id==='bypass');
   assert.ok(edge.via.every(p=>p[1]>=border+2),'approach cuts through the end of a slope');
   rows.push({sites:n,seed:s.seed,ground:s.sites.map(z=>z.height),walks:[route.length,rim.length],returnError:rim.drift});
 }
 return rows;
}
function test(){return {interview:interview(),shrine:shrine(),roads:roads(),detours:detours(),machines:machines(),protection:protection()}}
module.exports={test,shrine,roads,machines,interview,protection};
