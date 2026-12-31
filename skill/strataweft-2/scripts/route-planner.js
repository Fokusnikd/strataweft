'use strict';
const {check,plain,own,isText,lintKeys,digest,sample,round}=require('./core');
const slots=['junction','terrain','threshold','exit','secret','cue'];
const skills=['jump2','jump3','dash','dash2','grapple','swim','flight','hover','shrink'];
const starting=player=>skills.filter(k=>({jump2:player.jumps>=2,jump3:player.jumps>=3,dash:player.dashes>=1,dash2:player.dashes>=2})[k]);
const inferred={
 water:'bank island marsh',heights:'slope terrace cliff ridge',ledge:'cliff ridge',depth:'cliff',
 wind:'ridge',vista:'slope cliff terrace ridge',bog:'marsh',sediment:'bank marsh'
};
const service={
 work:'workshop staff tools craft',industry:'workshop maintenance tools staff cargo',
 repair:'maintenance workshop tools staff',worship:'shrine ritual',burial:'burial',
 store:'store goods staff',transport:'roads depot',trade:'market trade goods',council:'authority assembly',
 knowledge:'archive documents',housing:'housing',supply:'service',defence:'enclosure guard staff rear',
 leisure:'assembly',education:'school',agriculture:'goods',justice:'authority',
 ritual:'shrine ritual',sanctuary:'shrine ritual',food:'goods',storage:'store goods',
 craft:'workshop craft tools',civic:'assembly public',water:'water waterworks',care:'relief',
 waterfront:'bank water port',stronghold:'enclosure guard',earthwork:'enclosure',
 household:'housing',lordship:'authority hierarchy',coercion:'guard detention',
 science:'archive tools',energy:'power',communication:'signal',culture:'assembly'
};
const fields=(obj,keys,at)=>{check(plain(obj),at,'Expected object / Требуется объект');lintKeys(obj,keys.split(' '),at)};
// Links from the existing story vocabulary. Equipment, a portal or a
// surviving bridge must still be stated. A myth never grants a movement.
const equivalents={
 hill:'heights slope',mountain:'heights',river:'water',sea:'water',shore:'bank water',dock:'port water',
 flood:'water incident',gate:'barrier',guardian:'guard',fort:'enclosure',town:'streets quarters',
 square:'public',courtyard:'public',manuscript:'documents',letter:'documents',records:'documents',
 writing:'documents',teaching:'school',teach:'school',sanctuary:'shrine',worship:'ritual shrine',
 offering:'tribute',wheel:'gears',lift:'hoist',grain:'goods',storage:'store',mill:'workshop',
 destruction:'incident',delivery:'cargo',apprentice:'staff',license:'documents',office:'staff',
 furnace:'workshop',money:'trade',house:'housing'
};
function prepare(s,auto){
 if(s.exploration!==undefined)check(plain(s.exploration),'exploration','Expected object');
 const plan=s.exploration??={};
 // An explicitly supplied collection cannot silently become writable on a later pass.
 const generated={};
 for(const k of ['actions','links']){
   const fp=digest(s[k]||[]);
   if(auto[k]||plan.generated?.[k]===fp)generated[k]=fp;
 }
 plan.generated=generated;
}
function permission(s,k){return !!s.exploration?.generated?.[k]&&digest(s[k]||[])===s.exploration.generated[k]}
function validate(s,L,{sites,accounts,order}){
 if(s.exploration===undefined)return;
 const x=s.exploration;
 fields(x,'abilities facts generated','exploration');
 if(x.generated)fields(x.generated,'links actions','generated');
 check(Array.isArray(x.facts??[])&&Array.isArray(x.abilities??[]),'exploration','Ожидаются массивы / Use arrays');
 const traits=L.topology.traits,original=starting(s.player),given=new Set(original);
 for(const row of x.abilities||[]){
   fields(row,'id start at after required','abilities');
   check(skills.includes(row.id)&&!given.has(row.id),'ability','Повтор или неизвестное умение / Unknown or duplicate skill '+String(row.id));
   given.add(row.id);
   check(!row.at||own(sites,row.at),row.id,'Нет места получения / Unknown skill site');
   for(const k of ['start','required'])check(!own(row,k)||typeof row[k]==='boolean',row.id,'Expected boolean');
   check(!row.start||(!row.at&&!row.after?.length),row.id,'Стартовое умение не может требовать посещения / Conflicting grant');
   check(!own(row,'after')||Array.isArray(row.after),row.id,'Use an array for after');
 }
 for(const row of x.abilities||[]){
   for(const k of row.after||[])check(given.has(k),row.id,'Недоступное умение / Missing prerequisite '+k);
   const lower=({jump3:'jump2',dash2:'dash'})[row.id];
   if(lower)check(given.has(lower)&&(!row.start||original.includes(lower)||x.abilities.some(a=>a.id===lower&&a.start)),row.id,'Нужна предыдущая способность / Missing '+lower);
 }
 const facts=new Map();
 for(const f of x.facts||[]){
   fields(f,'site from traits absent reason account','exploration.facts');
   check(own(sites,f.site)&&isText(f.reason)&&(!f.from||own(order,f.from)),f.site,'Уточните причину, место и период / Missing provenance');
   if(f.account)check(own(accounts,f.account)&&['fact','decision'].includes(accounts[f.account].kind)
     &&(!accounts[f.account].from||!f.from||order[accounts[f.account].from]<=order[f.from]),f.account,'Нужен подтверждённый факт / Expected a confirmed account');
   check(Array.isArray(f.traits??[])&&Array.isArray(f.absent??[])&&(f.traits?.length||f.absent?.length),f.site,'Нет признаков / Empty evidence');
   for(const name of ['traits','absent'])for(const k of f[name]||[]){
     check(own(traits,k)&&!k.startsWith('skill.'),f.site,'Неизвестный признак / Unknown trait '+k);
     const key=[f.site,f.from||accounts[f.account]?.from||s.phases.at(-1).id,k].join('/');
     check(!facts.has(key)||facts.get(key)===name,f.site,'Противоречие / Conflicting facts '+k);
     facts.set(key,name);
   }
 }
 if((x.abilities||[]).some(a=>!a.start))check(permission(s,'actions'),'abilities','Ручной список действий не допускает добавления обучения / Fixed action list');
}
function facts(s,sc,z,available,L){
 const f=Object.create(null),neg=Object.create(null);
 const put=(src,list,weight=1,reason=null,from=null)=>{
   for(const k of (list||'').split(' '))if(own(L.topology.traits,k)&&(!f[k]||f[k].weight<=weight))
     f[k]={src,weight,...reason?{reason}:{},...from?{from}:{}};
 };
 const phaseIndex=k=>s.phases.findIndex(p=>p.id===k),end=phaseIndex(sc.phase.id);
 const h=z.history.filter(r=>phaseIndex(r.from)<=end),current=h.at(-1);
 const bid='building:'+z.id,b=sc.entities[bid],neighbors=sc.links.filter(l=>[l.a,l.b].includes(z.id));
 put('terrain/'+z.terrain,z.terrain,2);
 for(const [k,v] of Object.entries(inferred))if(v.split(' ').includes(z.terrain))put('terrain/'+z.terrain,k,2);
 if(z.cave)put('cave','cave hollow chamber tunnel');
 if(z.climate==='snow')put('climate','ice');
 if(z.id===s.player.start)put('player.start','home');
 if(neighbors.length)put('links','roads streets');
 if(neighbors.length>1)put('links','junction divided crossing');
 for(const n of neighbors){
   if(n.kind==='bridge')put(n.id,'bridge crossing deck ravine');
   if(n.kind==='channel')put(n.id,'water crossing canal');
   if(Math.abs(z.height-s.sites.find(y=>y.id===(z.id===n.a?n.b:n.a)).height)>=1)put(n.id,'heights');
 }
 // area.floors is the total floor area in H². Floor count and balconies
 // must come from actual built levels and galleries, even on a large parcel.
 const built=Object.values(sc.entities).filter(e=>e.site===z.id);
 const levels=built.filter(e=>e.kind==='level'&&Number.isFinite(e.level));
 const strata=new Set(levels.map(e=>e.level));
 if(b?.area?.footprint)put(bid,'facade');
 if(built.some(e=>e.kind==='room'))put(bid,'chamber');
 if(strata.size>1)put(bid,'heights');
 const balcony=built.find(e=>e.kind==='gallery'||e.kind==='balcony');
 if(balcony)put(balcony.id,'balcony',1,balcony.name,balcony.origin);
 const below=levels.find(e=>e.level<0);
 if(below)put(below.id,'cellar',1,below.name,below.origin);
 if(b?.plan?.service==='side'&&built.some(e=>e.kind==='door'&&e.role==='service'))put(bid,'service rear');
 if(h.length>1){
   if(new Set(h.map(a=>a.purpose)).size>1)put('history','mixed');
   if(h.some(a=>['reuse','over','restore','reopen'].includes(a.change)))put('history','reused');
 }
 const since=Math.max(0,h.findLastIndex(a=>['replace','clear'].includes(a.change)));
 for(const r of h.slice(since)){
   const where=z.id+'/'+r.from;
   if(['unknown','legend'].includes(r.confidence))continue;
   if(r===current){
     put(where,service[r.purpose],2);
     const family=b?.type&&L.members[b.type]&&L.family(b.type);
     if(family){
       put(bid,({tower:'heights tower',gallery:'hall',vault:'vault',workshop:'workshop',
           cluster:'quarters',terrace:'terraces',cross:'hall',ring:'enclosure'})[family.pattern]);
       put(bid,service[L.cards[b.type]?.group]);
     }
   }
   else put(where,(service[r.purpose]||'').split(' ').filter(v=>!['staff','authority','guard','guild'].includes(v)).join(' '));
   if(r.change==='over'||r.change==='reopen')put(where,'buried cellar');
   if(r.status==='ruin')put(where,'ruin ruinsign');
   if(r===current) {
     if(r.status==='flooded')put(where,'flooded water incident pool sediment',3);
     if(r.status==='unfinished')put(where,'unfinished scaffold');
     if(r.rights==='school')put(where,'school staff');
     if(r.belief==='procession')put(where,'procession pilgrims public assembly');
     if(r.access==='key')put(where,'locks keys');
     if(r.access==='permit'||r.rights==='monopoly')put(where,'authority documents guard');
     if(r.access==='public'||r.public===true||['trade','council','worship'].includes(r.purpose))put(where,'public');
     if(r.symbol)put(where,'statues');
     for(const tag of r.needs||[])put(where,({locked:'locks barrier',inside:'chamber',relic:'relics',view:'vista',roofEntry:'roofs heights',service:'maintenance staff rear',secret:'ruinsign',procession:'procession pilgrims'})[tag]||tag);
     for(const job of r.activities||[])put(where,job.replace(/^.*\./,''));
   }
 }
 if(s.machine?.site===z.id&&sc.hydraulics)put(s.machine.id,'waterworks water maintenance sluice');
 for(const a of Object.values(sc.actions)){
   if(sc.entities[a.owner].site!==z.id)continue;
   put(a.id,({drain:'waterworks sluice flooded water depth',latch:'staff rear',relic:'relics',key:'keys locks',permit:'documents authority',chest:'goods'})[a.kind]);
 }
 for(const k of available)put('player','skill.'+k,3);
 const claims=(s.meaning?.facts||[]).filter(a=>a.site===z.id||!a.site&&a.region===z.region)
   .filter(a=>phaseIndex(a.from)<=end&&(!a.until||phaseIndex(a.until)>end)&&
      phaseIndex(a.from)>=phaseIndex(h[since].from)&&['stated','denied'].includes(a.stance))
   .sort((a,b)=>phaseIndex(a.from)-phaseIndex(b.from));
 for(const a of claims){
   for(const tag of a.tags||[]){
     if(a.stance==='denied'){
       if(own(L.topology.traits,tag)){delete f[tag];neg[tag]=a.quote}
       continue;
     }
     const keys=[tag,...(equivalents[tag]||'').split(' ')]
       .filter(t=>own(L.topology.traits,t)&&!t.startsWith('skill.')&&
         !['portal','phasegate','echo'].includes(t)&&(!own(neg,t)||t===tag));
     if(keys.includes(tag))delete neg[tag];
     put('fact/'+a.id,keys.join(' '),s.meaning.readBy==='offline'?1:5,a.quote,a.from);
   }
 }
 const time=a=>phaseIndex(a.from||s.accounts?.find(r=>r.id===a.account)?.from||sc.phase.id);
 const explicit=(s.exploration?.facts||[]).filter(a=>a.site===z.id&&time(a)<=end&&
    (!since||time(a)>=phaseIndex(h[since].from))).sort((a,b)=>time(a)-time(b));
 for(const row of explicit){
   for(const k of row.traits||[]){delete neg[k];f[k]={src:row.account||z.id,weight:8,reason:row.reason,from:s.phases[time(row)].id}}
   for(const k of row.absent||[]){delete f[k];neg[k]=row.reason}
 }
 return {traits:f,absent:neg,measured:{levels:[...strata].sort((a,b)=>a-b),gallery:balcony?.id||null,
   bounds:b?.area?.bounds,connections:neighbors.map(l=>({id:l.id,kind:l.kind,width:l.width,length:l.length})),
   plot:sc.sites?.find(a=>a.id===z.id)?.bounds}};
}
function learner(s){
 const initial=starting(s.player),rows=s.exploration?.abilities||[],start=s.player.start;
 for(const a of rows.filter(a=>a.start))initial.push(a.id);
 const available=new Set(initial),queue=rows.filter(a=>!a.start),result=[];
 const locations=[start,...(s.journey?.order||[]),...s.sites.map(z=>z.id)];
 const sites=[...new Set(locations)].filter(id=>{
   const z=s.sites.find(a=>a.id===id), h=z?.history.at(-1);
   return h&&!z.attachment&&h.rights!=='closed'&&h.status!=='closed'&&h.significance!=='landmark';
 });
 while(queue.length){
   const choice=queue.filter(a=>[...a.after||[],...({jump3:['jump2'],dash2:['dash']})[a.id]||[]].every(id=>available.has(id)))
     .sort((a,b)=>Number(!!b.required)-Number(!!a.required)||skills.indexOf(a.id)-skills.indexOf(b.id))[0];
   check(choice,'abilities','Цикл получения умений / Cyclic skill progression');
   queue.splice(queue.indexOf(choice),1);
   const at=choice.at||sites[Math.min(result.length,sites.length-1)];
   check(at&&sites.includes(at),choice.id,'Закрытое место обучения / Inaccessible training site '+(at||''));
   const after=[...new Set([...(choice.after||[]),...({jump3:['jump2'],dash2:['dash']})[choice.id]||[]])];
   // The proposal is a concrete sequence. Each prefix is a separate stage
   // of the movement proof and can be replayed in the inspector.
   if(result.length&&!after.includes(result.at(-1).id))after.push(result.at(-1).id);
   result.push({id:choice.id,at,after,required:!!choice.required,pinned:!!choice.at,order:result.length+1});
   available.add(choice.id);
 }
 const must=result.findLastIndex(k=>k.required);
 for(const row of result)row.prerequisite=row.order<=must&&!row.required;
 return {initial,order:result,available:[...available]};
}
function evaluate(card,ctx){
 const missing=[],because=[],reasons=[];
 for(const c of card.conditions){
   const options=c.any.filter(test=>test.every(t=>own(ctx.traits,t)));
   if(!options.length){missing.push(c.key);continue}
   const value=tags=>tags.reduce((v,k)=>v+ctx.traits[k].weight,0);
   const uses=options.sort((a,b)=>value(b)-value(a))[0];
   because.push({key:c.key,uses});
   for(const t of uses)if(!reasons.includes(t))reasons.push(t);
 }
 const score=reasons.reduce((v,k)=>v+ctx.traits[k].weight,0);
 return {missing,because,reasons,score};
}
function choose(s,sc,z,progression,L,used=new Set(),excluded=new Set()){
 const ctx=facts(s,sc,z,progression.available,L);
 const member=sc.entities['building:'+z.id], h=z.history.at(-1);
 const blocked=h.rights==='closed'||h.status==='closed'||h.significance==='landmark';
 const manual=!permission(s,'actions'), picks={},decisions=[],shortlist=[];
 for(const card of L.topology.patterns){
   const match=evaluate(card,ctx);
   let refuse=blocked?'closed':manual?'authored':excluded.has(card.id)?'fit':
      card.slot==='secret'&&s.journey?.discover===false?'forbidden':
      card.slot==='exit'&&s.journey?.shortcut===false?'forbidden':
      match.missing.length?'facts':null;
   if(refuse){decisions.push({id:card.id,status:refuse,...(refuse==='facts'?{missing:match.missing}:{})});continue}
   const strength=match.score+(used.has(card.id)?-3:0)+sample(s.seed,'path',z.id,card.id);
   shortlist.push({card,match,strength});
 }
 for(const slot of slots){
   const candidates=shortlist.filter(o=>o.card.slot===slot);
   const chosen=Object.values(picks);
   for(const c of candidates){
     c.rank=c.strength+chosen.filter(other=>other.combine.includes(c.card.id)||c.card.combine.includes(other.id)).length*1.5;
   }
   candidates.sort((a,b)=>b.rank-a.rank);
   for(const [index,{card:c,match:m,rank}] of candidates.entries()){
     if(index)decisions.push({id:c.id,status:'alternative',instead:candidates[0].card.id,rank:round(rank),basis:m.because});
     else{
       picks[slot]=c;
       const preferred=({junction:['region','district','yard'],exit:['district','yard'],terrain:['yard','building'],
         threshold:['building','room'],secret:['room','building'],cue:['yard','district']})[slot];
       const scope=preferred.find(k=>c.scale.includes(k)&&(k!=='region'||s.sites.length>1))||c.scale[0];
       decisions.push({id:c.id,status:'selected',slot,scope,rank:round(rank),basis:m.because,
         sources:m.reasons.map(k=>({trait:k,source:ctx.traits[k].src,from:ctx.traits[k].from||h.from,
           reason:ctx.traits[k].reason||h.reason||z.purpose}))});
     }
   }
 }
 return {site:z.id,origin:h.from,building:member?.type,context:ctx,picks,decisions,
   exception:blocked?'closed':manual?'authored':null};
}
module.exports={prepare,permission,validate,learner,choose,facts,evaluate,slots,skills,starting};
