'use strict';
const {check,clone,round,own,Conflict,digest}=require('./core');
const {checkStory,stateAt}=require('./contract');
const {programme}=require('./land');
const {modes}=require('./approach');
const {outdoor}=require('./knowledge');
const {suggest}=require('./selection');
function scopeError(e){return e instanceof Conflict&&!/Несовместимые требования|Unknown.*property|ручная правка|некому передать|Некому передать/i.test(e.message)}
function requirement(r,details){
 const {ctx:h,site:z,significance,planned}=r,needed=h.needs||[];
 const inside=needed.some(k=>['inside','archive','locked','relic','secret','service'].includes(k));
 const active=h.status!=='closed'&&h.status!=='ruin';
 if(inside)check(significance!=='landmark'&&active,z.id,'Требуется помещение в закрытом месте',['Открыть отдельный корпус','Уточнить нужную эпоху']);
 if(needed.includes('outdoor'))check(details.free,z.id,'Для открытого места нужен участок без общей кровли');
 if(needed.includes('locked')||['key','permit'].includes(h.access)){
  check((r.values.admission==='token'||planned.some(a=>['key','permit'].includes(a.kind)))&&(!!h.access&&h.access!=='public'||r.values.admission==='token'),
    z.id,'Запрос допуска противоречит отсутствию ключа',['Разрешить находку перед входом или снять запор']);
 }
 if(needed.includes('secret'))check(planned.some(a=>a.kind==='secret'),z.id,'Затребованный секрет запрещён списком действий');
 if(z.boundary)check(z.boundary[0]>=details.w&&z.boundary[1]>=details.d,z.id,
   'Корпус требует '+details.w+' × '+details.d+' H, доступно '+z.boundary.join(' × ')+' H');
 return {details,r};
}
function test(s,db,z,i,L){
 const r=stateAt(s,db,z,i,L);
 return requirement(r,programme(r));
}
function reason(e){return e instanceof Conflict?e.reason:e.message}
function fallback(s,db,z,h,L,err,probe=null){
 const date=db.order[h.from],initial=clone(h),era=db.phases[h.from],context={...h,
   horizon:h.horizon||era.horizon,previous:z.history.indexOf(h)>0,seed:s.seed,public:h.public??true};
 const ranked=suggest(z,context,L);
 const requested=h.type||h.prefer||ranked.find(row=>!row.blocked.length)?.id;
 const base=L.briefs[requested];
 const options=[],ruled=[];
 const pinned=!!h.type;
 const restore=()=>{for(const k of Object.keys(h))delete h[k];Object.assign(h,clone(initial))};
 for(const candidate of ranked){
   if(pinned&&candidate.id!==h.type)continue;
   if(candidate.blocked.length){
     ruled.push({type:candidate.id,why:candidate.blocked.join(' ')});continue;
   }
   const other=L.briefs[candidate.id];
   let cost={function:base?base.jobs.filter(key=>!other?.jobs.includes(key)).length*9:0,
     technology:!L.cards[candidate.id]||L.horizons[context.horizon].properties.periods.includes(L.cards[candidate.id]?.period)?0:4,
     institution:base&&base.policy!==other?.policy?3:0,terrain:other?.land.includes(z.terrain)?0:2,
     intervention:requested===candidate.id?0:16,scale:0};
   restore();
   if(!pinned)h.prefer=candidate.id;
   let found=null;
   try{
     let r=stateAt(s,db,z,date,L);
     if(r.type!==candidate.id){ruled.push({type:candidate.id,why:'Условия места исключают вариант'});continue}
     if(z.boundary&&!own(initial.properties,'scale')){
       const inv=r.values.investment||1;
       const max=Math.min(...r.family.span.map((n,j)=>(Math.floor(z.boundary[j])+.499)/n/inv));
       if(max<r.values.scale){
         const value=Math.max(.72,Math.floor(max*1000)/1000);
         cost.scale=round((r.values.scale-value)*10);
         h.properties={...h.properties,scale:value};
       }
     }
     const checked=test(s,db,z,date,L);
     if(probe)probe();
     found=checked;
   }catch(e){if(!scopeError(e))throw e;ruled.push({type:candidate.id,why:reason(e)})}
   if(found){
     const x=found.details;
     options.push({type:candidate.id,cost,distance:round(Object.values(cost).reduce((a,b)=>a+b,0)),fit:candidate.score,
      size:[x.w,x.d],lot:candidate.lot,history:clone(h)});
   }
 }
 restore();
 options.sort((x,y)=>x.distance-y.distance||y.fit-x.fit||x.lot-y.lot);
 const best=options[0],why=reason(err);
 if(!best)return {site:z.id,from:h.from,requested,status:'conflict',why,ruled,
   corrections:err.options?.length?err.options:['Увеличить свободную площадку','Уточнить назначение или разрешить другой тип']};
 Object.assign(h,best.history);
 if(h.reading&&requested!==best.type)h.reading.substitution={requested,actual:best.type,why};
 return {site:z.id,from:h.from,requested,actual:best.type,status:'substituted',why,
   cost:best.cost,size:best.size,alternatives:options.map(({history,lot,...v})=>v),ruled};
}
// Mutate only an effective copy. Plans and builds retain the separate, unresolved
// author input so that subsequent reviews can try the preferred option again.
function solve(s,L){
 const db=checkStory(s,L),resolutions=[],conflicts=[];
 for(const z of s.sites)for(const h of z.history){
   const i=db.order[h.from];
   let row;
   try{row=test(s,db,z,i,L)}
   catch(err){
     if(!scopeError(err))throw err;
     const chosen=fallback(s,db,z,h,L,err);
     if(chosen.status==='conflict'){conflicts.push(chosen);break}
     resolutions.push(chosen);
     row=test(s,db,z,i,L);
   }
   if(!h.type&&h.prefer&&h.prefer!==row.r.type&&!row.r.selection.selected.reduction){
     const q=row.r.selection.rejected.find(x=>x.id===h.prefer);
     if(q){
       const best=fallback(s,db,z,h,L,{message:q.blocked.join(' ')});
       if(best.status==='conflict'){conflicts.push(best);break}
       resolutions.push(best);
       row=test(s,db,z,i,L);
     }
   }
   const {resolution}=row.details;
   if(resolution)resolutions.push({site:z.id,from:h.from,...resolution});
   const match=row.r.selection.selected;
   if(match.reduction)resolutions.push({site:z.id,from:h.from,constraint:'function',requested:h.prefer||h.purpose,actual:row.r.type,
     why:match.reduction[s.language],loss:match.reduction,cost:match.cost,status:'substituted',alternatives:row.r.selection.shortlist,ruled:row.r.selection.rejected});
   else if(h.prefer&&h.prefer!==row.r.type){
     const q=row.r.selection.rejected.find(x=>x.id===h.prefer);
     resolutions.push({site:z.id,from:h.from,requested:h.prefer,actual:row.r.type,why:q?.blocked.join(' ')||'Более близкое соответствие функции',
       status:'substituted',alternatives:row.r.selection.shortlist.slice(0,5),ruled:row.r.selection.rejected});
   }
 }
 return {resolutions,conflicts};
}
// An unresolved choice is local. Inspect known places with their actual history,
// but never approve this diagnostic subset as a complete world.
function inspection(s,conflicts,L){
 const hidden=new Set(conflicts.map(x=>x.site)),cut=clone(s);
 cut.sites=cut.sites.filter(z=>!hidden.has(z.id));
 if(!cut.sites.length)return null;
  if(cut.meaning){
    cut.meaning.facts=cut.meaning.facts.filter(f=>!hidden.has(f.site)&&(!f.region||cut.sites.some(t=>t.region===f.region)));
    for(const z of cut.sites)for(const h of z.history){
      if(h.reading)h.reading.facts=h.reading.facts.filter(k=>cut.meaning.facts.some(f=>f.id===k));
      if(h.services)h.services=h.services.filter(t=>!t.parents.every(id=>hidden.has(id)));
    }
  }
 delete cut.journey;delete cut.mission;delete cut.exploration;
 if(hidden.has(cut.player.start))cut.player.start=cut.sites[0].id;
 if(cut.machine&&[cut.machine.site,cut.machine.out].some(id=>hidden.has(id)))delete cut.machine;
 cut.links=(cut.links||[]).filter(l=>!hidden.has(l.a)&&!hidden.has(l.b)&&!hidden.has(l.id));
 cut.items=(cut.items||[]).filter(a=>!a.history.some(h=>hidden.has(h.site)));
 cut.actions=(cut.actions||[]).filter(a=>!hidden.has(a.site)&&!hidden.has(a.receiver)&&(!a.item||cut.items.some(x=>x.id===a.item)));
 for(;;){
   const remaining=cut.actions.filter(a=>!a.requires?.some(k=>!cut.actions.some(r=>r.id===k)));
   if(remaining.length===cut.actions.length)break;
   cut.actions=remaining;
 }
 if(cut.knowledge)cut.knowledge=cut.knowledge.filter(a=>!hidden.has(a.site));
 if(cut.charters)cut.charters=cut.charters.map(c=>({...c,sites:c.sites.filter(k=>!hidden.has(k))})).filter(c=>c.sites.length);
 let w;
 try{w=require('./compile').compile(cut,L,null,{previewOnly:true})}
 catch(err){
   if(!(err instanceof Conflict))throw err;
   const where=affected(cut,err);
   if(!where||hidden.has(where))throw err;
   conflicts.push(diagnose(where,err));
   return inspection(s,conflicts,L);
 }
 w.title=(s.language==='en'?'Partial inspection · ':'Осмотр доступной части · ')+s.title;
 w.preview=true;w.conflicts=conflicts;w.decisions=[];w.assumptions=[];
 for(const f of w.snapshots)for(const c of conflicts)f.issues.push({entity:'world',field:c.site,reason:c.why});
 return w;
}
function rejected(proposal,L){
 const err=proposal.conflicts[0];
 check(!err,err?.site||'plan','Остался конфликт / Resolve conflict · '+err?.why,err?.corrections);
}
function affected(s,e){
 const key=String(e.at);
 const origin=s.actions?.find(a=>a.id===key)?.site||s.items?.find(a=>a.id===key)?.history.at(-1).site;
 if(origin)return origin;
 const match=/"edge":"([^"]+)"/.exec(e.reason);
 const path=(match?.[1]||key).replace(/^(?:base:)?(?:link:|approach:)/,'').replace(/~$/,'');
 const site=s.sites.find(z=>path===z.id||path.startsWith(z.id+'.')||path.endsWith(':'+z.id));
 const link=s.links?.find(l=>l.id===path||path.startsWith(l.id+'.'));
 return site?.id||link?.id;
}
function diagnose(site,e){
 return {site,status:'conflict',why:e.reason,at:e.at,corrections:e.options.length?e.options:
    ['Проверить доступ к месту и положение ключа','Снять одну несовместимую привязку']};
}
function physical(s,L,resolutions,conflicts,inspect){
 try{return inspect()}catch(err){
   if(!scopeError(err))throw err;
   const source=affected(s,err);
   if(!source&&!s.journey&&err.at!=='actions'&&err.at!=='mission')throw err;
   const site=source||'journey',z=s.sites.find(q=>q.id===site);
   if(z&&!/Недостаточно места между закреплёнными|missing route|цель|действия запрещены/i.test(err.reason)){
     const h=z.history.at(-1);
     if(!h.type){
       const replacement=fallback(s,checkStory(s,L),z,h,L,err,inspect);
       if(replacement.status==='substituted'){
         // Do not count a failed attempt as an implemented solution.
         for(let i=resolutions.length-1;i>=0;i--)if(resolutions[i].site===site&&resolutions[i].from===h.from)resolutions.splice(i,1);
         resolutions.push({...replacement,physicalRetry:true});
         const details=test(s,checkStory(s,L),z,s.phases.findIndex(p=>p.id===h.from),L).details;
         if(details.resolution)resolutions.push({site,from:h.from,...details.resolution});
         return inspect();
       }
       conflicts.push({...replacement,at:err.at});return {};
     }
   }
   conflicts.push(diagnose(site,err));return {};
 }
}
module.exports={solve,physical,inspection,rejected,requirement};
