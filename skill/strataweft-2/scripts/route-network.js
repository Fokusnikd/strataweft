'use strict';
const {move,sample,round}=require('./core');
const {arc,box,road}=require('./route-space');
const {xy}=require('./space');
const {Field}=require('./motion');
// Search a free frontage. Intersections with reserved roads, trees, people or
// masonry are tested against the already surveyed world, in both directions.
function approaches(sc,z,seed){
 const a=sc.nodes[z.id+'.square'].at,site=sc.sites.find(s=>s.id===z.id),[x,y,h]=site.entry;
 const rim=sc.links.filter(t=>t.tier==='rim').flatMap(t=>t.path.slice(4,-4));
 const end=Math.max(site.bounds[3]+11,...rim.map(t=>t[1]+7),...sc.terrain.filter(t=>t.p[0]<x+14&&t.p[0]+t.cols*t.step>x-14).map(t=>t.p[1]+t.rows*t.step+3));
 const front=new Field(sc),frames=[];
 const dir=sample(seed,'side',z.id)<.5?1:-1;
 for(const shift of [0,2.4,-2.4,4.3,-4.3,6.2,-6.2,8,-8,10,-10,11.6,-11.6]){
   const offset=dir*shift;
   const side=sample(seed,z.id,'orientation')-.5,angle=Math.PI/2+side*.31;
   const u=[Math.cos(angle),Math.sin(angle)],sign=sample(seed,z.id,'hand')>.5?1:-1;
   const v=[-u[1]*sign,u[0]*sign];
   const p=[x+offset*.36,end,round(h+.62+sample(seed,z.id,'landing')*1.34)];
   const bypass=[];
   if(rim.length){
     // The spine may curve around intermediate sites several storeys above
     // or below this landing. Measure the span, including its shoulders.
     const close=[];
     for(const [i,b] of rim.entries()){
       if(!i)continue;
       const a=rim[i-1], steps=Math.ceil(xy(a,b)/.55);
       for(let j=0;j<=steps;j++){
         const t=a.map((v,k)=>v+(b[k]-v)*j/steps);
         if(Math.abs(t[0]-x-offset)<4.5)close.push(t);
       }
     }
     if(close.length){
       const near=Math.max(y+21,Math.min(...close.map(t=>t[1]))-4.4);
       const far=Math.max(near+3,Math.max(...close.map(t=>t[1]))+4.4);
       const lowest=Math.min(...close.map(t=>t[2])),highest=Math.max(...close.map(t=>t[2]));
       const terrace=sc.terrain.some(t=>t.owner.startsWith('shelf:')&&t.owner.endsWith('.'+z.id));
       const level=lowest>h+4.5&&!terrace?h+1.75:Math.max(h+2.35,highest+2.62);
       p[1]=Math.max(p[1],far+Math.abs(level-p[2])*2.15+4);
       bypass.push([x+offset,near,level],[x+offset,far,level]);
     }
   }
   const path=[a,[x+offset,y+5.8,h+.10],[x+offset,y+9.8,h+.095],[x+offset,y+16.6,h+1.51],...bypass.filter(t=>p[1]>t[1]+3.5),p];
   const clear=path.slice(1).every((q,i)=>{
     const b=path[i],n=Math.ceil(xy(b,q)/.12);
     for(let k=1;k<n;k++){
       const at=b.map((v,j)=>v+(q[j]-v)*k/n);
       if(front.collision(at[0],at[1],at[2]+.125,1.35,.3))return false;
     }
     return true;
   });
   if(clear)frames.push({p,u,v,sign,angle,path});
 }
 return frames;
}
function arrival(d){
 const g=d.g,{path}=d.frame;
 const p=d.pointNode('street',path[0],d.z.name);
 road(g,d.owner,path,1.72,d.deck,{},path.map((v,i)=>i+1===path.length?1.92:1));
 arc(g,p,'in',{id:'arrival',owner:d.owner,via:path.slice(1,-1),reverse:true});
 // The walking surface has no inferred terrain underneath. Carry the ramp on
 // piers and stop the bank under the district well below the crossing.
 const a=path.at(-2),b=path.at(-1);
 for(let i=1;i<xy(a,b)/4;i++){
   const t=i*4/xy(a,b),p=a.map((v,j)=>v+(b[j]-v)*t);
   box(g,d.owner,move(p,0,0,-5.9),[.48,.48,5.6],d.mat);
 }
}
function arch(d,x,y,z=0,w=3.1,mat=d.mat,open=true){
 for(const s of [-1,1]){
   d.block(x,y+s*w/2,z-.36,.62,.5,3.46,mat,{physics:'solid'});
   d.block(x,y+s*w/2,z+2.6,.88,.74,.28,'brass');
 }
 d.block(x,y,z+2.9,.86,w+.83,.52,mat,{physics:'solid'});
 if(!open)d.block(x,y,z,.32,w,3,'gate',{physics:'barrier'});
}
function network(d){
 const k=d.useSlot('junction'), {tr,g}=d;
 d.node('in',0,0,0,tr('Развилка','Fork'),1.75,d.mat);
 d.node('out',24,0,0,tr('Общая цель','Shared destination'),1.85,d.mat);
 for(const [i,x,y,ru,en] of [['a',3,-7,'Рабочая тропа','Work trail'],['b',21,-7,'Дальний край','Far side'],
     ['c',3,7,'Парадный подход','Public approach'],['d',21,7,'Двор','Yard']])d.node(i,x,y,0,tr(ru,en),1.47);
 const l=k==='common-control'||k==='substitute'||k==='serial-boundary';
 let dest='out';
 if(l){
   dest=d.node('merge',21,0,0,tr('Последний рубеж','Final threshold'),1.08);
   if(k==='common-control')d.take('in','shared', 'Проверить общую подачу','Restore common supply');
   if(k==='substitute'){
     d.take('a','shared','Восстановить привод','Repair the drive');
     d.take('c','shared','Попросить дежурного','Call the keeper');
   }
   if(k==='serial-boundary'){
     d.take('in','outer','Войти по знаку','Use the outer seal');
     d.take('merge','shared','Снять внутреннюю печать','Undo inner seal',{need:['outer']});
   }
   d.gate('merge','out','shared');
 }
 if(k==='serial-boundary'){
   d.gate('in','a','outer');d.gate('in','c','outer');
 }else if(k==='bypass'){
   d.go('in','a',{via:[[.5,-4.55,.83]]});
   d.take('in','release','Разобрать преграду','Remove the barrier');
   d.gate('in','c','release',{block:{mat:'stone'}});
 }else{
   d.go('in','c',{via:[[.62,4,.31]],mat:'paving',w:2.45});
   if(k==='hub'){
     d.node('west',-1,-4,1.05,tr('Наблюдательный пост','Lookout'));
     d.go('in','west');d.go('west','a');
     d.block(-1,-4,1.01,2.95,2.93,.04,'rug');
     d.marker('west','watch',[-1,-4,1.16]);
   }else d.go('in','a',{via:[[1.72,-3.63,-.48]]});
 }
 // Both arrivals are physical, and a common control is retained as such.
 d.go('b',dest,{via:[[21.44,-3.9,k==='converge'?1.14:.42]],w:1.68});
 d.go('d',dest,{via:[[21.73,3.84,0]],w:2.23,mat:'paving'});
 if(k==='multi-entry'){
   arch(d,19.91,7);arch(d,20.31,-7);
   d.block(22.46,7,0,.33,3.3,2.52,d.mat,{physics:'solid'});
   d.block(22.46,-7,0,.33,3.3,2.52,'timber',{physics:'solid'});
   g.labels.b=tr('Приём поставок','Receiving');g.labels.d=tr('Приёмная','Reception');
 }
 if(k==='connector'){
   // Cross the middle route on a separate raised deck with two stair flights.
   d.go('a','c',{via:[[5.92,-1.6,2.64],[5.92,1.6,2.64]],mat:'copper',w:1.45});
 }
 if(k==='converge'){
   d.post(24,1.35,-.15,3.6,d.mat,.64);d.block(24,1.35,3.54,.85,.85,.45,'light');
 }
 d.useSlot('street');
 arrival(d);
}
function returning(d){
 const k=d.useSlot('exit'),g=d.g,tr=d.tr;
 if(!k)return;
 const unlock=(key='home')=>d.take('out',key,'Отодвинуть засов с дальней стороны','Draw far-side bolt');
 const shortcut=(key='home')=>d.gate('in','out',key,{block:{t:.19},w:1.55});
 switch(k){
 case 'latch':unlock();shortcut();break;
 case 'inside-key':
   d.take('out','tool','Взять внутренний ключ','Collect inner key');
   d.take('d','home','Открыть наружную створку','Unlock the outer leaf',{need:['tool']});
   shortcut();break;
 case 'deferred-door':
   d.take('b','seal','Взять дальнюю печать','Collect distant seal');
   d.take('out','home','Поставить печать','Insert seal',{need:['seal']});shortcut();
   for(const x of [2,20])d.block(x,.75,.12,.51,.23,1.26,'gold');
   break;
 case 'nested-loop':
   d.node('spur',11,0,0,tr('Внутренний двор','Inner yard'));
   d.go('d','spur',{via:[[15,4,.5]]});
   d.take('spur','local','Открыть двор','Unbar yard');
   d.gate('in','spur','local');
   d.take('out','home','Соединить две петли','Join the loops',{need:['local']});
   d.gate('spur','out','home');break;
 case 'lift-loop':
   d.node('shaft.top',15.6,0,3.4,tr('Верхняя площадка','Upper stop'));
   d.node('shaft.low',17.96,0,0,tr('Нижняя площадка','Lower stop'));
   d.go('in','shaft.top',{via:[[5,0,1.05],[11,0,2.8]]});
   d.go('out','shaft.low');
   d.take('shaft.low','home','Подать кабину с нижней площадки','Call the cage from the lower stop');
   d.ride('shaft.low','shaft.top',{need:['home'],set:['up'],back:{set:[],clear:['up']}});
   for(const y of [-1.4,1.4])d.post(16.8,y,-5,4.7,'steel',.25);
   for(const [x,z,o] of [[17.96,-.16,{hide:'up'}],[15.6,3.24,{show:'up'}]])d.block(x,0,z,2.16,1.91,.16,'brass',o);
   break;
 case 'layer-loop':
   d.node('below',12,0,-2.25,tr('Старая кладка','Older fabric'));
   d.take('out','home','Открыть нижнюю галерею изнутри','Unbar the lower gallery from inside');
   d.gate('in','below','home',{via:[[4,-.86,-.76],[7,0,-1.74]],mat:'brick',block:{t:.23,mat:'iron'}});
   d.go('below','out',{via:[[15,.54,-2.01],[18.68,0,-.84]],mat:'brick'});
   for(const x of [9,12,15])arch(d,x,0,-2.28,3.86,'brick');
   break;
 case 'round-trip':
   d.take('out','parcel','Забрать ношу','Collect parcel');g.cargo='parcel';
   d.take('in','delivered','Сдать ношу','Deliver parcel',{need:['parcel'],clear:['parcel']});
   (g.required??=[]).push('delivered');
   d.gate('in','out','parcel',{w:2.38});break;
 case 'earned-exit':
   d.take('out','home','Завершить работу и открыть выход','Finish task and open the exit');
   d.gate('in','out','home',{block:{t:.77},mat:'teal'});break;
 case 'exit-choice':
   d.go('out','in',{via:[[17,-2.75,1.29],[8,-2.67,1.84]],w:1.4,reverse:false,not:['stay'],set:['leave'],label:tr('Уйти по гребню','Leave by ridge')});
   d.go('out','in',{via:[[17,2.75,-1.47],[8,2.67,-.81]],w:1.4,reverse:false,not:['leave'],set:['stay'],label:tr('Увести жителей понизу','Lead residents below')});
   break;
 default:throw Error('Unknown return '+k);
 }
}
module.exports={network,returning,arch,approaches};
