'use strict';
const {check,move,round}=require('./core');
const {v,area,lerp}=require('./space');
const {fire}=require('./library');
function navRule(B,L,id,ctx,entity){
  const r=L.byRule[id];
  if(!fire(r,ctx))return null;
  B.s.decisions.push({rule:id,version:r.version,target:r.target,entity,reason:r.reason,except:r.except,source:r.source,applied:r.set});
  return r.set;
}
function aperture(q,points){
  const t=q.terrain;
  const ext=points.map(p=>[p[0]-t.p[0],p[1]-t.p[1]]);
  const x0=Math.floor(Math.min(...ext.map(p=>p[0]))),x1=Math.ceil(Math.max(...ext.map(p=>p[0])));
  const y0=Math.floor(Math.min(...ext.map(p=>p[1]))),y1=Math.ceil(Math.max(...ext.map(p=>p[1])));
  check(x0>=0&&x1<=t.cols&&y0>=0&&y1<=t.rows,q.id,'Выработка выходит за границу участка',['Увеличить площадку','Перенести лестницу']);
  for(let i=x0;i<x1;i++)for(let j=y0;j<y1;j++)t.cut[i+j*t.cols]=1;
  return [x0+t.p[0],y0+t.p[1],x1+t.p[0],y1+t.p[1]];
}
function traceFabric(B,r,q,building){
  const k=q.id,mode=r.values.remnant;
  if(!mode)return;
  const {b,front}=building,prev=r.support||r.history.slice(0,-1).at(-1);
  const name={filled:'Стены в засыпке',rock:'Расчищенная порода',braced:'Раскрытый ярус',under:'Старое основание',joins:'Стык ранней стены'}[mode];
  const why=r.log.find(x=>x.applied.remnant)?.reason;
  const id=B.entity('fabric:'+k,'fabric',name,b,move(front,0,-4,-.14),{why,origin:prev?.from,
    properties:{former:prev?.name,relation:mode,changed:r.groundRecord?.from||r.ctx.from,enterable:['braced','under'].includes(mode)}});
  const h=q.center[2],w=q.w;
  if(mode==='rock')B.s.entities[id].origin=r.groundRecord?.from||r.ctx.from;
  if(mode==='rock'){
    for(let m=0;m<6;m++)B.drum(id,move(q.center,-w/2-1,-3-1.02*m,-.23),1.06,.72,.47,'rock',5);
    return;
  }
  if(mode==='filled'){
    const p=move(front,0,-7,-3.7);
    B.box(id,p,11,9,3.32,'silt',{layer:'buried'});
    for(let j=-1;j<2;j++)B.box(id,move(p,4*j,0,0),.62,9.3,3.65,'brick',{layer:'buried'});
    for(let j=0;j<4;j++)B.solid(id,move(q.center,-w/2-1,-2-j*.96),1.27,.87,.29,'brick');
  }else{
    for(let i=0;i<5;i++){
      const p=move(q.center,-w/2-1,-2-i*1.24);
      B.solid(id,p,1.06,1.15,.71+i*.2,'brick');
      B.box(id,move(p,0,0,.71+i*.2),1.27,1.19,.16,'iron');
    }
  }
  return id;
}
// Carve an actual stepped passage. Portal normal leads out to the first landing;
// the descending run turns ninety degrees, so the next chamber is revealed at the bend.
function descent(B,r,q,bld,portal,water,L){
  const k=q.id,prefix=k+(water?'.drain':'.archive');
  const {p,axis,side,c}=portal,nx=axis==='x'?side:0,ny=axis==='y'?side:0;
  const tx=axis==='x'?0:-1,ty=axis==='x'?-1:0;
  const base=move(p,nx*2.75,ny*2.75);
  const at=(u,w=0,h=0)=>move(base,u*tx+w*nx,u*ty+w*ny,h);
  const id=B.entity('level:'+prefix,'level',water?'Водосброс':'Под прежней улицей',bld.inside,base,
    {origin:water?r.origin:r.support.from,level:-1,why:water?'Точка осушения выше нижнего впуска. Видны следы прежней высоты воды.':'Поздняя площадка перекрывает часть прежней постройки. Внизу сохранился ход.'});
  const room=B.entity('chamber:'+prefix,'room',water?'Нижний ход усыпальницы':'Подпорная галерея',id,at(9,0,-2.86),
    {why:water?'Осмотреть впуск можно после отвода воды.':'Уцелевший ход открывается с тыльной стороны нового корпуса.',properties:{depth:3.15,clearHeight:2.62,width:4.2}});
  const ray=(owner,u,w,z,a,b,h,mat,o={})=>B.box(owner,at(u,w,z),tx?a:b,tx?b:a,h,mat,o);
  const wall=(u,w,z,a,b,h,mat,opts={})=>ray(room,u,w,z,a,b,h,mat,{physics:'solid',...opts});
  const walk=(u,w,z,a,b,mat)=>ray(room,u,w,z-.21,a,b,.21,mat,{physics:'floor'});
  const landing=prefix+'.landing',low=prefix+'.low',end=prefix+'.end';
  const cut=aperture(q,[at(-1.55,-2.13),at(13.2,2.13)]);
  // Close the rim left by the integral terrain grid with actual footing stones.
  const xmin=Math.min(...[at(-1.55,-2.13),at(13.2,2.13)].map(x=>x[0]));
  const xmax=Math.max(...[at(-1.55,-2.13),at(13.2,2.13)].map(x=>x[0]));
  const ymin=Math.min(...[at(-1.55,-2.13),at(13.2,2.13)].map(x=>x[1]));
  const ymax=Math.max(...[at(-1.55,-2.13),at(13.2,2.13)].map(x=>x[1]));
  for(const [a,b,c,d] of [[cut[0],cut[1],xmin,cut[3]],[xmax,cut[1],cut[2],cut[3]],[xmin,cut[1],xmax,ymin],[xmin,ymax,xmax,cut[3]]]){
    if(c-a>.001&&d-b>.001)B.floorAt(room,v((a+c)/2,(b+d)/2,p[2]-.05),c-a,d-b,'base',.32);
  }
  walk(-.175,-.31,0,2.75,4.92,'pale');
  B.path(room,[at(1.2),at(7.6,0,-3.15)],3.86,'stone',{stairs:true,t:.45,level:-1});
  walk(10.4,0,-3.15,5.6,4.31,'flag');
  wall(-1.55,-.15,-.55,.26,4.69,1.81,'stone');
  wall(13.2,0,-3.39,.29,4.48,3.55,'basalt');
  wall(5.8,2.04,-3.33,14.94,.27,4.1,'stone');
  wall(7.16,-2.04,-3.33,12.32,.27,4.1,'stone');
  ray(room,10.18,0,-.16,6.15,4.12,.24,'stone',{physics:'floor',layer:'lid'});
  for(let i=0;i<3;i++){
    const u=7.54+i*2.54;
    for(const side of [-1,1])wall(u,side*1.77,-3.16,.41,.34,2.7,'brick');
    wall(u,0,-.54,.37,3.24,.36,'brick');
  }
  B.node(landing,id,base,'landing');B.node(low,room,at(8.6,0,-3.15),'lower');B.node(end,room,at(11.85,0,-3.15),'end');
  B.edge(prefix+'.bend',c.node,landing,room,[p]);
  const drainage=water&&r.actions.find(x=>x.kind==='drain');
  B.edge(prefix+'.stairs',landing,low,room,[at(1.2),at(7.6,0,-3.15)],drainage?{needs:[drainage.id]}:{});
  B.edge(prefix+'.bottom',low,end,room,[],drainage?{needs:[drainage.id]}:{});
  navRule(B,L,'route.height',{upper:true,reachable:true},room);
  B.slot(k,water?'landing':'oldLanding',{p:base,owner:id,node:landing,normal:[nx,ny]});
  B.slot(k,water?'spill':'oldWalk',{p:at(8.6,0,-3.15),owner:room,node:low,normal:[nx,ny]});
  B.slot(k,water?'valve':'oldEnd',{p:at(11.85,0,-3.15),owner:room,node:end,normal:[nx,ny]});
  B.focus(room,water?'Ступени водосброса':'Прежний ярус',at(5.8,0,-.93),nx?-.36:1.38,-1.08,24);
  if(water&&drainage&&r.ctx.status==='flooded'){
    const fluid=B.entity('water:'+k,'flood','Вода после прорыва',room,at(7,0,-1.14),
      {origin:drainage.from,why:'После прорыва нижняя камера сообщается с руслом. Затвор отсекает приток.',requires:[drainage.id]});
    ray(fluid,8.39,0,-3.18,9.5,3.92,2.07,'water',{physics:'water',hide:drainage.id});
    if(navRule(B,L,'depth.read',{flooded:true,drain:true},room)){
      for(const n of [-1,1])ray(room,8.39,n*1.88,-1.15,9.5,.088,.13,'teal');
      for(let i=0;i<8;i++)ray(fluid,4.33+i*.74,(i%3-1)*.8,-1.103,.45,.032,.015,'foam',{hide:drainage.id});
    }
  }
  if(!water&&r.values.remnant==='braced'){
    const brace=B.entity('brace:'+k,'support','Рама повторного раскрытия',room,at(10.62,0,-3.15),
      {origin:r.groundRecord?.from||r.ctx.from,creator:r.groundRecord?.culture||r.ctx.culture,why:'При раскрытии старого яруса укрепили свод. Деревянный ворот моложе кладки.',properties:{relation:'reopen',supports:room}});
    const oak=(w,z,d,h,mat)=>ray(brace,10.62,w,z,.76,d,h,mat,{physics:'solid'});
    for(const j of [-1,1]){
      oak(1.26*j,-3.15,.52,2.98,'timber');
      oak(1.26*j,-1.11,.56,.17,'iron');
      oak(1.26*j,-3.15,.57,.29,'base');
    }
    oak(0,-.72,3.75,.25,'timber');
  }
  B.s.entities[bld.b].area.floors=round(B.s.entities[bld.b].area.floors+5.6*4.31+2.75*4.92);
}
module.exports={aperture,traceFabric,descent,navRule};
