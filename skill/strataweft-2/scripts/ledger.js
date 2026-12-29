'use strict';
// Every receipt is tied to the place, the period and a physical recipient.
// The two default exclusions are represented as complements in the locked
// catalogue. All other outcomes have individual records.
const {check,own}=require('./core');
const {route}=require('./proof');
const E=require('./evidence');
const distinct=xs=>[...new Set(xs)];
function catalog(s,L){
 if(!s.meaning)return {};
 const records=Object.create(null);
 for(const id of Object.keys(L.cards).sort()){
   const c=L.cards[id],arch=!!L.members[id];
   records[id]={title:s.language==='en'?c.name_en:c.name_ru,chapter:c.chapter,
     ...(arch?{signs:L.architecture[id],group:c.group}:{when:L.criteria[id],role:E.allowedRoles[c.chapter],operation:L.hands[id].operation})};
 }
 return {meaning:s.meaning,lexicon:{records,concepts:Object.fromEntries(Object.keys(L.concepts)
   .map(k=>[k,s.language==='en'?E.english(k):L.concepts[k]])),inheritance:L.inheritance}};
}
function evidenceOf(r,row,words){
 const basis=r.ctx.reading?.support||[];
 return basis.filter(x=>x.tags.some(k=>words.includes(k))).map(x=>x.id);
}
function local(sc,r,L,byId){
 const k=r.site.id,reading=r.ctx.reading,b=sc.entities['building:'+k],z=sc.entities['zone:'+k];
 const changes=Object.create(null),visible=new Set(sc.parts.filter(p=>p.layer!=='collision'&&p.hide===undefined).map(p=>p.owner));
 const focus=Object.fromEntries(b.applications.flatMap(row=>row.refs.map(id=>[id,row])));
 const existing=new Set(reading.signs);
 const status=(ref,mode,fields={})=>{
   if(!own(L.cards,ref))return;
   changes[ref]={mode,...fields};
 };
 for(const row of r.selection.shortlist)status(row.id,'alternative',{score:row.score,reason:row.score===r.selection.selected.score?'tie':'rank'});
 for(const row of r.selection.rejected)status(row.id,'excluded',{reason:'constraint',detail:row.blocked});
 const original=reading.substitution?.requested||r.ctx.prefer;
 if(original&&original!==r.type&&L.members[original])
   status(original,'replaced',{reason:'substitution',by:r.type,detail:reading.substitution?.why||changes[original]?.detail||[]});
 for(const [ref,why]of reading.near)status(ref,'excluded',{reason:why});
 const traits=(L.architecture[r.type]||[]).filter(k=>existing.has(k));
 // A requested activity earns credit here only if the chosen building
 // actually provides it. Further claims need an item or a service below.
 const fit=reading.support.filter(f=>reading.reasons.includes(f.id)&&
   require('./understanding').jobs(f,L).some(job=>r.brief.jobs.includes(job))).map(f=>f.id);
 const origins=distinct([...evidenceOf(r,b,traits),...fit]);
 const arch=focus[r.type];
 const mark=arch?.entity;
 const built=mark&&visible.has(mark)&&b.area&&b.area.width>0;
 const by=r.ctx.reading.fixed?'author':r.ctx.retained===r.type?'retained':'selection';
 status(r.type,built?(arch.status==='adapted'?'adapted':'applied'):'unrealized',
   {reason:by,score:r.selection.selected.score,traits,causes:origins,entity:b.id,mark,
    detail:arch?.reason,actual:arch?.actual,requested:arch?.requested});
 if(r.ctx.reading.fixed&&L.cards[r.type])b.selectionBasis='author';
 b.causes=origins;
 if(mark&&sc.entities[mark])arch.causes=sc.entities[mark].causes=distinct([...origins,...(sc.entities[mark].causes||[])]);
 const active=Object.create(null);
 for(const q of r.ctx.practices){
   if(q.omit){
    if(!active[q.ref])status(q.ref,'excluded',{reason:q.decision==='reject'?'authorRefusal':'prerequisite',
      detail:q.omit,causes:q.causes||[],at:q.where});
    continue;
   }
   active[q.ref]=q;
 }
 for(const q of Object.values(active)){
   const row=focus[q.ref],id=row?.entity;
   const achieved=id&&visible.has(id)&&sc.entities[id]?.evidenceRefs.includes(q.ref);
   const joined=row?.refs.length>1&&row.refs[0]!==q.ref;
   const mode=!achieved?'unrealized':joined?'merged':row.status==='adapted'?'adapted':'applied';
   const change=r.log.find(t=>t.rule==='practice.'+q.ref&&!t.omitted);
   const outputs=z.effects.filter(e=>e.source===change?.rule&&e.entity&&!e.key.startsWith('mark.')).map(e=>({property:e.key,entity:e.entity,mode:e.mode}));
   status(q.ref,mode,{reason:q.auto?'facts':'explicit',at:q.where,causes:q.causes||[],condition:q.clause,grounds:q.grounds,operation:q.operation,
      entity:id,by:row?.refs[0],with:row?.refs.filter(k=>k!==q.ref),requested:row?.requested,actual:row?.actual,
      affected:outputs,overruled:change?.overridden,detail:row?.reason,adaptation:row?.status});
 }
 const need=Object.create(null);
 for(const ref of Object.keys(L.cards)){
   const x=changes[ref]?.mode||(L.members[ref]?'outside':'missing');need[x]=(need[x]||0)+1;
 }
 const facts=reading.facts.map(id=>byId[id]).filter(Boolean);
 const expressed=distinct(Object.values(changes).filter(x=>x.entity).flatMap(x=>x.causes||[]));
 const links=(z.services||[]).map(a=>({purpose:a.purpose,method:a.kind,entity:a.entity,object:sc.entities[a.entity].furnishing,
    facts:a.facts,node:a.node,shore:a.shore,parents:a.parents}));
 const outcomes=facts.map(f=>{
   const refs=Object.keys(changes).filter(id=>changes[id].causes?.includes(f.id));
   const entities=Object.values(sc.entities).filter(e=>e.site===k&&e.causes?.includes(f.id)).map(e=>e.id);
   if(f.role==='access'&&(E.positive(f)&&f.access===z.authority.access||
      f.stance==='denied'&&reading.forbiddenAccess?.includes(f.access)&&f.access!==z.authority.access)){
      const entry=Object.values(sc.actions).filter(a=>sc.entities[a.owner]?.site===k&&a.kind===z.authority.access).map(a=>a.owner);
      if(sc.entities['portal:'+k])entry.push('portal:'+k);
      for(const id of entry){
        const obj=sc.entities[id];obj.causes=distinct([...(obj.causes||[]),f.id]);
      }
      entities.push(...entry);
   }
   if(f.role==='rule'&&r.ctx.patron===f.actor&&E.material(f)&&E.positive(f))entities.push(z.id);
   if(f.role==='place'&&E.material(f)&&E.positive(f)&&f.tags.some(t=>[r.site.terrain,...(['bank','marsh','island'].includes(r.site.terrain)?['river','water','shore']:[])].includes(t)))
     entities.push(sc.entities['shore:'+k]?.id||z.id);
   return {fact:f.id,refs,entities:distinct(entities),status:f.stance==='denied'?'prohibition':
     ['unknown','question'].includes(f.stance)?f.stance:expressed.includes(f.id)||entities.length?'represented':'context'};
 });
 return {site:k,phase:sc.phase.id,counts:need,receipts:changes,facts:outcomes,services:links,
   primary:r.ctx.purpose,chosen:r.type,candidates:Object.keys(L.cards).length};
}
function record(B,states,L,s){
 if(!s.meaning)return;
 const sc=B.s,byId=Object.fromEntries(s.meaning.facts.map(q=>[q.id,q]));
 for(const r of Object.values(states)){
  if(!r.ctx.reading)continue;
  const z=sc.entities['zone:'+r.site.id];
  z.evidence=local(sc,r,L,byId);
 }
}
function accessible(sc,k,node,flags){
 if(!node||!own(sc.nodes,node))return false;
 return !!route(sc,k+'.square',node,flags);
}
function validate(sc,world){
 if(!world.meaning)return;
 const flags=new Set(Object.keys(sc.actions)),catalog=world.lexicon.records;
 const physical=new Set(sc.parts.filter(p=>p.layer!=='collision').map(p=>p.owner));
 for(const z of sc.sites){
   const site=sc.entities[z.owner],k=z.id,a=site.evidence,b=sc.entities['building:'+k];
   check(a&&a.chosen===b.type&&a.primary===site.history.at(-1).purpose,k,'Назначение потеряно / Lost purpose');
   check(Object.values(a.counts).reduce((x,y)=>x+y,0)===Object.keys(catalog).length,k,'Не все записи учтены / Incomplete evaluation');
   for(const [id,row]of Object.entries(a.receipts)){
     check(own(catalog,id)&&row.mode!=='unrealized',k,'Не удалось разместить / Unplaced · '+id);
     if(!row.entity)continue;
     const eid=row.mark||row.entity;
     check(sc.entities[eid]?.site===k&&physical.has(eid)&&sc.entities[eid].evidenceRefs.includes(id),k,'Нет результата у наблюдения / Missing recipient '+id);
   }
   for(const row of b.applications){
     check(row.entity&&physical.has(row.entity),k,'Нет места для предмета / No room for '+row.ref);
     if(row.node&&!['closed','ruin'].includes(site.history.at(-1).status))
       check(accessible(sc,k,row.node,flags),k,'Нет входа к предмету / No approach · '+row.ref);
   }
   for(const row of a.services){
     check(physical.has(row.object)&&accessible(sc,k,row.node,flags),k,'Нет доступного места для службы / Inaccessible service '+row.purpose);
     if(row.shore)check(accessible(sc,k,row.shore,flags)&&sc.entities['shore:'+k]&&sc.parts.some(p=>{
       if(p.physics!=='water'||p.owner!=='shore:'+k)return false;
       const [x,y,h]=sc.nodes[row.shore].at,free=h-p.p[2]-p.size[2];
       return Math.abs(x-p.p[0])<=p.size[0]/2+.001&&Math.abs(y-p.p[1])<=p.size[1]/2+.001&&free>.18&&free<.46;
     }),k,
        'Настил должен вести к действующей береговой линии / No wet landing');
     for(const source of row.parents)if(source!==k){
       check(route(sc,source+'.square',row.node,flags),k,'Нет пути к отдельной службе / Cannot reach linked service');
     }
   }
   const entry=site.authority.access;
   check(!site.history.at(-1).reading?.forbiddenAccess?.includes(entry),k,'Запрещённый способ входа / Forbidden access');
   if(['key','permit'].includes(entry)){
     const credential=Object.values(sc.actions).find(x=>x.kind===entry&&sc.entities[x.owner]?.site===k);
     check(credential,k,'Нет способа подтвердить допуск / No credentials');
     const closed=new Set(flags);closed.delete(credential.id);
     const gated=sc.edges.filter(e=>e.needs?.includes(credential.id));
     check(accessible(sc,k,credential.node,closed)&&gated.length,k,'Допуск не управляет проходом / Ineffective access control');
     check(gated.some(e=>[e.a,e.b].some(n=>!accessible(sc,k,n,closed)&&accessible(sc,k,n,flags))),k,
       'Есть обход контроля доступа / Entry restriction bypassed');
   }
 }
}
function report(w){
 const records=w.snapshots.flatMap(sc=>sc.sites.map(z=>sc.entities[z.owner].evidence).filter(Boolean));
 const receipts=records.flatMap(r=>Object.entries(r.receipts).map(([ref,q])=>({...q,ref})));
 const placed=receipts.filter(q=>q.entity),direct=distinct(placed.map(q=>q.ref));
 const auto=distinct(placed.filter(q=>['facts','selection'].includes(q.reason)).map(q=>q.ref));
 const markers=distinct(placed.map(q=>q.mark||q.entity));
 return {assessments:records.length,decisions:receipts.length,direct:direct.length,automatic:auto.sort(),uniqueRecipients:markers.length,
   merged:placed.filter(q=>q.mode==='merged').length,adapted:placed.filter(q=>q.mode==='adapted'||q.adaptation==='adapted').length,
   services:records.flatMap(r=>r.services).length,unrealized:receipts.filter(q=>q.mode==='unrealized').map(q=>q.ref)};
}
module.exports={catalog,record,validate,report};
