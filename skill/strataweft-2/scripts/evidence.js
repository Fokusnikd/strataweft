'use strict';
// A fact names something in the fiction. It cannot contain a catalogue answer.
// A qualifying reading still has to pass the site's technology and access checks.
const {asset,check,index,own,isText,lintKeys,plain,safeKey}=require('./core');
const {accepts}=require('./knowledge');
const roles='place activity practice memory belief skill change access rule service'.split(' ');
const stances='stated inferred tradition denied unknown question'.split(' ');
const abilities=['trace','use','repair','make','teach','understand'];
const assists={care:['council','housing','worship'],food:['store','supply','trade','housing','work'],
 communication:['science','transport','work'],leisure:['council','housing'],earthwork:['work','defence','housing']};
const suits=(purpose,a)=>a.rooms.some(g=>accepts(purpose,g)||assists[g]?.includes(purpose));
const receiver=(service,a,ids)=>suits(service.purpose,a)&&
  (a.rooms.some(g=>accepts(service.purpose,g))||service.facts?.some(f=>ids?.includes(f)));
const compatible=(ctx,a,ids)=>a.chapter==='layers'||suits(ctx.purpose,a)||a.rooms.some(g=>ctx.relatedGroups?.includes(g))||
 ctx.services?.some(t=>receiver(t,a,ids));
const allowedRoles={
 mythology:['memory','belief'],beliefs:['belief','practice'],technology:['skill'],
 material:['practice','activity','change'],society:['practice','activity','rule','access'],
 settlements:['place','activity','change','service'],layers:['change']
};
const english=k=>k.replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase();
function install(L){
 const labels=asset('concepts'),features=asset('features');
 L.concepts={...labels,...features,...L.jobs};
 L.architecture=asset('architecture');
 check(Object.keys(L.architecture).length===Object.keys(L.members).length,'architecture','Missing building conditions');
 for(const [id,traits] of Object.entries(L.architecture)){
   check(own(L.members,id)&&traits.length>=2&&new Set(traits).size===traits.length&&traits.every(k=>own(L.concepts,k)),id,'Invalid architectural context');
 }
 L.criteria=asset('criteria');
 const seen=new Set();
 for(const [ref,parts]of Object.entries(L.criteria)){
  check(own(L.hands,ref)&&parts.length,ref,'Unknown practice');
  for(const p of parts){
   check(p.length>=2&&new Set(p).size===p.length&&p.every(v=>safeKey(v)&&own(L.concepts,v)),ref,'A reason needs distinct named observations');
   p.forEach(v=>seen.add(v));
  }
 }
 check(Object.keys(L.hands).every(k=>own(L.criteria,k))&&Object.keys(labels).every(k=>seen.has(k)),'criteria','Missing trigger or unused term');
 return {labels,features,architecture:L.architecture,criteria:L.criteria,roles,stances,abilities,assists,allowedRoles};
}
const contract=['id','site','culture','region','from','until','quote','why','role','actor','stance','tags','mode','access','purpose','required','state','subject','right'];
function validate(s,L){
 if(!s.meaning)return;
 const m=s.meaning;
 check(plain(m)&&m.version===1&&Array.isArray(m.facts),'meaning','Use meaning.version 1 and a list of facts');
 lintKeys(m,['version','facts','debate','notes','readBy'],'meaning');
 index(m.facts,'meaning.facts');
 if(m.readBy!==undefined)check(['offline','agent','author'].includes(m.readBy),'meaning.readBy','Name the interpreter');
 if(m.debate){
   index(m.debate,'meaning.debate');
   for(const q of m.debate){
     lintKeys(q,['id','question','why','options'],q.id);
     check(isText(q.question)&&isText(q.why)&&(!q.options||Array.isArray(q.options)&&q.options.every(isText)),q.id,'Provide a fundamental question and reason');
   }
 }
 const dates=s.phases.map(x=>x.id);
 for(const f of m.facts){
  lintKeys(f,contract,f.id);
  const scopes=['site','culture','region'].filter(k=>own(f,k));
  check(scopes.length===1&&(f.site==='*'||s.sites.some(z=>z.id===f.site)||s.cultures.some(c=>c.id===f.culture)||s.sites.some(z=>z.region===f.region)),f.id,'Уточните место, культуру или регион факта');
  check(dates.includes(f.from)&&(!f.until||dates.indexOf(f.until)>dates.indexOf(f.from)),f.id,'Период факта вне истории');
  check(roles.includes(f.role)&&stances.includes(f.stance),f.id,'Уточните роль и достоверность факта');
  check(isText(f.quote)&&s.story.includes(f.quote),f.id,'В рассказе нет исходной фразы / Exact passage missing');
  check(f.stance!=='inferred'||isText(f.why),f.id,'Допущению нужна причина / Explain the assumption');
  check(f.actor===undefined||isText(f.actor),f.id,'Кто действует?');
  check(Array.isArray(f.tags)&&(f.tags.length||['access','service','rule'].includes(f.role))&&new Set(f.tags).size===f.tags.length&&f.tags.every(x=>typeof x==='string'&&own(L.concepts,x)),f.id,'Неизвестный признак / Use catalog --concepts');
  check(f.role==='skill'?abilities.includes(f.mode):!own(f,'mode'),f.id,'Разделите технологические возможности');
  check(f.role==='access'?['key','public','permit'].includes(f.access):!own(f,'access'),f.id,'Укажите вид допуска');
  check(f.role==='service'?own(L.programs,f.purpose):!own(f,'purpose'),f.id,'Укажите функцию помещения');
  if(f.state!==undefined)check(f.role==='skill'&&['operating','idle','broken','remnant'].includes(f.state),f.id,'Specify observed machine state');
  if(f.right!==undefined)check(f.role==='skill'&&typeof f.right==='boolean',f.id,'Specify authorization separately');
  if(f.subject!==undefined)check(safeKey(f.subject),f.id,'Use a stable local name for this device');
  check(f.required===undefined||typeof f.required==='boolean',f.id,'required must be boolean');
 }
}
function applies(f,z,creator){
 return f.site==='*'||f.site===z.id||!!f.region&&f.region===z.region||!!f.culture&&f.culture===creator;
}
function positive(f){return f.stance==='stated'||f.stance==='inferred'||f.stance==='tradition'}
function active(facts,dates,when){
 const i=dates.indexOf(when);
 return facts.filter(f=>dates.indexOf(f.from)<=i&&(!f.until||i<dates.indexOf(f.until)));
}
// Only later statements of the same kind and scope can retire an earlier
// assertion. A local denial has priority over a district-wide custom.
const specificity=f=>f.site&&f.site!=='*'?4:f.region?3:f.culture?2:1;
function indexFacts(facts,dates){
 const table=new Map();
 for(const f of facts){
  if(['unknown','question'].includes(f.stance))continue;
  for(const tag of f.tags.length?f.tags:['']){
   const key=[f.role,f.mode||f.purpose||'',f.subject||'',f.role==='access'?'access.'+f.access:tag].join('/');
   const weight=(f.stance==='inferred'?0:1e7)+specificity(f)*1e5+dates.indexOf(f.from)*2+Number(f.stance==='denied');
   const row=table.get(key);
   if(!row||weight>row.weight)table.set(key,{weight,refs:[f]});
   else if(weight===row.weight)row.refs.push(f);
  }
 }
 const live=new Map();
 for(const [key,row] of table)for(const f of row.refs){
  if(!positive(f))continue;
  const tags=live.get(f)||[];if(f.role==='access')tags.push(...f.tags);else if(!key.endsWith('/'))tags.push(key.split('/').at(-1));live.set(f,tags);
 }
 return [...live].map(([f,tags])=>({...f,tags:tags.sort()})).sort((a,b)=>a.id.localeCompare(b.id,'en'));
}
// Access denials bind their own method. They do not erase a different
// concurrent permit. A later, equally explicit authorization can reopen it.
function restrictions(facts,dates){
 return facts.filter(f=>f.role==='access'&&f.stance==='denied'&&
   !facts.some(g=>g.role==='access'&&g.access===f.access&&g.stance==='stated'&&
     (specificity(g)>specificity(f)||specificity(g)===specificity(f)&&dates.indexOf(g.from)>dates.indexOf(f.from))));
}
// A decree can change access without ending work in the building. Only a
// real change of use, demolition or construction cuts previous local tasks.
function foundation(z,d,day){
 return z.history.filter((h,i)=>d.indexOf(h.from)<=d.indexOf(day)&&
   (['found','replace','clear','over'].includes(h.change)||
    h.change==='reuse'&&z.history[i-1]?.purpose!==h.purpose)).at(-1);
}
function material(f){return f.stance!=='tradition'&&f.role!=='belief'&&f.role!=='memory'}
function signature(a,h,live,L){
 const ok=allowedRoles[a.chapter];
 const pool=live.filter(f=>f.role==='place'?material(f)&&a.chapter==='settlements':
    material(f)||['mythology','beliefs'].includes(a.chapter));
 const partial=new Set(),matches=[],reasons=[];
 for(const clause of L.criteria[a.ref]){
  const matched=pool.filter(f=>f.tags.some(k=>clause.includes(k)));
  const tags=new Set(matched.flatMap(f=>f.tags));
  if(!clause.every(k=>tags.has(k))){clause.filter(k=>!tags.has(k)).forEach(k=>partial.add(k));continue}
  const hosts=matched.filter(f=>ok.includes(f.role));
  if(!hosts.length)continue;
  if(!compatible(h,a,matched.map(f=>f.id)))return {skip:'purpose'};
  // A legend can justify a memorial. Neither a legend nor equipment lying
  // nearby proves possession of the skill needed to operate a workshop.
  const modes=['make','repair','teach','use','trace'];
  const proofs=a.chapter==='technology'?hosts.filter(f=>f.stance==='stated'&&modes.includes(f.mode)&&
    clause.every(k=>hosts.some(other=>other.stance==='stated'&&other.mode===f.mode&&
      other.subject===f.subject&&other.tags.includes(k)))):hosts;
  if(!proofs.length){reasons.push('skill');continue}
  if(a.chapter==='mythology'&&!matched.some(f=>f.stance==='tradition'||f.role==='belief')){reasons.push('claim');continue}
  const owner=hosts.find(f=>f.actor)?.actor||h.patron||h.institution;
  const mode=a.chapter==='technology'?modes.find(t=>proofs.some(f=>f.mode===t)):undefined;
  if(a.chapter==='technology'&&!mode){reasons.push('skill');continue}
  if(mode==='use'&&proofs.filter(f=>f.mode===mode).every(f=>f.right===false||['broken','remnant'].includes(f.state))){reasons.push('access');continue}
  const origins=mode?proofs:matched;
  matches.push({clause,mode,owner,causes:origins.map(q=>q.id),required:origins.some(f=>f.required)});
 }
 if(matches.length){
   // A second sufficient explanation cannot generate a duplicate or be
   // discarded on the first hit. Keep the individual support sets.
   const {mode,owner}=matches[0],clause=[...new Set(matches.flatMap(q=>q.clause))];
   return {decision:'adopt',ref:a.ref,auto:true,...(mode?{mode}:{}),...(owner?{by:owner}:{}),
     causes:[...new Set(matches.flatMap(x=>x.causes))].sort(),clause,
     grounds:matches.map(x=>({clause:x.clause,causes:x.causes,mode:x.mode})),
     required:matches.some(q=>q.required),why:clause.map(t=>L.concepts[t]).join(' · ')};
 }
 return {skip:reasons[0]||'role',needs:[...partial]};
}
function resolve(h,facts,dates,L){
 const live=indexFacts(facts,dates),hits=[],excluded={},near=[];
 const dictionary=new Set(live.flatMap(f=>f.tags));
 const refs=Object.keys(L.hands).sort();
 for(const key of refs){
  const a=L.hands[key],rule=L.criteria[key];
  if(!rule.some(words=>words.every(k=>dictionary.has(k)))){
    (excluded.missing??=[]).push(key);continue;
  }
  const reading=signature(a,h,live,L);
  if(reading.skip){(excluded[reading.skip]??=[]).push(key);near.push(key)}
  else hits.push(reading);
 }
 // Store the complement as a count rather than copying 371 rejected names
 // for each room. The locked criteria allow any one omission to be queried.
 const counts=Object.fromEntries(Object.entries(excluded).map(([k,v])=>[k,v.length]));
 return {facts:facts.map(f=>f.id),hits,counts,near:near.map(key=>[key,Object.keys(excluded).find(k=>excluded[k].includes(key))])};
}
module.exports={restrictions,foundation,allowedRoles,install,validate,suits,receiver,compatible,positive,active,applies,indexFacts,resolve,signature,roles,stances,abilities,english,specificity,material};
