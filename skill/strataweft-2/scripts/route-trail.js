'use strict';
const {arch}=require('./route-network');
const {move}=require('./core');
const {box}=require('./route-space');
function trail(d){
 const k=d.useSlot('terrain'),{g,tr}=d;
 const a='a',b='b',y=-7;
 const node=(key,x,h=0,ru='',en='',off=0,r=1.14)=>d.node(key,x,y+off,h,tr(ru,en),r);
 const ends=(x,z,x2,z2,r=1.14)=>{
   node('first',x,z,'Ближняя опора','Launch',0,r);
   node('last',x2,z2,'Дальний край','Landing',0,r);
   d.go(a,'first');d.go('last',b);
 };
 const loft=(h,w=1.8,mat='oak')=>{
   ends(9,h,15,h);d.go('first','last',{w,mat});
 };
 const rails=(x0,x1,h,r=1)=>{
   for(const j of [-r,r]){
     for(const x of [x0,x1])d.post(x,y+j,h-.28,h+.66,'iron',.11);
     d.block((x0+x1)/2,y+j,h+.61,x1-x0,.1,.1,'brass');
   }
 };
 const climb=(x,z,x2,h,opts={})=>{
   ends(x,z,x2,h,[1,1.06]);
   d.edge('first','last',{kind:'climb',rail:Math.abs(h-z)+.31,reverse:true,...opts});
   for(const s of [-.73,.73]){
     d.post((x+x2)/2,y+s,Math.min(h,z)-.36,Math.max(h,z)+.51,'iron',.13);
   }
   for(let i=Math.min(h,z);i<Math.max(h,z);i+=.36)d.block((x+x2)/2,y,i,.13,1.55,.09,'oak');
 };
 const drop=(from,to,opt={})=>{
   const [x,l,h]=d.local[from];
   d.edge(from,to,{kind:'drop',via:[d.point(x+1.01,l,h)],...opt});
 };
 const waist=[1.01,1.17];
 const lip=(h=2.38,low=0,x=10,distance=2.6)=>ends(x,h,x+distance,low,waist);
 const hazard=(x,l,h,opts={})=>d.block(x,y,h,l,2.16,.05,'red',opts);
 const marked=(x,h=0)=>{for(const s of [-1,1])d.block(x,y+s*.93,h,.33,.29,.69,'red')};
 switch(k){
 case null:
    d.go(a,b,{via:[[7,-9,.74],[13,-10,1.48],[17,-9,.92]],mat:'gravel'});break;
 case 'through-house':
    ends(7,.18,17,.18);d.go('first','last',{w:3.6,mat:'paving'});
    arch(d,7,y,.18);arch(d,17,y,.18);
    for(const sign of [-1,1]){
      d.block(12,y+sign*2,.18,10,.31,3.54,d.mat,{physics:'solid'});
      d.block(sign>0?9:15,y+sign*1.4,.18,1.48,.58,.8,'timber');
    }
    d.block(12,y,3.71,11,4.83,.41,'tile',{physics:'solid',layer:'roof'});break;
 case 'back-entry':
   node('rear',12,.23,'Тыльная площадь','Back square',-5,2.15);
   d.go(a,'rear',{via:[[6,-11,.92]]});d.go('rear',b,{via:[[17,-11,.29]]});arch(d,16,-11,.18,3.45,'timber');break;
 case 'service':
   ends(6,.05,17,.05);
   d.take('first','wrench','Взять съёмную рукоять','Collect detachable handle');
   d.take('first','work','Подать настил','Unfold deck',{need:['wrench']});
   d.go('first','last',{need:['work'],w:1.51,mat:'steel',style:{show:'work'}});
   for(const x of [6,17])d.block(x,y-1.31,0,1.5,1.1,1.61,'iron',{physics:'solid'});
   break;
 case 'window':
   loft(2.75);arch(d,10.67,y,2.75,2.21);
   d.block(10.67,y,2.75,.37,2.45,.14,'brass',{physics:'floor'});
   d.block(13.31,y,4.69,4.64,3.73,.22,'slate',{physics:'solid',layer:'roof'});
   g.labels.last=tr('Внутренняя площадка','Inside landing');break;
 case 'roof-chain':
   ends(8,2.12,16,2.12);
   node('ridge',12,2.64,'Конёк','Ridge',-.96);
   for(const [a1,a2] of [['first','ridge'],['ridge','last']])d.go(a1,a2,{mat:'tile',w:1.52});
   for(const [x,j,h] of [[8,y,2.12],[12,y-.96,2.64],[16,y,2.12]])d.block(x,j,-4,2.37,3.8,h+3.74,'plaster');
   break;
 case 'catwalk':
   ends(9,2.37,15,2.37);d.go('first','last',{w:1.11,mat:'iron'});
   rails(9,15,2.37,.56);arch(d,12,y,1.21,3.61,'steel');
   break;
 case 'underside':
   ends(8,-1.86,16,-1.86);d.go('first','last',{via:[[12,-7.7,-1.86]],w:1.34});
   d.block(12,-7,.13,8.6,4.6,.42,d.mat,{physics:'solid'});
   d.take('first','plate','Осмотреть нижнюю опору','Read the lower footing');
   break;
 case 'vertical-pocket':
   node('rim',12,1.18,'Борт','Rim');
   d.go(a,'rim');d.go('rim',b);
   node('pocket',12,-1.12,'Схрон','Stash',-5);
   d.go('rim','pocket',{w:1.22});d.take('pocket','keepsake','Забрать находку','Collect keepsake');break;
 case 'small-access':
   ends(8,0,16,0);
   d.go('first','last',{kind:'shrink',need:['skill.shrink'],w:1.28});
   d.block(12,y,.55,3.8,2.31,2.13,d.mat,{physics:'solid'});break;
 case 'tiers':
   loft(2.42,2.25);d.take('first','order','Взять заказ','Collect order');d.take('last','dispatch','Передать заказ','Dispatch order',{need:['order']});
   d.block(12,y,.18,4,3.81,.31,'stone');g.labels.first=tr('Приём заказов','Orders');g.labels.last=tr('Отправка','Dispatch');break;
 case 'over-under':
   loft(2.45);
   node('north',12,0,'Ближняя пристань','Near pier',-3.73);
   node('south',12,0,'Дальний причал','Far pier',3.17);
   d.go('north','south',{w:1.57});d.go(a,'north',{via:[[5,-10.73,0]]});d.go('south',b,{via:[[19,-3.83,0]]});break;
 case 'parallel-height':
   loft(2.71);d.go(a,b,{via:[[7,-11,-.5],[16,-11,-.5]],mat:'brick',w:1.26});break;
 case 'mid-exit':
   ends(7,0,13,3.54);node('mid',10,1.77,'Средняя остановка','Middle stop');
   d.ride('first','mid');d.ride('mid','last');
   node('midbay',10,1.77,'Боковой выход','Side exit',-4.5);d.go('mid','midbay');
   d.go('midbay',b,{via:[[18,-11.5,.73]]});break;
 case 'climb-line':
   climb(10,0,12.45,3.22);break;
 case 'chimney':
   climb(10,-1.75,12.45,2.35);
   for(const j of [-1.25,1.25])d.block(11.25,y+j,-4,4.6,.37,7.6,'brick',{physics:'solid'});break;
 case 'climb-around':
   loft(2.9,2.36,'oak');d.block(12,y,-4,3.75,4,6.59,'timber',{physics:'solid'});
   d.block(12,y,-.06,.2,7.2,2.16,'gate',{physics:'barrier'});break;
 case 'perch':
   node('perch',10,2.45,'Смотровой уступ','Lookout',-1.4,1.76);d.go(a,'perch');d.go('perch',b,{via:[[16,-7,1.01]]});
   d.marker('perch','view',[10,y-1.4,3.18],{target:'b'});break;
 case 'reverse-goal':
   node('turn',1,-1.57,'Начало подъёма','Ascent',-5.15);
   d.go(a,'turn');d.go('turn',b,{via:[[10,-12,1.62],[16,-10.5,1.4]]});
   d.post(21,-8.17,0,2.8,'brass',.38);break;
 case 'dual-descent':
   lip(2.6);drop('first','last');
   d.go('first','last',{via:[[10,-11.52,1.41],[16,-11.52,.44]],mat:'stone'});break;
 case 'drop-cover':
   ends(9,2.9,15,-1.05,waist);node('shelf',12,.87,'Промежуточный уступ','Rest ledge',0,waist);
   drop('first','shelf');drop('shelf','last');break;
 case 'drop-after':
   lip(1.77,-1.22);drop('first','last');
   arch(d,14.51,y,-1.08,3.65,'brick');break;
 case 'below-edge':
   lip(1.64,-.85);drop('first','last');
   d.marker('first','edge',[10.87,y-.6,1.73],{target:'last'});rails(12.6,14,-.75,1.14);break;
 case 'catch-fall':
   lip(3,-1.72,10,4.52);
   d.block(12,-7.95,2.4,.54,.58,.44,'brass');
   drop('first','last',{kind:'grapple',need:['skill.grapple'],hook:d.point(12,-7.95,2.4)});break;
 case 'safe-fall':
   lip(3.2,-2.6,10,3.08);drop('first','last',{cushion:true});
   d.block(13.08,y,-2.65,2.45,2.84,.07,d.ctx.pool?'water':'reed');break;
 case 'split-slide':
   ends(9,3.18,16,-.5);
   for(const s of [-1,1])d.go('first','last',{kind:'slide',via:[[12,y+2.83*s,1.74],[14,y+2.51*s,.57]],steer:2.83*s,reverse:false,mat:s>0?'copper':'zinc',set:[s>0?'east':'west'],clear:[s>0?'west':'east']});
   break;
 case 'release-floor':
   lip(2.05,-1.17);
   d.take('first','trap','Открыть люк','Open the trapdoor');drop('first','last',{need:['trap']});
   d.block(11.93,y,1.83,1.8,2.42,.22,'timber',{hide:'trap',physics:'floor'});break;
 case 'early-entry':{
   const skill=d.ctx['skill.jump2']?'jump2':d.ctx['skill.dash']?'dash':'hover';
   if(skill!=='hover')d.gap('early',a,b,skill);
   else {ends(9,0,15,0);d.edge('first','last',{kind:'hover',need:['skill.hover']})}
   d.take(b,'firstVisit','Снять копию старой печати','Copy the old seal');break;
 }
 case 'commit':
   lip(2.72,-.48);drop('first','last',{set:['fallen'],not:['fallen']});
   d.block(11.67,y,1.75,.62,2.42,1.6,'rock',{show:'fallen',physics:'barrier'});break;
 case 'deploy-anchor':
   ends(9,.37,15,.37);
   d.take(a,'kit','Забрать балки','Pick up timbers');
   d.take('first','planks','Уложить балки','Lay the timbers',{need:['kit']});
   d.go('first','last',{need:['planks'],style:{show:'planks'},w:1.43,mat:'oak'});break;
 case 'reach-chain':
   d.gap('series',a,b,d.ctx['skill.jump3']&&d.ctx['skill.dash2']?'doubleChain':'chain');break;
 case 'moving-step':
   ends(7,.28,17,.28);d.ride('first','last',{set:['sent'],back:{clear:['sent'],set:[]}});
   d.block(12,y,-.32,11,.39,.27,'iron');
   for(const [x,o] of [[7.85,{hide:'sent'}],[16.15,{show:'sent'}]])d.block(x,y,0,2.37,2.42,.28,'brass',o);
   break;
 case 'flight':{
   const fly=d.ctx['skill.flight'];
   ends(9,0,15,0);
   d.edge('first','last',{kind:fly?'fly':'hover',reverse:true,need:[fly?'skill.flight':'skill.hover'],
     via:[d.point(11,y-1.34,fly?2.8:.21),d.point(13,y-1.34,fly?2.8:.21)]});
   d.block(12,y,-4,.64,1.23,5.47,'cliff',{physics:'solid'});break;
 }
 case 'submerge':{
   ends(7,0,17,0);
   const v=[d.point(9,y,-1.8),d.point(15,y,-1.8)],u=[d.point(7,y-2,-2.65),d.point(17,y+2,.32),...v];
   const volume=[Math.min,Math.max].map(fn=>[0,1,2].map(i=>fn(...u.map(q=>q[i]))));
   d.edge('first','last',{kind:'swim',need:['skill.swim'],via:v,air:15,volume,reverse:true});
   d.block(12,y,-2.72,10,3.88,2.62,'water',{physics:'water'});
   d.block(12,y,-.42,3.21,4.12,2.06,'stone',{physics:'solid'});break;
 }
 case 'support-gate':
   ends(8,0,16,0);
   d.take(a,'pack','Найти защиту','Find the suit');
   d.take('first','shod','Надеть подошвы','Equip protective soles',{need:['pack']});
   d.go('first','last',{need:['shod'],style:{show:'shod'},mat:'glass'});break;
 case 'exposure':
   ends(6,.25,18,.25);d.go('first','last',{exposure:13,mat:'red'});
   d.go('first','last',{via:[[9,-11,1.5],[15,-11,1.5]],mat:'stone'});
   d.block(12,-9.53,-.18,6,.33,3.23,'stone',{physics:'solid'});marked(6,.25);break;
 case 'refuge':
   node('safe',12,.18,'Передышка','Refuge',0,1.65);
   for(const [u,v,x] of [[a,'safe',7.5],['safe',b,16.5]]){
     d.go(u,v,{exposure:10.8,mat:'copper'});hazard(x,4,.13);
   }
   d.block(12,y,2.81,3.4,3.42,.2,'tile',{physics:'solid',layer:'roof'});
   d.edge('safe','safe',{kind:'rest',seconds:4,set:['rested'],not:['rested']});break;
 case 'remedy':
   d.take(a,'filter','Надеть местный фильтр','Fit a local filter');
   d.go(a,b,{need:['filter'],exposure:11,protectedBy:'filter',mat:'copper'});
   marked(5);hazard(12,8,.01);break;
 case 'exposed-return':
   ends(7,.25,17,.25);
   d.go('first','last',{via:[[11,-11,.66],[15,-11,.59]],exposure:17});
   arch(d,6.17,y,.23);arch(d,17.53,y,.14);
   d.take('last','trip','Отпереть ставни снаружи','Unbar the shutters outside');
   d.gate('first','last','trip');break;
 default:throw Error('Unknown terrain '+k);
 }
}
module.exports={trail};
