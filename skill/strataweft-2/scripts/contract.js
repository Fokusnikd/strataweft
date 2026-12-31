'use strict';
const {schema,index,check,own,point,isText,safeKey,plain,lintKeys,kind,digest,clone,changes}=require('./core');
const {library} = require('./library');
const {checkEvidence,practices}=require('./knowledge');
const {choose,suggest}=require('./selection');
const choices = {
 repair:'form.waterwheel',supply:'form.head',worship:'form.temple',burial:'form.rest',work:'form.guild',
 store:'form.archive',council:'form.council'
};
const transforms=['found','reuse','over','replace','fill','reopen','clear','restore'];
const includes=(v,values,k)=>check(values.includes(v),k,'Значение '+v+' вне списка / Choose '+values.join(' · '));
const text=(v,k)=>check(isText(v),k,'Нужен текст / Expected text');
const allowed=(o,keys,k)=>lintKeys(o,keys.split(' '),k);
function checkStory(s,L=library()){
  schema(s,'story');require('./intent').validate(s);
  allowed(s,'schema title language seed story accounts cultures phases sites links machine samples items actions player rejected overrides extensions notes decisions mission bindings journey knowledge charters spacing meaning exploration','world');
  require('./evidence').validate(s,L);
  text(s.story,'story');text(s.title,'title');
  includes(s.language,['ru','en'],'language');
  check(Number.isSafeInteger(s.seed),'seed','Укажите целое число / Use an integer');
  const sites=index(s.sites,'sites'),phases=index(s.phases,'phases'),cultures=index(s.cultures,'cultures');
  const actions=index(s.actions||[],'actions'), samples=index(s.samples||[],'samples');
  const items=index(s.items||[],'items');
  const accounts=index(s.accounts||[],'accounts');
  const charters=index(s.charters||[],'charters'),knowledge=index(s.knowledge||[],'knowledge');
  require('./institutions').audit(s,L); index(s.links||[],'links');
  check(s.phases.length&&s.sites.length&&s.cultures.length,'world','Нет периода, места или носителя культуры');
  const order=Object.fromEntries(s.phases.map((p,i)=>[p.id,i]));
  function since(k,where){check(own(phases,k),where,'Неизвестный период / Unknown period '+k);return order[k]}
  function exists(o,k,where){check(own(o,k),where,'Нет ссылки / Missing reference '+String(k))}
  function ordered(rows,id,k='from'){
    let last=-1;
    check(Array.isArray(rows)&&rows.length,id,'Нужна история / Missing history');
    for(const r of rows){let n=since(r[k],id);check(n>last,id,'Нарушена последовательность / Out of order');last=n}
  }
  for(const c of s.cultures){
    checkEvidence(c,L,c.id,accounts);
    allowed(c,'id name motive properties notes influences','cultures.'+c.id);text(c.name,c.id); text(c.motive,c.id);
  }
  let year=-Infinity;
  for(const p of s.phases){
    checkEvidence(p,L,p.id,accounts);
    allowed(p,'id year name horizon culture event confidence notes influences',p.id);
    exists(cultures,p.culture,p.id); exists(L.horizons,p.horizon,p.id); text(p.name,p.id);text(p.event,p.id);
    if(p.year!=null){
      check(Number.isFinite(p.year)&&p.year>=year,p.id,'Обратная дата / Reversed date'); year=p.year;
    }
  }
  for(const a of s.accounts||[]){
    allowed(a,'id kind text from notes',a.id);
    includes(a.kind,['fact','legend','unknown','proposal','decision','reconstruction'],a.id);
    text(a.text,a.id); if(a.from)since(a.from,a.id);
  }
  for(const z of s.sites){
    allowed(z,'id name region terrain height climate history purpose entry notes boundary reserve cave attachment',z.id);
    text(z.name,z.id);text(z.region,z.id);text(z.purpose,z.id);
    includes(z.terrain,['slope','bank','ridge','valley','plain','marsh','cliff','island','terrace'],z.id);
    if(z.cave!==undefined)check(typeof z.cave==='boolean',z.id+'.cave','Пещера / Use true or false');
    check(Number.isFinite(z.height)&&Math.abs(z.height)<80,z.id,'Высота в H / Expected height');
    if(z.entry)check(point(z.entry)&&z.entry[2]===z.height,z.id,'Внешний вход задан в XYZ, Z равна отметке зоны');
    if(z.reserve!==undefined)check(point(z.reserve,2)&&z.reserve.every(n=>n>0&&n<=480),z.id,'Уточните резерв внешнего участка / Reserved lot 0–480 H');
    if(z.boundary!==undefined){
      check(point(z.boundary,2)&&z.boundary.every(n=>n>0),z.id,'Поле boundary задаёт предельные ширину и глубину корпуса в H');
    }
    ordered(z.history,z.id);
    let buried=false,prior=false;
    for(const h of z.history){
      checkEvidence(h,L,z.id+'.'+h.from,accounts);
      allowed(h,'from purpose name setting type mandate skillRecord influences needs activities prefer relatedGroups allowTransfer access approach rejectedTypes change culture horizon rights status belief symbol public patron craft myth witness institution resource significance supply survival properties confidence notes use reason reading recurrence services',z.id+'.'+h.from);
      text(h.name,z.id);text(h.purpose,z.id);
      if(h.mandate)check(charters[h.mandate]?.sites?.includes(z.id)&&order[charters[h.mandate].from]<=order[h.from],z.id,'Нет такого договора');
      if(h.skillRecord)check(knowledge[h.skillRecord]?.site===z.id,z.id,'Нет такого знания');
      if(h.prefer)L.family(h.prefer);
      for(const k of ['activities','needs','relatedGroups','rejectedTypes']){
        if(h[k]===undefined)continue;
        check(Array.isArray(h[k])&&h[k].every(safeKey)&&new Set(h[k]).size===h[k].length,z.id,'Уточните '+k);
      }
      const activities=h.activities||[];
      for(const key of activities)check(own(L.jobs,key),key,'Unknown activity / Неизвестное занятие');
      for(const kind of h.needs||[])includes(kind,['inside','roofEntry','archive','locked','secret','relic','service','outdoor','procession','view'],z.id);
      if(h.approach)includes(h.approach,['inner','outer','slope','ground'],z.id);
      if(h.access)includes(h.access,['public','key','permit'],z.id);
      if(h.allowTransfer!==undefined)check(typeof h.allowTransfer==='boolean',z.id,'allowTransfer is boolean');
      for(const key of h.rejectedTypes||[])L.family(key);
      includes(h.change,transforms,z.id);
      check(prior?h.change!=='found':h.change==='found',z.id,'Сначала основание, затем преобразование');
      if(h.change==='reopen')check(buried,z.id,'Нет сохранившегося объёма для раскрытия',['Оставить стены при засыпке','Создать новую выработку']);
      if(h.change==='fill')buried=true;
      if(['clear','replace','reopen'].includes(h.change))buried=false;
      prior=true;
      if(h.culture)exists(cultures,h.culture,z.id);
      if(h.horizon)exists(L.horizons,h.horizon,z.id);
      if(h.rights){
        includes(h.rights,['school','monopoly','open','closed'],z.id);
        if(['school','monopoly'].includes(h.rights))check(h.purpose==='repair'&&h.significance!=='landmark'&&!['closed','ruin'].includes(h.status),z.id,
          'Допуск к ремонту требует действующей мастерской с входом',['Открыть мастерскую','Задать закрытые остатки']);
      }
      if(h.change==='reopen'||h.change==='over')check(h.significance!=='partial'&&h.significance!=='landmark'&&h.rights!=='closed',z.id,
        'Раскрытие требует связанного внутреннего помещения',['Оставить засыпку','Разрешить полный вход']);
      if(h.confidence)includes(h.confidence,['fact','legend','unknown','proposal','decision','reconstruction'],h.from);
      if(h.properties)check(plain(h.properties),z.id,'properties must be an object');
      if(h.significance)includes(h.significance,['landmark','partial','full'],z.id);
      if(h.status)includes(h.status,['closed','ruin','active','unfinished','flooded'],z.id);
      if(h.type)L.family(h.type);
      else check(own(L.programs,h.purpose)||Object.values(L.cards).some(v=>v.scope&&v.group===h.purpose),z.id,'Неизвестная функция '+h.purpose,['Уточнить purpose','Задать type явно']);
    }
  }
  for(const link of s.links||[]){
    allowed(link,'id a b name from kind reason until via tier',link.id);
    since(link.from,link.id);if(link.until)check(since(link.until,link.id)>order[link.from],link.id,'Invalid interval');
    if(link.via!==undefined)check(Array.isArray(link.via)&&link.via.length===3&&link.via.every(p=>point(p)),link.id,
      'Три опорные точки XYZ внутри перехода / Three XYZ control points required');
    text(link.name,link.id);text(link.reason,link.id);exists(sites,link.a,link.id);exists(sites,link.b,link.id);
    if(link.tier)includes(link.tier,['lower','rim'],link.id);
    check(link.a!==link.b,link.id,'Зоны должны быть различны');
    includes(link.kind,['road','bridge','channel','pass'],link.id);
  }
  if(s.machine){
    const m=s.machine;allowed(m,'id name site out from source intake outlet connected skills owner',m.id);
    exists(sites,m.site,m.id);exists(sites,m.out,m.id);exists(cultures,m.owner,m.id);since(m.from,m.id);text(m.name,m.id);
    check(safeKey(m.id)&&[m.source,m.intake,m.outlet].every(Number.isFinite)&&typeof m.connected==='boolean','machine','Уточните подачу и отметки');
    check(!m.connected || m.source>m.intake&&m.intake>m.outlet,m.id,'Для самотёка не хватает напора',['Поднять исток','Понизить выпуск','Указать отсутствие подачи']);
    ordered(m.skills,m.id);
    check(order[m.skills[0].from]<=order[m.from],m.id,'Нужна исходная оценка возможностей до первого появления машины');
    for(const h of m.skills){
      allowed(h,'from group access operate understand service produce teach right notes',m.id);
      exists(cultures,h.group,m.id);
      for(const k of ['access','operate','understand','produce','teach','right'])check(typeof h[k]==='boolean',m.id+'.'+k,'Нужна независимая оценка возможности');
      includes(h.service,['none','parts','full'],m.id);
    }
  }
  for(const sample of s.samples||[]){
    allowed(sample,'id kind name material size motif components creator notes',sample.id);
    text(sample.name,sample.id);text(sample.kind,sample.id);text(sample.material,sample.id);
    if(sample.creator)exists(cultures,sample.creator,sample.id);
    if(sample.size)check(point(sample.size)&&sample.size.every(n=>n>.05),sample.id,'Размеры образца в H');
    if(sample.components)check(plain(sample.components),sample.id,'Ожидается набор свойств');
  }
  for(const o of s.items||[]){
    allowed(o,'id name sample condition history components notes',o.id);text(o.name,o.id);
    exists(samples,o.sample,o.id);ordered(o.history,o.id);
    for(const h of o.history){
      allowed(h,'site slot from culture condition at repair reason notes custodian access',o.id);
      text(h.slot,o.id);text(h.reason,o.id);
      if(h.at)check(point(h.at),o.id,'Нужна точка XYZ');
      exists(sites,h.site,o.id);
      check(order[h.from]>=order[sites[h.site].history[0].from],o.id,'Вместилища ещё не существует / Host is not built yet');
      if(h.culture)exists(cultures,h.culture,o.id);
      if(h.access)includes(h.access,['key','permit','public','closed'],o.id);
      if(h.custodian)text(h.custodian,o.id);
    }
  }
  for(const a of s.actions||[]){
    allowed(a,'id kind name site from until anchor hint reward reason requires toggle permanent item hidden notes made maker receiver',a.id);
    if(a.receiver)exists(sites,a.receiver,a.id);
    exists(sites,a.site,a.id);since(a.from,a.id);
    check(order[a.from]>=order[sites[a.site].history[0].from],a.id,'Место действия ещё не существует');
    if(a.until!==undefined)check(since(a.until,a.id)>order[a.from],a.id,'Действие должно закончиться после начала');
    check(!(a.permanent&&a.toggle),a.id,'Постоянное действие нельзя отменять как временное');
    check(!a.requires||Array.isArray(a.requires),a.id,'requires должен быть массивом');
    for(const k of ['name','hint','reward','reason','kind','anchor'])text(a[k],a.id+'.'+k);
    for(const k of a.requires||[]){exists(actions,k,a.id);check(order[actions[k].from]<=order[a.from],a.id,'Условие из будущего');check(!actions[k].until||a.until&&order[actions[k].until]>=order[a.until],a.id,'Срок действия условия истёк / Prerequisite expires first')}
    if(a.item){
      exists(items,a.item,a.id);
      check(!a.made&&!a.maker,a.id,'Датируйте сам предмет / Set the item history once');
      check(order[items[a.item].history[0].from]<=order[a.from],a.id,'Предмет ещё не появился / Item is from the future');
    }
    if(a.made!==undefined)check(since(a.made,a.id)<=order[a.from],a.id,'Предмет ещё не изготовлен / Made after discovery');
    if(a.maker!==undefined)exists(cultures,a.maker,a.id);
  }
  const visit=(id,path=[])=>{check(!path.includes(id),id,'Цикл условий / Cyclic requirement');for(const dep of actions[id].requires||[])visit(dep,path.concat(id))};
  Object.keys(actions).forEach(k=>visit(k));
  if(s.mission){
    allowed(s.mission,'name goal reason return trials','mission');exists(actions,s.mission.goal,'mission.goal');
    check(!actions[s.mission.goal].until,'mission.goal','Действие уже недоступно / Retired objective');
    for(const tr of s.mission.trials||[]){
      allowed(tr,'name closed via actions path','trial');text(tr.name,'trial');
      check(tr.via!==tr.closed&&Array.isArray(tr.actions)&&tr.actions.includes(s.mission.goal),tr.name,'Нужен независимый путь и выполнение цели');
      const ids=new Set((s.links||[]).filter(l=>!l.until).map(l=>l.id));
      check(ids.has(tr.closed)&&ids.has(tr.via),tr.name,'Переправа отсутствует в текущем периоде');
      if(tr.path)check(Array.isArray(tr.path)&&tr.path.includes(tr.via)&&!tr.path.includes(tr.closed)&&tr.path.every(k=>ids.has(k))&&new Set(tr.path).size===tr.path.length,tr.name,'Неверный состав независимого пути');
      for(const id of tr.actions){exists(actions,id,'trial');check(!actions[id].until,id,'Этап уже недоступен / Retired action')}
    }
  }
  if(s.player)allowed(s.player,'start jumps dashes','player');
  for(const x of s.rejected||[])check(isText(x.option)&&isText(x.reason),'rejected','Нужны вариант и причина отказа');
  if(s.bindings)check(plain(s.bindings)&&Object.entries(s.bindings).every(([k,v])=>isText(k)&&(isText(v)||plain(v))), 'bindings','Нужен словарь привязок');

  exists(sites,s.player?.start,'player.start');
  includes(s.player.jumps,[1,2,3],'jumps'); includes(s.player.dashes,[0,1,2],'dashes');
  require('./route-planner').validate(s,L,{sites,accounts,order});
  index(s.extensions||[],'extensions');
  for(const r of s.extensions||[]){
    check(plain(r.when)&&Object.keys(r.when).length&&plain(r.set)&&Object.keys(r.set).length&&isText(r.reason)&&isText(r.except),r.id,'Нужны условие, результат, обоснование и исключение');
    check(Object.keys(r.when).every(safeKey)&&Object.keys(r.set).every(safeKey),r.id,'Invalid extension');
  }
  return {sites,phases,cultures,order,items,actions,samples,accounts,charters,knowledge};
}
const latest=(rows,i,order)=>rows?.filter(r=>order[r.from]<=i).at(-1);
function stateAt(s,db,z,i,L=library()){
  const {order,phases,cultures}=db;
  const list=z.history.filter(h=>order[h.from]<=i);
  if(!list.length)return null;
  const h=list.at(-1),past=list.slice(0,-1),era=phases[h.from];
  const creator=h.culture||era.culture;
  const local=db.knowledge[h.skillRecord];
  const mandate=db.charters[h.mandate];
  const skill=latest(local?.skills||s.machine?.skills,i,order);
  const isMachine=s.machine&&[s.machine.site,s.machine.out].includes(z.id)&&order[s.machine.from]<=i;
  const pastExtent=past.filter(p=>['fill','over','reopen','clear','replace'].includes(p.change)).at(-1);
  const ctx={...h,seed:s.seed,mandateRecord:mandate,capability:isMachine||local?skill:undefined,phase:s.phases[i].id,site:z.id,terrain:z.terrain,climate:z.climate||'temperate',
    previous:past.length>0,buried:pastExtent?.change==='fill',
    horizon:h.horizon||era.horizon,culture:creator,motive:cultures[creator].motive,
    public:h.public??true,teach:!!(local||isMachine)&&!!skill?.teach,system:isMachine?'gravity':null,
    connected:isMachine&&s.machine.connected,head:!!isMachine&&s.machine.source>s.machine.intake&&s.machine.intake>s.machine.outlet};
  if(h.rights==='school'&&!ctx.teach)check(false,z.id,'Некому передать навык',['Открыть мастерскую без школы','Подтвердить знания учителя']);
  ctx.practices=practices(ctx,[['inferred',h.reading?.hits,.16],['phase',era.influences,.25],['culture',cultures[creator].influences,.62],['charter',mandate?.influences,1.12],['site',h.influences,1.35]],L,db);
  ctx.held=(s.items||[]).map(o=>latest(o.history,i,order)).filter(x=>x?.site===z.id).map(x=>x.slot);
  ctx.slots=[...new Set([...ctx.held,...(s.actions||[]).filter(x=>x.site===z.id&&order[x.from]<=i&&(!x.until||i<order[x.until])).map(a=>a.anchor)])];
  const previous=s.meaning&&past.length?stateAt(s,db,z,order[past.at(-1).from],L):null;
  // Access, readers and patrons may change without commissioning new
  // architecture. An explicit new setting or a reported conversion is
  // different: compare compatible uses of the existing footprint.
  const conversion=h.change==='reuse'&&((h.setting&&h.setting!==past.at(-1)?.setting)||
    s.meaning?.facts.some(f=>f.site===z.id&&f.from===h.from&&f.stance==='stated'&&
      ['change','place'].includes(f.role)&&f.tags.includes('reuse')));
  const continuing=h.change==='restore'||h.change==='reuse'&&(['closed','ruin'].includes(h.status)||s.meaning&&!conversion);
  if(!ctx.type&&continuing&&past.at(-1)?.purpose===h.purpose&&!h.prefer){
    const earlier=previous||stateAt(s,db,z,order[past.at(-1).from],L);
    ctx.retained=earlier.type;
  }
  const selection=choose(z,ctx,L),type=selection.selected.id;
  const family=L.family(type),originalBrief=L.briefs[type]||L.briefs[family.members[0]];
  const reduction=selection.selected.reduction;
  const brief=reduction?{...originalBrief,jobs:reduction.jobs,mark:reduction.mark,reduction}:originalBrief;
  const card=L.cards[type];
  const scope=card?.scope||'building';
  const form=L.structures[type];
  ctx.pattern=family.pattern;ctx.scope=scope;ctx.type=type;
  ctx.roofable=!(form||['settlement','network'].includes(scope)||['open','linear','vault'].includes(ctx.pattern));
  const {values,log}=L.resolve(ctx,cultures[creator].properties,h.properties,s.extensions);
  // Resurfacing preserves buried fabric. A clearance is an irreversible break in this lineage.
  const groundRecord=list.filter(p=>['fill','over','reopen','clear','replace'].includes(p.change)).at(-1);
  if(groundRecord&&groundRecord!==h&&['restore','reuse'].includes(h.change)&&groundRecord.change!=='replace'){
    const rule=L.byRule['fabric.'+groundRecord.change];
    if(rule){
      const mode=rule.set.remnant;
      for(const entry of log)if(own(entry.applied,'remnant')){
        entry.overridden.remnant={value:entry.applied.remnant,by:rule.id};delete entry.applied.remnant;
      }
      values.remnant=mode;
      log.push({rule:rule.id,target:rule.target,reason:rule.reason,source:rule.source,
        retainedFrom:groundRecord.from,applied:{remnant:mode},overridden:{},omitted:''});
    }
  }
  const significance=h.rights==='closed'||form||['settlement','network'].includes(scope)||['open','linear'].includes(family.pattern)?'landmark':
    h.status==='closed'||h.status==='ruin'?'landmark':h.significance||'full';
  log.push({rule:family.id,target:'programme',source:card?[type]:family.evidence,reason:h.reason||family.requires,
    applied:{type,scope,significance,pattern:family.pattern,brief:brief.name,activity:brief.jobs,mark:brief.mark,slot:brief.slot},overridden:{},omitted:''});
  const lineage=s.meaning?require('./inheritance').layer(s,L,z,ctx,previous,values,log):null;
  const built=list.filter(x=>s.meaning?require('./inheritance').rebuild.includes(x.change):x.change!=='restore').at(-1);
  const origin=built.from,builder=built.culture||phases[origin].culture;
  const deskAt=list.slice(list.findLastIndex(x=>x.rights!==h.rights)+1)[0]||h;
  const office={origin:deskAt.from,creator:deskAt.culture||phases[deskAt.from].culture,users:ctx.culture};
  const actions=(s.actions||[]).filter(x=>x.site===z.id&&order[x.from]<=i&&(!x.until||i<order[x.until]));
  const planned=actions;
  // Keep the interior grid that existed at construction. Gate controls
  // are evaluated separately on every visit, including a later reopening.
  const retainedGrid=s.meaning&&previous&&previous.type===type&&previous.origin===origin&&!conversion;
  const grid=retainedGrid?previous.grid:{from:h.from,
    controlled:h.public===false||['key','permit'].includes(h.access)||h.rights==='monopoly',
    ceremony:!!(h.needs?.includes('procession')||h.belief==='procession')};
  const support=list.slice(0,Math.max(1,list.indexOf(groundRecord||h))).filter(p=>['found','replace','over','clear'].includes(p.change)).at(-1)||list[0];
  let foundation=null;
  const ascent=require('./approach').modes(list);
  if(ascent.origin&&ascent.origin!==h.from&&['restore','reuse'].includes(h.change)){
    const original=previous?.ctx.from===ascent.origin?previous:stateAt(s,db,z,order[ascent.origin],L);
    const dims=require('./land').programme(original);
    foundation={origin:ascent.origin,width:dims.w,depth:dims.d,material:original.values.wall,type:original.type};
  }
  return {site:z,form,selection,brief,grid,foundation,lineage,history:list,groundRecord,support,ctx,values,log,family,type,scope,significance,origin,builder,office,actions,planned};
}
module.exports={checkStory,stateAt,suggest,choices,latest};
