'use strict';
const {check,move,round}=require('./core');
const {frame}=require('./rooms');
const roles=['entry','heart','service','inner','side'];
// Two parallel shafts have no doorway between them. The only common floor
// crosses their heads at the rear. The descent is open through the upper deck.
function climb(E,english){
 const {B,r,k,b,ext,stats,p,w,d,t}=E,choice=E.resolution,mode=choice.actual;
 const roof=round(Math.min(3.9,Math.max(2.85,(d-5.72)*.53)));
 const x=w/2,X=x-1.43,wall=x-2.92,cross=d-1.68,start=1.05,end=3.78;
 const inside=E.part('interior','Помещения под верхним двором','interior',E.at(0,d*.5),choice.why,b);
 const base=E.part('lowerFloor','Нижний зал','level',E.at(0,d*.5),choice.why,inside,{level:0});
 const upper=E.part('upperFloor','Верхний двор','level',E.at(0,d*.5,roof),choice.why,inside,{level:1});
 const variant=mode==='inner'?'Закрытый подъём':mode==='outer'?'Обход по наружному маршу':'Путь по склону';
 const approach=E.part('stair',variant,'stair',E.at(-X,start),choice.why,ext,{origin:choice.origin,properties:{approach:mode,rise:roof}});
 const crossing=E.part('roof','Проход поверх дома','terrace',E.at(0,cross,roof),'Над стеной лежит единственный проход из двора.',upper,{origin:choice.origin});
 const shaft=E.part('hatch','Лестница с кровли','stair',E.at(X,cross,roof),choice.why,upper);
 const s=B.s.entities[b];
 s.access={...choice,ascent:approach,via:crossing,descent:shaft,height:roof};
 s.properties.approach=mode;
 if(r.foundation){
   s.foundation=r.foundation;
   const footing=E.part('footing','Ранний цоколь','fabric',E.at(0,2,.06),'Спуск унаследован вместе с каменным основанием.',base,
    {origin:r.foundation.origin,properties:r.foundation});
   B.box(footing,E.at(0,1.854),wall*2,.14,.28,r.foundation.material);
   for(const j of [-1,1])B.box(footing,E.at(j*wall,1.82),.42,.32,.55,r.foundation.material);
 }
 B.floorAt(ext,E.at(0,d/2),w,d,'paving',.14);
 const lid={layer:'roof',level:1};
 B.floorAt(crossing,E.at(0,(2+d)/2,roof),wall*2,d-2,t.roof,.21,lid);
 for(const j of [-1,1])B.floorAt(crossing,E.at(j*X,cross+.77,roof),2.94,1.82,t.roof,.19,lid);
 B.solid(ext,E.at(0,2),wall*2,.24,roof,t.wall); // no low door
 const hidden=r.actions.some(a=>a.kind==='secret');
 if(hidden)frame(B,ext,E.at(0,d),w,roof+.57,t.wall,'y',1.9);
 else B.solid(ext,E.at(0,d),w,.24,roof+.57,t.wall);
 B.solid(ext,E.at(-wall,(2+d)/2),.24,d-2,roof,t.wall);
 B.solid(ext,E.at(x,(2+d)/2),.24,d-2,roof+.56,t.wall);
 B.solid(ext,E.at(X,2),2.91,.24,roof+.43,t.wall);
 const key=r.actions.find(a=>a.kind==='key'||a.kind==='permit');
 const gated=r.ctx.access&&r.ctx.access!=='public';
 check(!gated||key,k,'Для запертого входа нет способа получить ключ');
 const door=E.part('portal','Порог нижней комнаты','portal',E.at(wall,end),r.ctx.reason||r.family.requires,base,
   {requires:gated?[key.id]:[],properties:{width:1.92,threshold:t.threshold,opening:t.opening}});
 frame(B,door,E.at(wall,end),3.56,roof,t.wall,'x',1.92);
 B.solid(ext,E.at(wall,(5.56+d)/2),.24,d-5.56,roof,t.wall);
 if(gated)B.solid(door,E.at(wall,end),.26,1.97,2.13,'gate',{physics:'barrier',hide:key.id});
 // Preserve the opening in the slab. Keeping a full roof would cut the return walk.
 const foot=E.at(-X,start),top=E.at(-X,cross,roof),lip=E.at(X,cross,roof),toe=E.at(X,end);
 const slope=mode==='slope';
 const tread=mode==='inner'?'oak':slope?'rock':'pale';
 B.path(approach,[foot,top],2.18,tread,{stairs:!slope});
 B.path(shaft,[lip,toe],2,'pale',{stairs:true});
 if(mode==='inner'){
   B.solid(approach,E.at(-x,(2+d)/2),.22,d-2,roof+.9,t.wall);
   frame(B,approach,E.at(-X,1.51),2.92,roof+1,t.wall,'y',2.16);
   B.run(approach,move(foot,0,0,2.61),move(top,0,0,2.61),3.21,.22,t.roof,{layer:'roof'});
 }else{
   for(let u=0;u<9;u++){
     const y=start+(cross-start)*(u+.5)/9,h=Math.max(.018,roof*u/9-.025);
     if(slope)B.drum(approach,E.at(-x+.02,y,-.1),.77,.6,h+.09,'rock',6);
     else B.box(approach,E.at(-X,y),1.94,(cross-start)/9,h,'brick');
   }
 }
 for(const [up,a,c] of [[approach,foot,top],[shaft,toe,lip]]){
   for(let n=0;n<=7;n++){
     const q=n/7,loc=a.map((v,i)=>v+(c[i]-v)*q);
     B.box(up,move(loc,up===shaft?1.06:-1.08),.105,.105,.68,'oak');
   }
   const u=up===shaft?1.06:-1.08;
   B.run(up,move(a,u,0,.73),move(c,u,0,.73),.11,.085,'oak');
 }
 B.solid(crossing,E.at(0,2.2,roof),wall*2,.21,.48,t.wall,lid);
 for(const j of [-1,1])B.solid(crossing,E.at(j*wall,(2+cross-1.31)/2,roof),.18,cross-3.31,.57,'pale',lid);
 // The upper crossing keeps a recognisable line of pale worn stones.
 // A later use of the building leaves the early sponsor's course in place.
 const initial=r.history.find(u=>u.from===choice.origin)||r.history[0],rite=initial.belief==='procession'||initial.purpose==='worship';
 const band=E.part('crest',rite?'Знак прежних хранителей':'Верхняя приёмка','motif',E.at(0,2.08,roof),
   rite?'Знак старого пути встречает подходящих ещё со двора.':'Знак над закрытым фасадом показывает, куда подавали груз.',crossing,
   {origin:initial.from,properties:{emblem:initial.symbol||t.emblem}});
 const lanes=Math.ceil(X*1.7);
 for(let i=0;i<lanes;i++){
   const xx=((i+.5)/lanes*2-1)*X;
   B.box(crossing,E.at(xx,cross+.28,roof+.018),X*2/lanes-.054,1.48,.022,i%3?'pale':'flag',lid);
 }
 for(let i=0;i<8;i++){
   B.box(crossing,E.at(0,3+(cross-4.42)*i/8,roof+.01),wall*2-.36,.052,.019,'metal',lid);
 }
 for(const j of [-1,1]){
   B.box(band,E.at(j*wall*.52,1.8,roof*.1),.39,.45,roof*1.06,r.foundation?.material||'pale');
   B.box(band,E.at(j*wall*.52,1.8,roof+.41),.62,.64,.19,'brass',lid);
   B.drum(band,E.at(j*wall*.52,1.8,roof+.57),.28,.03,rite?.92:.41,t.roof,6,lid);
   B.box(band,E.at(j*wall*.78,1.89,roof*.24),.54,.14,roof*.59,'basalt');
   B.detail(band,E.at(j*wall*.78,1.76,roof*.5),'window',[.39,.09,roof*.49],'glass',{form:'slit',trim:t.lining});
   for(let u=0;u<4;u++)B.drum(band,E.at(j*wall*.96,3+u*(cross-5)/4,roof+.52),.185,.13,.32,'brass',7,lid);
 }
 B.box(band,E.at(0,1.84,roof*.19),wall*.81,.14,roof*.78,t.lining);
 B.detail(band,E.at(0,1.69,roof*.64),rite?'rose':'seal',[1.42,.34,1.44],'gold',{emblem:initial.symbol||t.emblem,trim:t.roof});
 B.box(band,E.at(0,1.69,roof*.9),wall*2+.27,.55,.18,'pale');
 if(rite){
   const shrine=E.part('shrine','Сосуд на обходе','votive',E.at(0,4.6,roof),'Проводя сосуд по кровле, его показывали собравшимся внизу.',crossing,{origin:initial.from});
   for(const [z,lo,hi,h,m] of [[0,1.51,1.31,.26,'pale'],[.26,1.21,.66,.55,t.wall],[.81,.65,1.03,.19,'brass'],[1,.58,1.11,.65,'copper']])
     B.drum(shrine,E.at(0,4.6,roof+z),lo,hi,h,m,10,{...lid,physics:'solid'});
   B.drum(shrine,E.at(0,4.6,roof+1.65),1.1,.99,.09,'gold',10,lid);
 }
 const node=E.stop('approach',foot,approach,E.root,[p,E.at(0,start)]);
 const up=E.stop('up',top,approach,node),sky=E.stop('roof',E.at(0,cross,roof),crossing,up);
 const down=E.stop('lip',lip,shaft,sky),gate=E.stop('entry',toe,door,down);
 B.slot(k,'roof',{owner:crossing,p:E.at(0,cross,roof),node:sky,w:wall*2,d:2.5});
 const by={},out=[];
 const aisle=Math.max(1.43,wall*.55),mid=(end+cross)/2;
 const parts=[[0,end],[0,mid],[-aisle,mid],[0,cross],[aisle,mid]];
 if(r.ctx.belief==='procession'||r.ctx.needs?.includes('procession'))parts[1][1]=mid+.39;
 const ordered=r.ctx.belief==='procession'||r.ctx.needs?.includes('procession');
 const main=[0,1,3],seq=ordered?[0,4,1,3,2]:[0,1,2,4,3];
 // The upper and lower door sequences share a foundation, not a free
 // room graph. Each allowed adjacency cuts an opening in a specific wall.
 const split=(end+mid)/2,rear=(mid+cross)/2,lane=aisle*.48,high=roof-.21;
 const route=E.part('screen',ordered?'Боковой обход перед обетом':'Прямой проход через зал','finish',E.at(0,split),
   ordered?'Только за боковой стойкой открывается вид на реликвию.':'После перемены обряда путь к запасам оставили прямым.',base);
 const gates=new Map();
 function divider(axis,at,start,end,openings){
   const along=axis==='y',position=(u,z=0)=>along?E.at(u,at,z):E.at(at,u,z);
   const slab=(parent,u,v,z,h,m)=>{
     if(v-u>.001)B.solid(parent,position((u+v)*.5,z),along?v-u:.17,along?.17:v-u,h,m);
   };
   let startAt=start;
   for(const [x,code] of openings){
     const half=Math.min(.81,lane-.13,wall-aisle-.22);
     slab(route,startAt,x-half,0,high,t.lining);
     const pair=code.split('').map(Number);
     const portal=B.entity('door:'+k+'.'+pair.join('-'),'door',r.family.rooms[pair[0]][+english]+' ↔ '+r.family.rooms[pair[1]][+english],base,position(x),
       {why:B.s.entities[route].why,properties:{width:round(2*half)},connects:pair.map(n=>'room:'+k+'.'+n)});
     slab(portal,x-half,x+half,1.97,high-1.97,t.lining);
     B.box(portal,position(x,1.92),along?2*half+.12:.23,along?.23:2*half+.12,.095,'brass');
     gates.set(code,position(x));startAt=x+half;
   }
   slab(route,startAt,end,0,high,t.lining);
 }
 divider('y',split,-wall,wall,ordered?[[aisle,'04']]:[[0,'01']]);
 divider('y',rear,-wall,wall,!E.full?[]:ordered?[[-aisle,'23'],[0,'13']]:[[0,'13']]);
 divider('x',-lane,split,rear,!E.full||ordered?[]:[[mid,'12']]);
 divider('x',lane,split,rear,[[mid,'14']]);
 s.plan={layout:'roof-entry',policy:ordered?'ritual':'direct',order:seq.filter(i=>E.full||[0,1,4].includes(i)),doorPairs:[...gates.keys()],section:mode,why:B.s.entities[route].why,
   entry:approach,via:crossing,screen:route,access:gated?'controlled':'open',connection:'roof',service:'shared'};
 
 let last;
 for(const i of seq){
   if(!E.full&&![0,1,4].includes(i))continue;
   const [u,y]=parts[i],at=E.at(u,y),role=roles[i];
   const name=r.family.rooms[i][+english],width=round(i===0||i===3?wall*2-.23:i===1?2*lane-.17:wall-lane-.21);
   const depth=round((i===3?d-rear:i===0?split-2:rear-split)-.21);
   const host=B.entity('room:'+k+'.'+i,'room',name,base,at,{role,why:r.family.plan,properties:{width,depth,clearHeight:roof-.21}});
   const id=k+'.room.'+i;
   B.node(id,host,at,role);
   const a=i===0?gate:ordered?last:main.includes(i)?k+'.room.'+(i===3?1:0):k+'.room.1';
   const source=Number(a.split('.').at(-1)),code=[source,i].sort().join('');
   const via=i===0?[E.at(wall,end)]:code==='04'?[E.at(aisle,end),gates.get(code)]:
     code==='23'?[E.at(-aisle,cross),gates.get(code)]:[gates.get(code)];
   B.edge(id,a,id,host,via,i===0&&gated?{needs:[key.id]}:{});
   B.slot(k,role,{owner:host,p:at,node:id,w:width,d:depth});
   by[i]={host,face:ext,p:at,role:i,node:id,w:width,d:depth,rise:roof,name};
   out.push(by[i]);last=id;
   B.box(host,move(at,0,0,.006),Math.min(width*.78,2.4),depth*.57,.012,i===3?'gold':i===1?'rug':'flag');
 }
 for(const j of [-1,1]){
   B.solid(base,E.at(j*(wall-.33),mid-.97),.4,.36,roof-.19,t.wall);
   B.solid(base,E.at(j*(wall-.33),cross-.53),.4,.36,roof-.19,t.wall);
 }
 stats.footprint=round((w-(mode==='inner'?0:2.92))*(d-2));
 stats.floors=round((wall*4+2.92)*(d-2)+2.92*3.64);
 B.focus(crossing,'Вход с кровли',E.at(0,d/2,roof*.7),-.54,-.87,Math.max(w,d)*1.8);
 const portals={};
 if(hidden)portals.secret={c:by[3],axis:'y',side:-1,width:1.9,p:E.at(0,d)};
 return {b,ext,inside,layer:base,by,out,front:p,center:E.at(0,d*.5),portals};
}
module.exports={climb};
