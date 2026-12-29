'use strict';
const assert=require('node:assert/strict');
const base='../skill/strataweft-2/scripts/';
const {clone,digest,kind}=require(base+'core'),{library}=require(base+'library');
const {brief,propose}=require(base+'interview'),{example}=require(base+'world');
const {review,approve,build,checkWorld}=require(base+'review');
const {route,Walk}=require(base+'proof'),Basis=require(base+'explain');
const L=library();
const prompts=[
 "В средневековой долине у реки монахи ведут архив. Здесь ученики делают копии рукописей и читают летописи.",
 "Монахи хранят архив у реки в средневековой долине. Тут ученики копируют рукописи и читают летописи.",
 "In a medieval valley next to the river the monks keep an archive. Students copy manuscripts and read the chronicles."
];
const initial=prompts[0],last=w=>w.snapshots.at(-1),items=s=>Object.values(s.entities).filter(e=>e.kind==='item'||e.kind==='machine');
const source=(text=initial,lang='ru',seed=37)=>propose(text,{language:lang,seed},L).source;
function make(s,prior=null){
 const r=review(clone(s),prior,L);
 assert.deepEqual(r.conflicts.map(c=>[c.site,c.why]),[]);
 const design=approve(clone(r),L),world=build(clone(design),L);
 assert.equal(r.geometryDigest,design.geometryDigest);
 assert.deepEqual(world.meaning,r.source.meaning);
 return {r,design,world,scene:last(world)};
}
function known(){
 const examples=prompts.map((p,i)=>make(source(p,i===2?'en':'ru')));
 const keys=examples.map(({world,scene})=>[scene.entities['building:origin'].type,scene.sites[0].terrain,world.contribution.direct]);
 for(const pair of keys){
   assert.deepEqual(pair,keys[0]);
   assert.equal(pair[0],'arch.scriptorium');assert.equal(pair[1],'bank');
   assert.ok(pair[2].includes('soc.community-copies'));
 }
 const plain=examples[0].scene;
 for(const q of examples){
   assert.deepEqual(q.scene.links,[]);
   assert.equal(q.scene.sites.length,1);assert.ok(q.scene.entities['shore:origin']);
   assert.equal(items(q.scene).filter(e=>['shelf','archive'].includes(e.role)).length,1);
 }
 const drop=make(source(initial+' Монахи больше не перевозят книги.')).world;
 assert.deepEqual(drop.contribution.direct,keys[0][2]);
 assert.equal(last(drop).sites.length,1);assert.equal(last(drop).links.length,0);
 const access=make(source(initial+' После завоевания чтение разрешено только писцам.')).world;
 assert.equal(access.snapshots.length,2);
 assert.equal(access.snapshots[0].entities['zone:origin'].authority.access,'public');
 assert.equal(last(access).entities['zone:origin'].authority.access,'permit');
 assert.ok(last(access).actions['origin.credential']);
 const transport=[];
 for(const n of [0,1,37,42,103]){
   const q=make(source(initial+' Монахи переправляют книги через реку.','ru',n)).scene;
   assert.equal(q.sites.length,2);
   const [one,two]=q.sites;
   assert.equal(one.type,'arch.scriptorium');
   const needs=q.entities[two.owner].services[0];
   const end=q.nodes[needs.shore],height=q.entities['shore:'+two.id].properties.waterline;
   assert.ok(end.at[2]-height>.2&&end.at[2]-height<.4);
   const path=route(q,q.start,end.id,new Set());
   assert.ok(path.some(k=>k.e.link));
   const walk=new Walk(q);walk.go(end.id);walk.go(q.start);
   transport.push({seed:n,type:two.type,walk:path.map(x=>x.e.id),start:q.nodes[q.start].at[2],surface:end.at[2],water:height});
 }
 assert.ok(!plain.entities['building:origin'].applications.some(a=>a.mark==='jetty'));
 return {prompts,keys,transport,negative:drop.contribution.direct,rights:access.snapshots.map(s=>s.entities['zone:origin'].authority.access)};
}
function combined(){
 const cases=[];
 for(const [a,b] of [[true,true],[false,true],[true,false],[false,false]]){
   const s=source();s.story+=' Паломники спасли рукописи.';
   if(!a)for(const f of s.meaning.facts)f.tags=f.tags.filter(k=>k!=='archive');
   s.meaning.facts=s.meaning.facts.filter(f=>f.tags.length);
   if(b)s.meaning.facts.push({id:'rescue',role:'activity',tags:['manuscript','rescue'],actor:'Паломники',stance:'stated',
      quote:'Паломники спасли рукописи.',site:'origin',from:'age1'});
   const q=make(s),shelves=items(q.scene).filter(e=>['shelf','archive'].includes(e.role));
   assert.equal(shelves.length,a||b?1:0);
   if(a||b)assert.equal(shelves[0].evidenceRefs.length,Number(a)+Number(b));
   assert.equal(q.world.contribution.meaning.merged,a&&b?1:0);
   cases.push({copy:a,rescue:b,count:shelves.length,id:shelves[0]?.id,at:shelves[0]?.at});
 }
 assert.equal(new Set(cases.slice(0,3).map(c=>c.id)).size,1);
 assert.equal(new Set(cases.slice(0,3).map(c=>digest(c.at))).size,1);
 const s=source();
 s.story+=' Здесь же печатают и издают книги.';
 s.meaning.facts.push({id:'publisher',role:'activity',tags:['publish','press'],actor:'Печатники',stance:'stated',
    quote:'Здесь же печатают и издают книги.',site:'origin',from:'age1'});
 const q=make(s);
 const receipts=['soc.nushu','soc.community-copies','soc.publisher'].map(ref=>Basis.describe(q.world,q.scene,'origin',ref));
 assert.equal(new Set(receipts.map(t=>t.entity)).size,3);
 for(const t of receipts)assert.ok(t.entity&&t.basis.length&&t.sources.length&&q.scene.parts.some(p=>p.owner===t.entity));
 const neutral=Basis.describe(q.world,q.scene,'origin','tech.data_centre');
 assert.equal(neutral.mode,'missing');assert.ok(neutral.missing[0].length);
 return {cases,independent:receipts.map(t=>({ref:t.ref,physical:t.entity,rule:t.operation,from:t.causes}))};
}
function dual(s){
let a=s.sites[0],b=structuredClone(a);b.id='south';b.name='Тихий архив';b.height=3;s.sites.push(b);
s.cultures.push({id:'royal',name:'Канцелярия',motive:'Перепись',properties:{wall:'iron',lining:'plaster',emblem:'rose'}})
s.phases.push({id:'age2',name:'Падение',event:'Новая власть',culture:'royal',horizon:'network'})
s.story+=' После завоевания чтение разрешено только писцам.'
for(const f of s.meaning.facts)f.site='*'
s.meaning.facts.push({id:'right',quote:'После завоевания чтение разрешено только писцам.',from:'age2',actor:'Писцы',role:'access',site:'origin',stance:'stated',access:'permit',tags:['license']})
}
function inheritance(){
 const s=source();dual(s);
 const {world:w,scene:sc}=make(s),n=sc.entities['zone:origin'],before=w.snapshots[0].entities['zone:origin'];
 const south=sc.entities['zone:south'];
 assert.equal(n.authority.access,'permit');assert.equal(south.authority.access,'public');
 for(const k of ['scale','levels','streetWidth','alignment','wall','support','bay']){
   assert.deepEqual(n.properties[k],before.properties[k]);assert.equal(n.lineage[k].from,'age1');
 }
 const z=s.sites[0];
 const repaired=clone(s);
 repaired.sites[0].history.push({from:'age2',name:'Ремонт',purpose:'knowledge',change:'restore',culture:'royal',reason:'Ремонт'});
 const repair=make(repaired).scene.entities['zone:origin'];
 assert.equal(repair.properties.lining,'plaster');assert.equal(repair.properties.wall,'stone');
 const cut=clone(repaired);cut.sites[0].history[1].change='clear';
 cut.meaning.facts.pop();
 const after=make(cut).scene.entities['zone:origin'];
 assert.equal(after.properties.wall,'iron');assert.equal(after.lineage.wall.from,'age2');
 const culture=clone(s);
 culture.meaning.facts= culture.meaning.facts.filter(f=>f.role!=='access');
 culture.story+=' Все архивы открыты. Только на севере, возможно, нужен ключ.';
 culture.meaning.facts.push({id:'all',culture:'people',from:'age1',stance:'stated',quote:'Все архивы открыты.',actor:'people',
     role:'access',access:'public',tags:['public']},
    {id:'guess',site:z.id,from:'age1',stance:'inferred',quote:'Только на севере, возможно, нужен ключ.',why:'Гипотеза',actor:'people',
     role:'access',access:'key',tags:['license']});
 const q=review(culture);
 assert.ok(q.brief.questions.some(p=>p.id.includes('guess')));
 assert.equal(q.source.sites[0].history[0].access,'public');
 assert.throws(()=>approve(q),/answers/);
 const contradictory=clone(s);
 contradictory.meaning.facts.push({...contradictory.meaning.facts.at(-1),id:'unlocked',access:'public'});
 const issue=review(contradictory);
 assert.equal(issue.conflicts[0].site,'origin');assert.deepEqual(issue.conflicts[0].facts.sort(),['right','unlocked']);
 assert.deepEqual(last(issue.preview).sites.map(q=>q.id),['south']);assert.throws(()=>approve(issue));
 const guarded=clone(s);
 const refusal={ref:'soc.community-copies',decision:'reject',why:'Не хранить здесь.'};
 guarded.sites[0].history[0].influences=[refusal];
 guarded.sites[0].history[0].properties={support:'brace',streetWidth:3};
 const original=make(guarded);
 const res=clone(s);res.sites[0].history[0].influences=[];
 res.sites[0].history[0].properties={streetWidth:4};
 const next=make(res,original.design);
 for(const stage of next.world.snapshots){
   assert.equal(stage.entities['zone:origin'].evidence.receipts[refusal.ref].reason,'authorRefusal');
   assert.ok(stage.entities['zone:south'].evidence.receipts[refusal.ref].entity);
   assert.equal(stage.entities['zone:origin'].properties.support,'brace');
 }
 assert.ok(next.r.protection.kept.some(k=>k.endsWith('/support')));
 return {north:n.authority,south:south.authority,origin:n.lineage.wall,repaired:repair.lineage.lining,
    cleared:after.lineage.wall,conflict:issue.conflicts[0],retained:next.r.protection.kept};
}
function heritage(){
 const sample=example('ford'),a=make(sample),q=a.scene,house='zone:house',scenes=a.world.snapshots;
 const old=scenes[0],prev=old.entities[house];
 const only=(sc,role)=>items(sc).filter(e=>e.role===role);
 assert.equal(only(q,'shelf').length,1);assert.equal(only(q,'archive').length,0);
 assert.equal(only(q,'balance').length,1);assert.equal(only(q,'scales').length,0);
 const bookcase=only(q,'shelf')[0],caseData=q.entities['item:case'];
 assert.equal(bookcase.creator,'brothers');assert.equal(bookcase.custody.custodian,'scribes');
 assert.equal(bookcase.origin,'court');assert.equal(bookcase.variant,only(old,'shelf')[0].variant);
 assert.equal(caseData.custody.parts.door.from,'oath');assert.equal(caseData.custody.parts.door.value,'timber');
 assert.equal(caseData.custody.custodian,'Старший писец');assert.equal(caseData.custody.creator,'brothers');
 const entry=q.edges.find(e=>e.needs?.includes('house.credential'));
 assert.ok(entry);assert.equal(q.actions['house.credential'].kind,'permit');
 assert.ok(!route(q,q.start,entry.b,new Set())||!route(q,q.start,entry.a,new Set()));
 const walk=new Walk(q);walk.act('house.credential');walk.go(entry.a);walk.go(entry.b);walk.go(q.start);
 const annex=q.entities[house].services.find(k=>k.kind==='annex');
 walk.go(annex.node);walk.go(q.start);
 assert.ok(q.entities[annex.entity].furnishing);
 assert.deepEqual(prev.properties.wall,q.entities[house].properties.wall);
 assert.deepEqual(q.sites[0].programme.w,old.sites[0].programme.w);
 assert.deepEqual(q.sites[0].programme.d,old.sites[0].programme.d);
 const repeatSource=make(a.r.source);
 assert.equal(Object.values(repeatSource.scene.entities).filter(e=>e.kind==='annex').length,1);
 const ends=clone(sample);ends.meaning.facts.find(f=>f.id==='delivery').until='oath';
 const discontinued=make(ends);
 assert.ok(Object.values(discontinued.world.snapshots[0].entities).some(x=>x.kind==='landing'));
 assert.ok(!Object.values(discontinued.scene.entities).some(x=>x.kind==='landing'));
 assert.equal(discontinued.scene.entities[discontinued.scene.sites[1].owner].history.at(-1).status,'closed');
 const again=make(sample,a.design);
 assert.deepEqual(again.r.changes.added,[]);assert.deepEqual(again.r.changes.removed,[]);
 assert.deepEqual(again.r.changes.affected,[]);
 const more=clone(sample);
 more.meaning.facts.push({...more.meaning.facts.find(f=>f.id==='trade'),id:'again'});
 const doubled=make(more,a.design);
 assert.equal(Object.values(doubled.scene.entities).filter(e=>e.kind==='annex').length,1);
 assert.equal(doubled.scene.entities[house].services[0].facts.length,2);
 const extra=source();
 extra.meaning.facts.push({id:'hearing',site:'origin',role:'service',purpose:'council',actor:'Отец',tags:['judgment'],
   from:'age1',quote:extra.story,required:true,stance:'stated'});
 const inner=make(extra);
 assert.equal(inner.scene.entities['zone:origin'].services[0].kind,'room');
 const addLater=clone(sample),early=clone(sample);
 early.meaning.facts=early.meaning.facts.filter(f=>f.from==='court'&&!['delivery','trade'].includes(f.id));
 early.items[0].history.pop();early.phases.pop();
 for(const f of addLater.meaning.facts)if(['delivery','trade'].includes(f.id))f.from='oath';
 const origin=make(early),revision=make(addLater,origin.design);
 assert.deepEqual(revision.r.changes.affected.filter(x=>x.id.startsWith('court/')),[]);
 assert.equal(digest(revision.world.snapshots[0]),digest(origin.scene));
 const comparison=build(JSON.parse(JSON.stringify(a.design)));
 assert.equal(JSON.stringify(comparison),JSON.stringify(a.world));
 const bad=clone(a.world);bad.meaning.facts[0].stance='unknown';assert.throws(()=>checkWorld(bad),/edited/);
 return {services:q.sites.flatMap(z=>q.entities[z.owner].services.map(v=>v.kind)),room:'inner',witness:bookcase.custody,
   repaired:caseData.custody,duplicated:1,history:digest(origin.scene),repeat:a.world.contentDigest};
}
function machine(){
 const sample=example('bell'),w=make(sample).world;
 const roles=sc=>items(sc).filter(e=>e.device).map(e=>e.role);
 const first=w.snapshots[0],after=last(w);
 assert.ok(roles(first).includes('device.repair')&&!roles(after).includes('device.repair'));
 for(const sc of w.snapshots){
   const device=items(sc).find(e=>e.role==='device.body').properties;
   assert.ok(device.operate&&device.right&&!device.produce&&!device.understand);
   assert.ok(roles(sc).includes('device.controls')&&roles(sc).includes('device.veneration'));
 }
 const text='В средневековом монастыре работающую машину считают божеством.';
 const tale=make(source(text)).scene,observed=items(tale).find(e=>e.role==='device.body').properties;
 assert.ok(roles(tale).includes('device.veneration'));assert.equal(observed.state,'operating');
 assert.ok(!observed.operate&&!observed.repair&&!observed.produce&&!observed.teach);
 const legend=source(text);legend.meaning.facts=legend.meaning.facts.filter(f=>f.role!=='skill');
 assert.deepEqual(roles(make(legend).scene),[]);
 const current=sample.meaning.facts.find(f=>f.id==='start');current.right=false;
 const nope=make(sample).scene;
 assert.ok(!roles(nope).includes('device.controls'));assert.ok(items(nope).find(e=>e.device).properties.operate);
 return {before:roles(first),after:roles(after),belief:roles(tale),noRight:roles(nope)};
}
function decisions(){
 const tie=require('./coverage').specimen('arch.megalith');
 tie.sites[0].history[0].name='Площадка';
 delete tie.sites[0].history[0].type;
 tie.meaning={version:1,facts:[]};
 const first=make(tie),chosen=first.r.decisions[0];
 assert.ok(chosen.ties.length>=2);
 const other=Object.create(L);
 other.briefs=Object.fromEntries(Object.entries(L.briefs).reverse());
 const same=review(tie,null,other).decisions[0];
 assert.equal(same.type,chosen.type);
 const used=[];
 for(const seed of [3,15,28,33,73]){
   const change=clone(tie);change.seed=seed;
   const selected=review(change).decisions[0].type;
   assert.ok(chosen.ties.includes(selected));used.push(selected);
 }
 assert.ok(new Set(used).size>1);
 const s=source();
 s.meaning.facts.push({id:'pending',role:'belief',from:'age1',site:'origin',quote:s.story,stance:'question',tags:['worship'],
   why:'Существует ли культ?'});
 const pending=review(s);
 assert.ok(pending.brief.questions.some(q=>q.id.startsWith('meaning.pending.')));
 assert.throws(()=>approve(pending),/answers/);
 const lie=clone(s);lie.meaning.facts[0].quote='Это фраза из другого рассказа.';
 assert.throws(()=>review(lie),/Exact passage/);
 const manual=source();manual.meaning.facts[0].tags=['arch.scriptorium'];
 assert.throws(()=>review(manual),/concepts/);
 const independent=source();dual(independent);
 const impossible=independent.meaning.facts.at(-1);
 impossible.role='activity';impossible.tags=['battery'];impossible.required=true;delete impossible.access;
 const miss=review(independent);
 assert.equal(miss.conflicts[0].source,'meaning');assert.throws(()=>approve(miss));
 assert.ok(last(miss.preview).entities['zone:south']);
 const firm=source();firm.links=[];firm.actions=[];
 firm.sites[0].entry=[6,3,0];
 firm.meaning.facts.push({id:'cross',site:'origin',role:'service',purpose:'transport',from:'age1',quote:firm.story,
   tags:['crossing'],required:true,stance:'stated'});
 const held=make(firm);
 assert.deepEqual(held.scene.sites[0].entry,[6,3,0]);assert.deepEqual(held.scene.links,[]);
 assert.equal(held.scene.entities['zone:origin'].services[0].kind,'annex');
 assert.ok(held.scene.entities['zone:origin'].services[0].shore);
 return {ties:chosen.ties,winners:used,conflict:miss.conflicts[0],pin:held.scene.sites[0].entry};
}
function safeguards(){
 const add=(s,fields)=>{
   s.story+=' '+fields.quote;
   s.meaning.facts.push({site:'origin',from:'age1',stance:'stated',tags:[],...fields});
 };
 const a=source();
 for(const [method,quote,choice] of [['public','Свободный вход запрещён.','permit'],['permit','Пропуска не принимают.','key'],['key','Вход с ключом тоже закрыт.',null]]){
   add(a,{id:'ban.'+method,role:'access',access:method,stance:'denied',quote});
   if(!choice){
     const blocked=review(a);
     assert.ok(blocked.conflicts.some(x=>x.why.includes('способа входа')));
     assert.throws(()=>approve(blocked));
     break;
   }
   const {scene}=make(a),credential='origin.credential';
   assert.equal(scene.entities['zone:origin'].authority.access,choice);
   assert.equal(scene.actions[credential].kind,choice);
   for(const id of ['portal:origin','poi:origin.credential'])
     assert.ok(scene.entities[id].causes.includes('ban.'+method));
   const controlled=scene.edges.find(e=>e.needs?.includes(credential));
   assert.ok(controlled);
   const walk=new Walk(scene);walk.act(credential);walk.go(controlled.a);walk.go(controlled.b);walk.go(scene.start);
 }
 const c=source();add(c,{id:'print',role:'activity',tags:['press'],required:true,quote:'В архиве работает печатный стан.'});
 const {scene}=make(c),b=scene.entities['building:origin'];
 assert.equal(b.type,'arch.scriptorium');
 assert.deepEqual(items(scene).filter(x=>x.causes?.includes('print')).map(q=>q.role),['press']);
 assert.ok(!b.applications.find(x=>x.ref===b.type).causes.includes('print'));
 const d=source();add(d,{id:'gold',role:'practice',actor:'Весовщики',tags:['measure','gold','public'],quote:'При архиве весовщики публично взвешивают золото.'});
 const added=make(d),first=added.scene.entities['zone:origin'].services[0];
 assert.equal(first.kind,'annex');assert.equal(first.purpose,'trade');
 assert.ok(items(added.scene).some(e=>e.role==='balance'&&e.causes.includes('gold')&&e.evidenceRefs.includes('soc.akan-weights')));
 assert.ok(route(added.scene,added.scene.start,first.node,new Set()));
 d.sites[0].history[0].influences=[{ref:'soc.akan-weights',decision:'reject',why:'Отказ от местных мерок.'}];
 const omitted=make(d,added.design);
 assert.equal(omitted.scene.entities['zone:origin'].services?.length||0,0);
 assert.ok(!items(omitted.scene).some(e=>e.role==='balance'));
 return {negative:'permit/key/conflict',press:b.type,extra:first.id};
}
function test(){
 return {guards:safeguards(),choices:decisions(),archive:known(),combining:combined(),history:inheritance(),harbor:heritage(),machine:machine()};
}
module.exports={test,safeguards,decisions,known,combined,inheritance,heritage,machine};
if(require.main===module)console.log('Story causality',Object.keys(test()));
