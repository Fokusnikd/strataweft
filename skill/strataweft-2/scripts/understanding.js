'use strict';
// This pass is run on the effective copy, never on the author's draft.
// Routing must see changes of use/access and any new destinations.
const {check,clone,own}=require('./core');
const E=require('./evidence');
const set=a=>[...new Set(a)];
const domains={
 knowledge:'copy reading writing archive teach manuscript press records study script paper',
 worship:'prayer offering pilgrimage worship vow shrine devotion procession silence ritual relic',
 work:'craft tool metal mould smelt trade furnace repair apprentice teach',
 repair:'repair machine maintenance spare work craft study',
 transport:'harbor crossing trade travel cart ship relay rail road',
 council:'assembly law judgment public vote civic authority',
 defence:'defence guard soldier license watch command patrol siege',
 store:'storage reserve grain cold dry freight records license',
 housing:'home residence guest private care kin',
 burial:'burial mourning memory prayer stone',
 supply:'water irrigation pump drainage flow spring',
 science:'sky compute network study instrument facility',
 trade:'market money exchange merchant trade shop measure retail coin',
 industry:'mill factory metal work freight machine steam'
};
const jobAliases={archive:['reading'],manuscript:['reading'],print:['press'],smelt:['metal'],duplication:['copy'],
 law:['judgment'],storage:['reserve'],apprentice:['study'],teach:['study'],writing:['copy'],examination:['study'],
 furnace:['heat'],irrigation:['water'],guardian:['watch'],ferry:['crossing'],shrine:['offering'],mourning:['memory']};
const permits=(purpose,k)=>domains[purpose]?.split(' ').includes(k);
function jobs(f,L){
 if(!E.material(f)||!['activity','practice','service','skill'].includes(f.role)||f.mode==='trace')return [];
 return set(f.tags.flatMap(k=>jobAliases[k]||(own(L.jobs,k)?[k]:[])));
}
function scope(s,z,h,d){
 const creator=h.culture||s.phases[d.indexOf(h.from)].culture;
 return s.meaning.facts.filter(f=>E.applies(f,z,creator));
}
function phases(s,z,d){
 const owners=new Set(z.history.map(h=>h.culture||s.phases[d.indexOf(h.from)].culture));
 const events=s.meaning.facts.filter(f=>f.culture?owners.has(f.culture):E.applies(f,z,z.history[0].culture));
 const boundaries=new Set(events.flatMap(f=>[f.from,f.until]).filter(Boolean));
 const local=new Set(z.history.map(h=>h.from));
 for(const from of d){
  if(local.has(from)||!boundaries.has(from))continue;
  const old=z.history.filter(h=>d.indexOf(h.from)<d.indexOf(from)).at(-1);
  if(!old)continue;
  const h={...clone(old),from,change:'restore',confidence:'reconstruction',reason:events.find(f=>f.from===from)?.quote||old.reason||z.purpose};
  // A change of access does not re-found a building. Remove derived
  // properties before applying the next mandate.
  h.recurrence=old.from;
  z.history.push(h);
  z.history.sort((a,b)=>d.indexOf(a.from)-d.indexOf(b.from));
 }
}
function validateChoices(s,z,h,active,facts,decisions){
 const rows=active.filter(f=>f.role==='access'&&E.material(f));
 rows.sort((a,b)=>Number(b.stance==='stated')-Number(a.stance==='stated')||E.specificity(b)-E.specificity(a)||s.phases.findIndex(p=>p.id===b.from)-s.phases.findIndex(p=>p.id===a.from));
 const restrictions=E.restrictions(facts,s.phases.map(p=>p.id));
 const permitted=key=>!restrictions.some(f=>f.access===key);
 const first=rows.find(q=>permitted(q.access));
 if(first){
   if(h.access&&first.stance==='inferred'&&permitted(h.access))return;
   if(!h.access||h.recurrence||first.from===h.from)h.access=first.access;
 }else if(!permitted(h.access||'public')){
   h.access=['permit','key','public'].find(permitted);
   decisions.push({kind:'entry',from:h.from,site:z.id,access:h.access,facts:restrictions.map(f=>f.id),
     why:s.language==='en'?'Use an admissible entry method after applying the explicit bans.':'Выбран доступный способ входа с учётом явных запретов.'});
 }else return;
 if(h.access!=='public'){h.needs=set([...(h.needs||[]),'inside','locked']);h.public=false}
 else {h.needs=(h.needs||[]).filter(k=>k!=='locked');h.public=true}
}
function seed(s,L,decisions){
 if(!s.meaning)return;
 E.validate(s,L);
 const dates=s.phases.map(p=>p.id);
 for(const z of s.sites)phases(s,z,dates);
}
function derive(s,L,decisions){
 if(!s.meaning)return;
 const d=s.phases.map(p=>p.id);
 for(const z of s.sites){
  let earlier=null;
  for(const h of z.history){
   require('./inheritance').carry(z.history.slice(0,z.history.indexOf(h)),h);
   const born=E.foundation(z,d,h.from);
   const cleared=['clear','replace','over'].includes(born.change);
   const facts=E.active(scope(s,z,h,d),d,h.from).filter(f=>{
     if(f.site!==z.id||d.indexOf(f.from)>=d.indexOf(born.from))return true;
     if(cleared)return false;
     return born.change!=='reuse'||['place','memory','change'].includes(f.role);
   });
   for(const id of (h.services||[]).flatMap(a=>a.facts)){
     if(!facts.some(f=>f.id===id)){
       const origin=s.meaning.facts.find(f=>f.id===id);
       if(origin)facts.push(origin);
     }
   }
   const live=E.indexFacts(facts,d);
   const holder=live.filter(f=>f.role==='rule'&&f.actor&&E.material(f)).sort((a,b)=>
     Number(b.stance==='stated')-Number(a.stance==='stated')||E.specificity(b)-E.specificity(a)||d.indexOf(b.from)-d.indexOf(a.from))[0]||
      live.find(f=>f.actor&&E.material(f)&&f.role!=='place');
   if(holder?.role==='rule'&&(!h.patron||h.recurrence))h.patron=holder.actor;
   if(!h.patron&&holder)h.patron=holder.actor;
   if(!h.belief&&live.some(f=>f.role==='practice'&&f.tags.some(k=>permits('worship',k))))h.belief='local';
   const memory=live.find(f=>f.stance==='tradition'&&['memory','belief'].includes(f.role));
   if(memory&&!h.myth)h.myth=memory.id;
   const rejected=facts.filter(f=>f.stance==='denied');
   // Reject an activity at the programme level only when the actor
   // actually stops doing it. Losing the ability to build a mill does
   // not prohibit operating a surviving mill.
   const banned=set(rejected.filter(f=>f.role==='activity').flatMap(f=>jobs(f,L))).filter(k=>!live.some(f=>jobs(f,L).includes(k)));
   const acted=live.flatMap(f=>jobs(f,L));
   // Activities from an authored list may be more specific than the reading.
   // A place noun never enters this list.
   const activities=set([...(h.activities||[]),...acted]).filter(k=>!banned.includes(k)).sort();
   if(activities.length||h.activities)h.activities=activities;
   const disputes=require('./decisions').disputes(s,z,h,facts,live);
   if(!disputes.length)validateChoices(s,z,h,live,facts,decisions);
   const analysis=E.resolve(h,facts,d,L);
   const leading=set(live.filter(f=>f.role!=='place').flatMap(f=>jobs(f,L)).filter(k=>permits(h.purpose,k)));
   if(activities.includes('copy')&&h.purpose==='knowledge'&&!leading.includes('copy'))leading.push('copy');
   const reasons=live.filter(f=>f.role!=='place'&&jobs(f,L).some(k=>leading.includes(k))).map(f=>f.id);
   const uses=live.filter(f=>f.role==='skill'&&f.stance==='stated').map(f=>f.mode);
   const basis=live.filter(f=>E.material(f)&&f.mode!=='trace'&&f.role!=='access'&&f.role!=='change'&&
     (f.role!=='service'||f.purpose===h.purpose));
   const signs=set(basis.flatMap(f=>f.tags)).sort();
   const blockedTraits=set(rejected.filter(f=>E.material(f)&&['activity','place'].includes(f.role))
     .flatMap(f=>f.tags)).filter(t=>!signs.includes(t));
   const support=basis.map(f=>({id:f.id,tags:f.tags,role:f.role,actor:f.actor,mode:f.mode}));
   const fixed=h.type||null;
   h.reading={...analysis,disputes,role:h.purpose,primary:leading.sort(),reasons,banned,uses:set(uses),
     forbiddenAccess:E.restrictions(facts,d).map(f=>f.access),vocabulary:set(live.flatMap(f=>f.tags)).sort(),signs,blockedTraits,support,devices:require('./capability').tools(h,facts,live,d),fixed,previous:earlier?.from||null,creator:born.from,holder:holder?.id||null};
   decisions.push({kind:'reading',id:'reading.'+z.id+'.'+h.from,site:z.id,from:h.from,
      why:live.map(f=>f.id).join(', '),activities,chosen:analysis.hits.map(a=>a.ref)});
   earlier=h;
  }
 }
}
// A compatible aisle or motif is insufficient evidence for adopting an
// unrelated institution. Explicitly chosen hosts and subsequent re-use
// remain possible. Bracket broad uses by the work they must actually host.
const allies={
 knowledge:['education','knowledge','culture'],worship:['sanctuary','ritual'],work:['craft','industry'],trade:['trade'],
 council:['civic'],repair:['craft','industry'],store:['storage','food'],industry:['industry','energy','craft'],
 defence:['stronghold','defence'],housing:['household','housing'],supply:['water','food'],burial:['burial'],
 transport:['transport','waterfront','communication'],science:['science','knowledge','communication']
};
function constrain(h,card,brief,id,add,block,L){
 const r=h.reading;
 if(!r)return;
 const core=r.primary,group=card?.group;
 // A period permits specialised processes, it is not evidence that they
 // occur at this workshop. A general work hall can take the actual tools.
 if(h.purpose==='work'&&r.signs.length&&!h.type){
   const words=new Set([...r.signs,...(h.activities||[])]);
   const extra=brief.jobs.filter(job=>job!=='craft'&&!words.has(job));
   const exact=L.architecture[id]?.every(t=>r.signs.includes(t));
   if(card&&!exact&&extra.length)add('Нет основания для специализации / Unconfirmed workshop process · '+extra.join(', '),-19);
   if(!card&&brief.jobs.includes('craft'))add('Свободная мастерская для указанного ремесла / Flexible workshop',12);
 }
 if(group&&group!==h.purpose&&!allies[h.purpose]?.includes(group)&&!h.relatedGroups?.includes(group)){
  block('Основная функция не допускает замену на '+group+' / Preserve the primary use');return;
 }
 if(r.banned.some(k=>brief.jobs.includes(k))){block('Занятие исключено в этом периоде / Activity excluded');return}
 if(h.purpose==='transport'&&h.services?.some(t=>t.water)&&!brief.jobs.includes('crossing')&&
    !(brief.jobs.includes('harbor')&&['jetty','hoist','crate'].includes(brief.mark))){
   block('Перевалке нужен переход или рабочий причал / The transfer needs a crossing or quay');return;
 }
 const ideal=L.architecture[id]||[];
 const matches=ideal.filter(t=>r.signs.includes(t));
 const prohibited=ideal.filter(t=>r.blockedTraits.includes(t));
 if(prohibited.length&&matches.length>=ideal.length-1)block('Явно исключено / Prohibited · '+prohibited.join(', '));
 const participants=r.support.filter(t=>t.tags.some(k=>matches.includes(k)));
 const meaningful=participants.some(q=>q.role!=='place')||!core.length;
 if(matches.length>1&&meaningful){
   const full=matches.length===ideal.length;
   add((full?'Совпало назначение и устройство / Matching use and fabric · ':'Частичные признаки / Partial match · ')+matches.join(', '),
     (full?32:0)+Math.round(8*matches.length/ideal.length)+matches.length);
 }
 const relevant=core.filter(k=>brief.jobs.includes(k));
 if(relevant.length)add('Основное занятие · '+relevant.join(', '),14+3*(relevant.length-1));
 if(h.purpose==='knowledge'&&core.includes('copy')&&brief.jobs.includes('copy'))add('Письмо и изготовление копий',16);
}
module.exports={seed,derive,jobs,permits,constrain,domains,allies};
