'use strict';
const {sample,check}=require('./core');
const contacts=[
 ['worship','burial',8,'Путь поминовения','Memorial walk'],
 ['council','knowledge',6,'Решения хранят рядом с местом разбора','Public records near the hearing'],
 ['knowledge','worship',5,'Образцы и тексты при обрядовом центре','Records and teaching near the shrine'],
 ['repair','supply',7,'Короткий путь к обслуживаемому узлу','Service access to the supply works'],
 ['repair','industry',9,'Сменные детали рядом с производством','Spare parts near production'],
 ['industry','transport',8,'Передача крупного груза','Bulk dispatch'],
 ['trade','transport',8,'Короткий путь от разгрузки к обмену','Delivery to the market'],
 ['trade','store',7,'Доставка к прилавкам','Stock to stalls'],
 ['supply','store',5,'Соседние пункты выдачи','Distribution points'],
 ['housing','trade',4,'Повседневный доступ к рынку','Daily market access'],
 ['housing','industry',-4,'Развести тяжёлый труд и жилую улицу','Separate heavy work from housing'],
 ['knowledge','science',6,'Передача наблюдений','Research records'],
 ['work','trade',5,'Путь от верстака до лавки','Bench to shop']
];
function score(a,b,s){
 const x=a.history.at(-1),y=b.history.at(-1),ru=s.language!=='en',axes=[];
 const add=(weight,r,e)=>axes.push({weight,reason:ru?r:e});
 for(const [p,q,n,r,e] of contacts)if(x.purpose===p&&y.purpose===q||x.purpose===q&&y.purpose===p)add(n,r,e);
 if(x.patron&&x.patron===y.patron)add(5,'Общий заказчик','Shared sponsor');
 if(x.mandate&&x.mandate===y.mandate)add(4,'Общий договор','Shared charter');
 if(x.myth&&x.myth===y.myth)add(3,'Один рассказ','Common narrative');
 if(x.belief&&x.belief!=='none'&&x.belief===y.belief)add(3,'Общий обряд','Shared rite');
 if(x.from===y.from)add(1,'Время совместного использования','Same active period');
 if(a.region===b.region)add(2,'Один край','Same region');
 if(Math.abs(a.height-b.height)>5)add(-3,'Цена перепада высоты','Cost of the climb');
 return {site:b.id,score:axes.reduce((n,t)=>n+t.weight,0),axes,lot:sample(s.seed,a.id,b.id,'adjacent')};
}
function order(s,decisions){
 if(s.spacing)check(['listed','related'].includes(s.spacing),'spacing','Выберите listed или related');
 if(s.links!==undefined||s.sites.length<3||s.spacing==='listed'||s.sites.some(z=>z.entry)||
    s.items?.some(i=>i.history.some(h=>h.at))||Object.values(s.overrides?.items||{}).some(i=>i.at))return;
 const start=s.player?.start,goal=s.journey?.destination,via=s.journey?.order||[];
 const origin=s.sites.find(z=>z.id===start);
 if(!origin)return;
 const pending=new Set(s.sites);pending.delete(origin);
 const placed=[origin];
 while(pending.size){
   const previous=placed.at(-1);
   const next=via.find(k=>[...pending].some(z=>z.id===k));
   const ranked=[...pending].filter(z=>(pending.size===1||z.id!==goal)&&(!via.includes(z.id)||z.id===next))
     .map(z=>score(previous,z,s)).sort((a,b)=>b.score-a.score||a.lot-b.lot);
   check(ranked.length,'journey','Противоречивый порядок посещений');
   const hit=ranked[0],site=s.sites.find(z=>z.id===hit.site);
   const why=hit.axes.map(x=>x.reason).join(' · ')||(s.language==='en'?'Seed among equal neighbours':'Равноценные соседи, выбран вариант по зерну');
   decisions.push({kind:'neighbour',after:previous.id,site:hit.site,why,score:hit.score,options:ranked});
   placed.push(site);pending.delete(site);
 }
 s.sites=placed;
}
module.exports={order,score,contacts};
