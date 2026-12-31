'use strict';
const {check,clone,safeKey,plain,lintKeys,isText,own}=require('./core');
const {modes}=require('./approach');
const wet=z=>['bank','island','marsh'].includes(z.terrain);
const current=z=>z.history.at(-1);
const isInside=h=>h.significance!=='landmark'&&!['closed','ruin'].includes(h.status)&&h.rights!=='closed';
function validate(s){
 if(!s.journey)return;
 const j=s.journey;
 check(plain(j),'journey','Нужна цель / Provide one objective');
 lintKeys(j,['destination','objective','approaches','return','name','reason','discover','shortcut','item','bypass','order'],'journey');
 check(['restoreFlow','relic','survey','testimony'].includes(j.objective),'journey','Цели · restoreFlow, relic, survey, testimony');
 check(s.sites.some(z=>z.id===j.destination)&&isText(j.name)&&isText(j.reason),'journey','Укажите место, цель и причину / Destination, name and reason required');
 if(j.item)check(s.items?.some(i=>i.id===j.item),'journey.item','Unknown item');
 if(j.order)check(Array.isArray(j.order)&&new Set(j.order).size===j.order.length&&j.order.every(id=>s.sites.some(z=>z.id===id)&&id!==j.destination),'journey.order','Укажите различные промежуточные места');
 check([1,2].includes(j.approaches??1),'journey.approaches','Допустим один или два независимых подхода');
 for(const k of ['return','discover','shortcut','bypass'])if(own(j,k))check(typeof j[k]==='boolean','journey.'+k,'Expected boolean');
 if(j.approaches===2)check(j.destination!==s.player?.start,'journey','Для независимых путей выберите вторую зону');
}
// Determine path obligations before assigning slopes, spans and individual items.
// Undefined means design it. An explicitly empty collection is a prohibition.
function independent(links,from,to){
 // Two units of undirected flow. Reversing the first path allows the second
 // augmentation to resolve a bad early choice without breaking a pinned link.
 const open=links.filter(l=>!l.until),used=new Map();
 function find(extract){
   const steps=new Map([[from,null]]),queue=[from];
   for(let i=0;i<queue.length&&!steps.has(to);i++){
     const p=queue[i];
     for(const l of open){
       if(l.a!==p&&l.b!==p)continue;
       const q=l.a===p?l.b:l.a,sign=l.a===p?1:-1;
       if(steps.has(q)||(extract?used.get(l.id)!==sign:used.get(l.id)===sign))continue;
       steps.set(q,{p,id:l.id,sign});queue.push(q);
     }
   }
   if(!steps.has(to))return null;
   const path=[];
   for(let k=to;k!==from;){
     const {p,id,sign}=steps.get(k);k=p;path.unshift(id);
     if(extract||used.has(id))used.delete(id);else used.set(id,sign);
   }
   return path;
 }
 if(!find(false)||!find(false))return [];
 return [find(true),find(true)];
}
function complete(source,L=require('./library').library(),options={}){
 const s=clone(source);
 const auto={links:source.links===undefined,actions:source.actions===undefined};
 check(Array.isArray(s.phases)&&Array.isArray(s.sites),'source','Нужны места и периоды / Provide sites and periods');
 validate(s);
 const dates=s.phases.map(p=>p.id),tr=(ru,en)=>s.language==='en'?en:ru;
 const staged=[],plan=s.journey,start=s.sites.find(z=>z.id===s.player?.start),end=plan&&s.sites.find(z=>z.id===plan.destination);
 const decisions=[];
 if(plan)check(start,'player.start','Задайте начало пути / Choose a starting site');
 require('./understanding').seed(s,L,decisions);
 require('./institutions').prepare(s,L,decisions);
 require('./facilities').plan(s,L,decisions,options);
 require('./understanding').derive(s,L,decisions);
 require('./neighbours').order(s,decisions);
 require('./facilities').placeAttached(s);
 let paths=[];
 if(s.links===undefined){
   const routes=s.links=[];
   const join=(a,b,id,kind,why,title,extra={})=>{
     const from=dates[Math.max(dates.indexOf(a.history[0].from),dates.indexOf(b.history[0].from))];
     const link={id,a:a.id,b:b.id,from,kind,reason:why,name:title,...extra};
     routes.push(link);decisions.push({kind:'link',id,from,why});return id;
   };
   const dual=plan?.approaches===2;
   const nearby=dual&&Math.abs(s.sites.indexOf(start)-s.sites.indexOf(end))===1;
   for(let i=1;i<s.sites.length;i++){
     const a=s.sites[i-1],b=s.sites[i],water=wet(a)||wet(b),pair=[a,b];
     const abrupt=Math.abs(a.height-b.height)>=3||pair.some(z=>['cliff','ridge'].includes(z.terrain));
     if(nearby&&pair.includes(start)&&pair.includes(end)){
       const top=join(a,b,'bridge','bridge',tr('Верхний путь принимает шествие или поток посетителей при закрытом нижнем ходе.','The high span remains usable while the lower passage is closed.'),tr('Верхняя переправа','Upper crossing'));
       const low=join(a,b,water?'channel':'cut',water?'channel':'pass',tr('Нижний служебный путь проходит отдельно от главного входа.','The maintenance approach passes below the main route.'),
         water?tr('Старое русло','Old watercourse'):tr('Скальная выемка','Rock cutting'),{tier:'lower'});
       paths=[[top],[low]];continue;
     }
     const why=water?tr('Между берегами нужна сухая переправа.','Two waterfronts require a crossing.'):
       abrupt?tr('Путь набирает высоту по мере приближения к верхней площадке.','Gain height on the approach to the upper plot.'):
       tr('Между соседними службами остаётся общая дорога.','Neighbouring services share a road.');
     join(a,b,'route.'+i,water||abrupt?'bridge':'road',why,a.name+' — '+b.name);
   }
   if(s.sites.length>2&&!nearby&&(dual||plan?.bypass||!plan)){
     const a=dual?start:s.sites[0],b=dual?end:s.sites.at(-1);
     const x=s.sites.indexOf(a),y=s.sites.indexOf(b);
     const chain=routes.slice(Math.min(x,y),Math.max(x,y)).map(l=>l.id);
     if(y<x)chain.reverse();
     const rim=join(a,b,'bypass','pass',tr('Пройти вдоль внешнего края, не входя в промежуточную застройку.','Skirt the occupied plots on the outer ledge.'),tr('Обходной уступ','Outer ledge'),{tier:'rim'});
     if(dual)paths=[chain,[rim]];
   }
 }else if(plan?.approaches===2){
   paths=independent(s.links,start.id,end.id);
 }
 if(s.actions===undefined){
   s.actions=[];
   function add(site,from,id,kind,anchor,name,hint,reward,reason,requires=[],options={}){
     const h=site.history.filter(h=>dates.indexOf(h.from)<=dates.indexOf(from)).at(-1);
     const author=h?.patron||h?.culture||s.phases.find(p=>p.id===from)?.culture;
     const when=dates.indexOf(from);
     const prerequisites=requires.map(key=>dates.indexOf(s.actions.find(a=>a.id===key)?.from));
     if(options.item)prerequisites.push(dates.indexOf(s.items.find(o=>o.id===options.item).history.at(-1).from));
     from=dates[Math.max(when,...prerequisites)];
     const part={id,site:site.id,from,anchor,kind,name,hint,reward,reason,requires,
       notes:tr('Предложено по устройству места.','Suggested from site use.'),...options};
     if(!options.item&&author&&!options.maker&&s.cultures.some(c=>c.id===author))part.maker=author;
     s.actions.push(part);
     decisions.push({kind,id,site:site.id,from,owner:author,anchor,why:reason,hint,effect:reward,requires});
     return id;
   }
   const locks={};
   for(const z of s.sites){
     const grants=[];
     for(const h of z.history){
       if(h.needs?.includes('locked')&&!h.access)h.access='key';
       const kind=['key','permit'].includes(h.access)?h.access:null;
       const prev=grants.at(-1);
       if(prev&&!prev.until&&prev.kind===kind)continue;
       if(prev&&!prev.until)prev.until=h.from;
       if(kind)grants.push({kind,h});
     }
     for(const {kind,h,until} of grants){
       const suffix=until?'.'+h.from:'';
       const a=add(z,h.from,z.id+'.credential'+suffix,kind,'square',tr('Знак допуска','Entry token'),
         tr('На плите перед входом тот же узор, что и на запоре.','The entry stone carries the same sign as the lock.'),
         tr('Теперь вход открыт в обе стороны.','The threshold now opens both ways.'),h.reason||z.purpose,[],{permanent:true,...(until?{until}:{})});
       if(!until){locks[z.id]=[a];staged.push(a)}
     }
   }
   if(!plan){
     for(const [i,z] of s.sites.entries()){
       const h=current(z);if(!h)continue;
       const birth=s.meaning?z.history[0]:h;
       const evidence=s.accounts?.find(x=>x.kind==='fact'&&x.from===birth.from);
       const reason=birth.reason||z.purpose,impact=L.programs[birth.purpose]?.impact;
       const slot=s.meaning?s.sites.filter(t=>!t.attachment).indexOf(z):i;
       const traced=add(z,birth.from,'survey.'+(slot<0?z.id:slot),'trace','square',tr('След у входа · ','Trace at the entrance · ')+birth.name,
         tr('Осмотрите знак на краю входной плиты.','Examine the mark on the arrival slab.'),
         evidence?.text||tr((impact||'Место помнит прежнюю службу')+'. '+reason,reason),reason);
       if(h.needs?.includes('secret'))secret(z,h,[traced,...(locks[z.id]||[])]);
     }
   }else{
     const h=current(start),goal=current(end);
     const evidence=(s.items||[]).filter(o=>o.history.at(-1).site===start.id&&o.history.at(-1).slot!=='square')
       .sort((a,b)=>value(b)-value(a))[0];
     function value(o){
       const h=o.history.at(-1);return Number(h.slot==='inner')*6+Number(!!h.repair)*3+o.history.length;
     }
     const changed=start.history.length>1,procession=h.belief==='procession';
     const exterior=[h.type,h.prefer].filter(id=>id&&L.briefs[id]).some(id=>L.briefs[id].unit==='land');
     const branch=isInside(h)&&!exterior&&!modes(start.history).roof&&(!h.access||h.access==='public')&&!h.rights&&start!==end;
     if(evidence&&plan.discover!==false){
       const cur=evidence.history.at(-1);
       staged.push(add(start,h.from,start.id+'_trace','trace',cur.slot,evidence.name,
         tr('Осмотрите след прежнего владельца.','Look for the former owner’s mark.'),cur.reason,h.reason||start.purpose,
         locks[start.id]||[],{item:evidence.id}));
     }
     if(branch&&(plan.shortcut??(changed||procession))){
       staged.push(add(start,h.from,'unbar','latch','service',tr('Открыть служебную калитку','Unbar the service gate'),
         tr('Одинаковая задвижка видна со стороны службы.','The bolt can be reached from the service side.'),
         tr('Короткий выход во двор остаётся открыт.','A shorter way back to the yard stays open.'),h.reason||start.purpose,[],{permanent:true}));
     }
     if(branch&&(plan.discover??(changed||!!evidence||h.needs?.includes('secret'))))secret(start,h,[]);
     for(const z of s.sites){
       const record=current(z);
       if(record.needs?.includes('secret')&&!s.actions.some(a=>a.kind==='secret'&&a.site===z.id)&&plan.discover!==false)
         secret(z,record,locks[z.id]||[]);
     }
     const via=plan.order||[];
     const required=[];
     for(const place of via){
       const z=s.sites.find(v=>v.id===place),h=current(z);
       const id=add(z,h.from,'witness.'+z.id,'trace',h.use==='stewardship'?'heart':'square',z.name,tr('Изучите знак перед входом.','Read the sign before entering.'),h.reason||z.purpose,
          plan.reason,[...required.slice(-1),...(locks[z.id]||[])]);required.push(id);staged.push(id);
     }
     required.push(...locks[end.id]||[]);
     let target;
     if(plan.objective==='restoreFlow'){
       check(goal.status==='flooded'&&isInside(goal),end.id,'Для осушения нужен доступный затопленный ярус');
       const drain=add(end,goal.from,'sluice','drain','landing',tr('Отвести воду','Drain the gallery'),
        tr('На сухом повороте слышна вода. На стене осталась граница затопления.','A wet line ends by the dry landing.'),
        tr('Вода ушла. Открыт спуск к впуску.','The water recedes and exposes the descent.'),goal.reason||plan.reason,required,{permanent:true});
       staged.push(drain);
       if(plan.discover!==false)staged.push(add(end,goal.from,end.id+'_trace','trace','spill',tr('Старая ватерлиния','Old high-water line'),
         tr('За поворотом осталась полоса солей.','Mineral deposits mark the bend.'),goal.reason||end.purpose,plan.reason,[drain],{hidden:true}));
       target=add(end,goal.from,'valve','inlet','valve',plan.name,tr('Следуйте от сухой площадки вдоль желоба.','Follow the exposed channel.'),
         tr('Нижний впуск подаёт воду к приёмнику.','Water now reaches the receiving basin.'),plan.reason,[drain],{permanent:true,receiver:start.id});
     }else{
       const inside=plan.objective==='relic';
       const object=plan.item&&s.items.find(i=>i.id===plan.item);
       if(object)check(object.history.at(-1).site===end.id,object.id,'Реликвия находится в другом месте');
       target=add(end,goal.from,'goal',inside?'relic':'trace',object?.history.at(-1).slot||(inside?'inner':'square'),plan.name,
        inside?tr('За последним порогом виден след хранителей.','Look beyond the last threshold.'):tr('Изучите знак у входа.','Inspect the evidence at the entrance.'),
        goal.reason||end.purpose,plan.reason,required,object?{item:object.id}:{});
     }
     staged.push(target);
     const main=new Set();
     const include=id=>{if(main.has(id))return;const a=s.actions.find(x=>x.id===id);for(const j of a.requires)include(j);main.add(id)};
     include(target);
     const trials=paths.map((p,i)=>({via:p[0],closed:paths[1-i][0],path:p,
       actions:i?[...main]:[...new Set(staged)],name:s.links.find(l=>l.id===p[0]).name}));
     s.mission??={name:plan.name,goal:target,reason:plan.reason,return:plan.return??true,trials};
   }
   function secret(z,h,requires){
     const source=h.reason||z.purpose,first=z.history[0],id=z===start?'seam':z.id+'.seam';
     staged.push(add(z,h.from,id,'secret','side',tr('Нарушенный шов','Displaced joint'),
      tr('Полоса заклёпок обрывается у боковой стены.','A line of rivets stops at the side wall.'),
      tr('Открыта ниша за стеной.','The wall reveals a recess.'),source,requires,{permanent:true}));
     staged.push(add(z,h.from,z===start?'chest':z.id+'.chest','chest','side',tr('Тайник хранителей','Custodian’s cache'),
       tr('Посмотрите за отведённой плитой.','Look behind the displaced slab.'),
       tr('Сохранившийся знак · ','Surviving sign · ')+first.name,source,[id],{hidden:true}));
   }
 }
 require('./route-planner').prepare(s,auto);
 return {source:s,decisions};
}
module.exports={complete,validate,independent};
