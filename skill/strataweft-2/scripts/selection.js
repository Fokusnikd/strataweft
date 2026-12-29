'use strict';
const {check,sample,own}=require('./core');
const {library}=require('./library');
// Scores represent explicit compatibility decisions, never the number of times a form was published.
const slope=new Set(['slope','ridge','cliff','terrace']);
const waterside=new Set(['bank','marsh','island']);
const requirements={
  'hall.inherited-fort':{reason:'Есть прежняя оборонительная граница.',test:(z,h)=>h.setting==='inherited'&&h.previous},
  'hall.guest-keep':{reason:'Встреча посла — главная причина вложений.',test:(z,h)=>h.setting==='ceremony'},
  'hall.circular-palace':{reason:'Положение на гребне и жилой двор.',test:(z,h)=>z.terrain==='ridge'},
  'hall.unfinished-marsh':{reason:'Низина и приостановка стройки.',test:(z,h)=>z.terrain==='marsh'&&h.status==='unfinished'},
  'arch.rockchurch':{reason:'Храм в скальном массиве.',test:z=>z.terrain==='cliff'},
  'arch.floodhouse':{reason:'Периодически затопляемый берег.',test:z=>waterside.has(z.terrain)},
  'arch.raisedgranary':{reason:'Сырой участок требует поднять запас.',test:z=>waterside.has(z.terrain)},
  'arch.tulou':{reason:'Совместное жильё и контролируемый двор.',test:(z,h)=>h.patron==='community'},
  'arch.communitycemetery':{reason:'Общий обряд под открытым небом.',test:(z,h)=>h.use==='open'&&h.belief==='remembrance'},
  'modern.physicsdata':{reason:'Есть охлаждение и регулярная энергия.',test:(z,h)=>h.supply==='network'},
  'arch.portoffices':{reason:'Поставки приходят с воды.',test:(z,h)=>waterside.has(z.terrain)&&h.supply==='water'},
  'modern.sciencegrid':{reason:'Удалённые поставщики вычислений.',test:(z,h)=>h.use==='distributed'},
};
const {accepts,qualify,outdoor}=require('./knowledge');
const trialEra={late:['network','automatic','autonomy','orbit']};
const jobsByUse={assembly:'assembly',procession:'procession',remembrance:'memory',ceremony:'guest',inherited:'reuse',
 production:'craft',measure:'measure',maintenance:'repair',monopoly:'license',school:'study',control:'license',
 memory:'memory',rental:'rent',relief:'refuge',distributed:'network',water:'water',network:'network',dry:'dry'};
function aims(z,h){
 const goals=new Set(h.activities||[]);
 for(const k of [h.setting,h.use,h.belief,h.institution,h.rights,h.supply])if(own(jobsByUse,k))goals.add(jobsByUse[k]);
 if(h.change==='reuse')goals.add('reuse');
 if(h.status==='flooded')goals.add('water');
 if(h.myth&&h.patron==='order')goals.add('vow');
 if(h.system==='gravity')goals.add('water');
 if(h.horizon==='network'&&h.purpose==='science')goals.add('compute');
 if(h.purpose==='repair'&&h.capability?.service!=='none')goals.add('repair');
 if(h.climate==='snow')goals.add('winter');
 if(h.patron==='community'&&h.public!==false)goals.add('public');
 if(h.patron==='authority')goals.add('authority');
 if(h.needs?.includes('roofEntry'))goals.add('roof');
 if(h.needs?.includes('archive'))goals.add('reserve');
 return goals;
}
const excludedSets={repair:new Set(['industry','craft']),worship:new Set(['sanctuary','ritual'])};
function suggest(z,h,L=library()){
 const periods=L.horizons[h.horizon].properties.periods,p=L.programs[h.purpose];
 const goals=aims(z,h),preferred=qualify(h,L),rows=[];
 // Requested activities are independent of both the display label and library order.
 const pool=Object.keys(L.briefs).filter(k=>{
   const b=L.briefs[k],c=L.cards[k];
   return k===h.type||k===h.prefer||p?.models.includes(k)||!c&&b.uses.includes(h.purpose)||c&&(
    accepts(h.purpose,c.group)||b.uses.includes(h.purpose)&&(!excludedSets[h.purpose]||excludedSets[h.purpose].has(c.group)));
 });
 if(h.type&&!pool.includes(h.type))pool.push(h.type);
 for(const id of pool){
   const card=L.cards[id],f=L.family(id),brief=L.briefs[id]||L.briefs[f.members[0]];
   const scope=card?.scope||'building',exterior=outdoor(L,id);
   const axes=[],contra=[],blocked=[];let score=0;
   const add=(reason,weight)=>{axes.push({reason,weight});score+=weight};
   const caution=(reason,n)=>{contra.push(reason);add(reason,-n)};
   const block=reason=>blocked.push(reason);
   if(h.reading)require('./understanding').constrain(h,card,brief,id,add,block,L);
   if(h.type===id)add('Явное указание автора',1000);
   if(h.retained===id)add('Восстановление существующего корпуса',90);
   if(h.prefer===id)add('Предпочтение автора',70);
   if(card?.group===h.purpose)add('Точное назначение · '+h.purpose,9);
   else if(card&&accepts(h.purpose,card.group))add('Практика · '+card.group,8);
   else if(brief.uses.includes(h.purpose)||p?.models.includes(id))add('Совместимое назначение · '+(p?.ru||h.purpose),6);
   if(card){
     if(periods.includes(card.period)||trialEra[card.period]?.includes(h.horizon))add('Освоенные возможности · '+card.period,11);
     else if(h.previous&&h.change!=='replace'&&h.change!=='clear')add('След унаследованной постройки',1);
     else if(h.type)caution('Автор явно допускает перенос техники из другого периода',5);
     else if(h.allowTransfer)caution('Принято заимствование вне профиля эпохи',6);
     else block('Для нового строительства нужен другой профиль или подтверждённое заимствование · '+card.period);
     if(card.group==='uncertain'||card.evidence==='demonstrator')caution('Назначение или пригодность к повторению спорны',6);
   }else add('Составная форма для вымышленного мира',1);
   if(h.slots?.some(x=>['inner','side','service','heart','landing','valve','spill'].includes(x))&&exterior)block('Внутри нужен хозяин для сохранённого предмета или события');
   if(f.pattern==='tower'&&(h.held?.some(x=>['inner','side'].includes(x))||h.slots?.some(x=>['landing','valve','spill'].includes(x))))block('Нужен отдельный боковой или нижний зал');
   if(h.needs?.includes('outdoor')&&!exterior)block('Требуется открытая территория');
   if(h.significance==='full'&&exterior)block('Нужен отдельный корпус для интерьера. Сеть, площадь или район не заменяют дом.');
   if(h.change==='over'||h.change==='reopen'||h.needs?.some(k=>['inside','archive','roofEntry','locked','secret','service','relic'].includes(k))){
      if(exterior)block('Требуется доступное внутреннее помещение');
   }
   if(brief.land.includes(z.terrain))add('Рельеф подходит · '+z.terrain,4);
   if(waterside.has(z.terrain)&&['water','waterfront','transport'].includes(card?.group))add('Доступен водный край',2);
   if(slope.has(z.terrain)&&['terrace','vault','tower'].includes(f.pattern))add('Полезен перепад высот',2);
   for(const key of goals)if(brief.jobs.includes(key))add('Занятие · '+L.jobs[key],h.activities?.includes(key)?9:4);
   if(h.activities?.length){
     const special=brief.jobs.filter(x=>['silk','milk','rope','timber','fodder','fuel','bird','livestock','grain','food','rail','gas','cold','custody','exercise','sky','artillery','flight','metal'].includes(x)&&!goals.has(x));
     if(special.length)caution('Не указан специальный процесс · '+special.map(x=>L.jobs[x]).join(', '),special.length*5);
     if(!brief.jobs.some(x=>goals.has(x)))caution('Ни одно указанное занятие не подтверждено',6);
   }
   if(preferred.includes(f.pattern))add('Подходит принятому обычаю',4);
   if(h.practices?.some(x=>!x.omit&&x.mark===brief.mark))add('Общий тип обстановки · '+brief.mark,3);
   if(h.belief==='procession'&&['ritual','linear'].includes(brief.policy))add('Выстроенный ход обряда',4);
   if(h.public===false&&['private','filter'].includes(brief.policy))add('Разделение прав доступа',3);
   if(h.supply==='none'&&['industry','science'].includes(card?.group)&&!['ruin','closed'].includes(h.status))block('Действующему производству требуется снабжение');
   if(h.survival==='foundation'&&f.pattern==='tower')caution('Уцелело только основание',8);
   if(h.needs?.includes('archive')&&brief.name==='archive')add('Учёт у порога и отделённое хранение',14);
   if(h.purpose==='store'&&slope.has(z.terrain)&&id==='form.archive'&&h.activities?.includes('reserve'))add('Защищённый запас на верхней площадке без особого температурного режима',9);
   if(h.purpose==='council'&&h.resource==='seasonal'&&['measure','maintenance','court'].includes(h.institution)&&id==='form.council')add('Поддерживает смену правил деления воды на одной площадке',25);
   if(h.use==='distributed'&&scope==='network')add('Распределённые узлы',8);
   if(h.use==='open'&&exterior)add('Открытая площадка',8);
   if(h.status==='flooded'&&f.pattern==='vault')add('Защищённый нижний объём',8);
   if(h.change==='over'&&f.pattern==='cross')add('Над старым ярусом остаётся место для бокового обхода',5);
   if(h.use==='stewardship'&&h.purpose==='repair'&&brief.name==='workbench')add('Мастерская для сменных деталей без серийного цеха',10);
   if(h.use==='stewardship'&&h.purpose==='store'&&brief.name==='archive')add('Выдача сохранённого устройства без действующего производства',18);
   if(h.purpose==='repair'&&h.system&&brief.shape==='plant')add('Обслуживание привода',8);
   if(h.purpose==='supply'&&h.system&&brief.name==='pump')add('Доступ к приёмнику',8);
   const req=requirements[id];
   if(req){if(req.test(z,h))add(req.reason,10);else if(h.type)caution('Условие аналога не перенесено · '+req.reason,5);else block('Не подтверждено · '+req.reason)}
   if(h.rights&&['school','monopoly'].includes(h.rights)&&exterior)block('Нужна мастерская для допуска');
   if(h.rejectedTypes?.includes(id))block('Автор отверг этот вариант');
   const lot=sample(h.seed??0,z.id,'fit',id);
   rows.push({id,name:card?.name_ru||f.ru,en:card?.name_en||f.en,family:f.id,brief:brief.name,jobs:brief.jobs,score,axes,contra,blocked,lot,
     scope,requires:card?.requires_ru||f.requires,effect:card?.form_ru||f.plan,legacy:card?.legacy_ru||f.inference});
 }
 // Reduce the function only when no direct solution exists. An older
 // precedent may supply space, never a claim of an unavailable technology.
 if(!h.type&&!h.restricted&&!rows.some(q=>!q.blocked.length)){
   const steps=Object.keys(L.horizons),index=steps.indexOf(h.horizon);
   for(const a of L.alternatives.filter(a=>a.purpose===h.purpose)){
     if(h.rejectedTypes?.includes(a.type)||h.activities?.some(key=>!a.jobs.includes(key)))continue;
     const c=L.cards[a.type],f=L.family(a.type);
     if(c&&!steps.slice(0,index+1).some(t=>L.horizons[t].properties.periods.includes(c.period)))continue;
     const alternatives=suggest(z,{...h,type:a.type,prefer:undefined,restricted:true},L);
     const row=alternatives.find(r=>r.id===a.type);
     if(!row||row.blocked.length)continue;
     const last=c?steps.slice(0,index+1).findLastIndex(t=>L.horizons[t].properties.periods.includes(c.period)):-1;
     const cost={function:9,technology:c?Math.max(0,index-last):index,institution:h.belief&&h.belief!=='none'?3:0,
       terrain:L.briefs[a.type].land.includes(z.terrain)?0:2,intervention:2,scale:0};
     const score=(c?3:0)-Object.values(cost).reduce((x,y)=>x+y,0);
     const i=rows.findIndex(r=>r.id===a.type);
     const updated={...row,score,cost,reduction:a,axes:[{reason:a.ru,weight:score}],contra:[a.ru],jobs:a.jobs};
     if(i>=0)rows[i]=updated;else rows.push(updated);
   }
 }
 return rows.sort((a,b)=>a.blocked.length-b.blocked.length||b.score-a.score||a.lot-b.lot);
}
function choose(z,h,L=library()){
 const rows=suggest(z,h,L),selected=h.type?rows.find(x=>x.id===h.type):rows.find(x=>!x.blocked.length);
 check(selected&&!selected.blocked.length,z.id,selected?.blocked.join(' ')||'Нет совместимого места / No compatible building · '+h.purpose+' · '+(rows[0]?.blocked[0]||''),
    ['Уточнить назначение или снабжение','Подтвердить перенос техники в другое время','Указать отдельный корпус']);
 const valid=rows.filter(x=>!x.blocked.length);
 return {selected,alternatives:valid.filter(x=>x!==selected).slice(0,4),
   candidates:rows.length,eligible:valid.length,ties:valid.filter(x=>x.score===selected.score).map(x=>x.id),
   rejected:rows.filter(x=>x.blocked.length).map(x=>({id:x.id,blocked:x.blocked})),
   shortlist:valid.map(({id,score})=>({id,score}))};
}
module.exports={suggest,choose,requirements,aims};
