'use strict';
const {Field,pass}=require('./motion');
const {check}=require('./core');
const {Walk,traverse,route}=require('./proof');

// Branch only on switches actually read by pass() or the collision engine.
// For a fixed observed prefix, flipping the first unread switch cannot change
// this run. Each subtree fixes the first read bit that differs. This covers
// the whole Boolean space without multiplying switches from distant sites.
function auditSurface(s){
 const field=new Field(s),observed=new Set(),keys=new Set(),branches=[],failures=[];
 let observedHere=new Set(),positive=new Set();
 field.flags={has(k){observedHere.add(k);return positive.has(k)}};
 let checks=0,directions=0;
 for(const e of s.edges)for(const forward of e.oneWay?[true]:[true,false]){
   directions++;
   const node=s.nodes[forward?e.a:e.b],reads=new Set();
   let count=0;
   function visit(known,yes){
     positive=yes;observedHere=new Set();
     const should=pass(e,field.flags),p=field.settle(node.at);
     const result=p?traverse(s,field,p,e,forward):{ok:false,pos:node.at,blocked:field.last};
     count++;checks++;
     if(result.ok!==should)failures.push({edge:e.id,forward,expected:should,on:[...yes],...result});
     const seen=observedHere,base=new Set(known);
     for(const k of seen){
       observed.add(k);reads.add(k);
       if(base.has(k))continue;
       base.add(k);
       visit(new Set(base),new Set([...yes,k]));
     }
   }
   visit(new Set(),new Set());
   if(count>1)branches.push({edge:e.id,forward,flags:[...reads],cases:count});
 }
 for(const p of s.parts)for(const f of [p.hide,p.show])if(f)keys.add(f);
 for(const e of s.edges)for(const f of [e.hide,e.show,...e.needs||[]])if(f)keys.add(f);
 return {directions,checks,switches:[...keys],physical:[...observed],branches,failures};
}
function compulsory(s,goal){
 const required=new Set();
 const need=id=>{
   if(required.has(id))return;
   const a=s.actions[id];check(a,id,'Цель отсутствует в текущем периоде / Unavailable objective');
   for(const dep of a.requires)need(dep);required.add(id);
 };
 need(goal);return required;
}
function finish(visit,mission){
 if(mission.return!==false)return visit.end(mission.goal);
 check(visit.field.flags.has(mission.goal),mission.goal,'Не достигнута цель');
 return {steps:visit.steps,actions:visit.actions,flags:[...visit.field.flags],touched:[...visit.touched],length:visit.length,
   start:visit.origin,end:visit.pos,goal:mission.goal,trace:visit.trace,returned:false};
}
// Prove the intended objective separately from the "collect everything" tour.
// Extra credentials are allowed, optional seams, caches and time-savers are not.
function essentials(s,mission,initial=[]){
 const visit=new Walk(s,initial),needed=compulsory(s,mission.goal);
 const remaining=new Set(needed);
 const extras=Object.values(s.actions).filter(a=>['permit','key','drain'].includes(a.kind)).map(a=>a.id);
 while(remaining.size){
   const ready=id=>{
     const a=s.actions[id],flags=visit.field.flags;
     return !flags.has(id)&&a.requires.every(k=>flags.has(k))&&route(s,visit.node,a.node,flags);
   };
   const id=[...remaining].find(ready)||extras.find(ready);
   check(id,'mission','Не пройти к цели без необязательных действий / Check locks, shortcuts and secrets · '+[...remaining].join(', '),
     ['Перенести ключ перед запором','Явно задать необходимое условие','Открыть основной проход']);
   visit.act(id);remaining.delete(id);
 }
 return finish(visit,mission);
}
function validatePurpose(s){
 const j=s.journey;
 if(!j)return;
 check(s.mission,'journey','Поставлена цель, но действия запрещены или не задана миссия / Explicit actions need a matching mission');
 const m=s.mission,by=id=>s.actions.find(a=>a.id===id),goal=by(m.goal);
 check(goal?.site===j.destination,m.goal,'Цель не совпадает с назначением пути');
 const reaches=(v,id)=>v&&((v.requires||[]).some(key=>key===id||reaches(by(key),id)));
 check(j.return===undefined||j.return===(m.return!==false),'journey.return','Условие возврата изменено');
 if(j.item)check(goal.item===j.item,j.item,'Закреплённая находка подменена');
 if(j.objective==='relic')check(goal.kind==='relic',m.goal,'Нужно найти реликвию');
 if(j.objective==='restoreFlow')check(goal.kind==='inlet'&&s.actions.some(a=>a.kind==='drain'&&reaches(goal,a.id)),m.goal,'Сначала нужно открыть затопленный ярус');
 let prev=null;
 for(const site of j.order||[]){
   const stage=s.actions.find(a=>a.site===site&&reaches(goal,a.id)&&(!prev||reaches(a,prev.id)));
   check(stage,site,'Обязательный этап не включён в порядок посещения');prev=stage;
 }
 if(j.approaches===2){
   const [a,b]=m.trials||[],p=a?.path||[a?.via],q=b?.path||[b?.via];
   check(a&&b&&p.includes(b.closed)&&q.includes(a.closed)&&p.every(k=>!q.includes(k)),'journey.approaches',
    'Два независимых пути не подтверждены / Two independent approaches required',['Задать два перехода','Снять запрет на автоматическую прокладку']);
 }
 if(j.shortcut===true)check(s.actions.some(a=>a.kind==='latch'),'journey.shortcut','Негде устроить отдельное сокращение / Provide another service exit');
 if(j.shortcut===false)check(!s.actions.some(a=>a.kind==='latch'),'journey.shortcut','Сокращение запрещено');
 if(j.discover===false)check(!s.actions.some(a=>['secret','chest'].includes(a.kind)),'journey.discover','Скрытые находки запрещены');
}
module.exports={auditSurface,essentials,validatePurpose,compulsory,finish};
