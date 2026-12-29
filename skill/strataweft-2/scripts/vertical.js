'use strict';
const {move,round,check}=require('./core');
const {v,lerp,xy}=require('./space');
const {frame,roof,facade}=require('./rooms');
const {navRule}=require('./layers');
// A ring is a load-bearing, inhabited annulus. There is no solid disk under the courtyard.
function annulus(estate){
  estate.ground();
  const {B,r,b,t,k,w,d,ext,root}=estate,center=estate.at(0,d*.5),R=Math.min(w,d)*.475;
  const n=16,r0=R*.56,rm=(R+r0)/2,rise=estate.rise;
  const reason=r.log.find(d=>d.applied.fort)?.reason||r.family.plan;
  const id=estate.part('annulus','Жилое кольцо','ring',center,reason,b,{properties:{radius:R,inner:r0,bays:n}});
  const courtyard=estate.part('courtyard','Двор с колодцем','court',center,'Жилые помещения обращены в общий двор.',id);
  const hub=estate.stop('center',center,courtyard,estate.gate);
  B.slot(k,'heart',{node:hub,p:center,owner:courtyard});
  const arc=(i,radius,z=0)=>move(center,Math.sin(Math.PI*2*i/n)*radius,Math.cos(Math.PI*2*i/n)*radius,z);
  const well=arc(5,r0*.48);
  B.drum(courtyard,well,.76,.76,.69,'stone',12,{physics:'solid'});
  B.drum(courtyard,move(well,0,0,.69),.62,.62,.03,'water',12);
  const layer=estate.part('circuit','Галерея вдоль двора','level',arc(0,rm),r.family.section,id);
  let prev=null,first=null;
  for(let i=0;i<n;i++){
    const j=i-.5,a=arc(j,R),z=arc(j+1,R);
    const room=estate.part('bay.'+i,r.family.rooms[i%5][0],'room',arc(i,rm),r.family.plan,layer);
    const side=(u,v,w,h,mat,opts={})=>B.run(room,move(u,0,0,h),move(v,0,0,h),w,h,mat,{physics:'solid',...opts});
    const alteration=i===4&&r.ctx.change==='restore';
    if(i!==0&&!alteration)side(a,z,.38,rise,t.wall);
    if(i%4!==0)side(arc(j,r0),arc(j+1,r0),.29,rise*.78,t.wall);
    else for(const u of [j,j+1])B.drum(room,arc(u,r0),.19,.15,rise,t.lining,7,{physics:'solid'});
    // Extend the tangent to the outer mitre. Otherwise adjacent rectangular roof beams
    // meet only at the centreline and leave wedge-shaped holes above the gallery.
    const cap=(u,side)=>{
      const a=arc(u,rm,rise+.02),theta=2*i*Math.PI/n,over=(R-rm+.38)*Math.sin(Math.PI/n);
      return move(a,side*over*Math.cos(theta),-side*over*Math.sin(theta));
    };
    B.run(room,cap(j,-1),cap(j+1,1),R-r0+.65,.26,t.roof,{physics:'floor',layer:'roof'});
    B.run(room,arc(j,R,rise+.27),arc(j+1,R,rise+.27),.48,.37,'pale',{layer:'roof'});
    if(i%2===0)B.box(room,arc(i,R,rise+.23),.63,.62,.51,'stone',{layer:'roof'});
    if(i!==0&&!alteration){
      const p=arc(i,R*Math.cos(Math.PI/n)+.19,rise*.41);
      B.detail(room,p,'window',[.76,.12,1.46],'glass',{angle:-i*Math.PI*2/n,form:'arch',trim:t.lining});
    }
    const anchor=estate.stop('arc.'+i,arc(i,rm),room,prev||estate.gate);
    if(i%4===0&&i!==0)B.edge(k+'.spoke.'+i,hub,anchor,room);
    if(!first)first=anchor;
    prev=anchor;
    if(alteration){
      const added=estate.part('chapel','Поздний выступ палаты','wing',arc(i,R+1.31),
        'Расширение вынесено за старую опорную линию, место стыка видно в фасаде.',ext,{origin:r.ctx.from});
      const p=arc(i,R+1.31);
      for(const q of [-1,1])B.solid(added,move(p,-.25,1.79*q),3.71,.29,rise,'pale');
      B.solid(added,move(p,1.44),.28,3.69,rise,'pale');
      roof(B,added,r,{high:false},p,3.84,3.8,rise+.1);
      B.floorAt(added,p,3.69,3.73,'flag');
      estate.stop('chapel',p,added,anchor);
      estate.stats.footprint+=3.7*3.7;estate.stats.floors+=3.7*3.7;
    }
  }
  B.edge(k+'.ring',prev,first,layer);
  estate.stats.footprint=round(estate.stats.footprint+n*Math.sin(2*Math.PI/n)*(R*R-r0*r0)*.5);
  estate.stats.floors=estate.stats.footprint;
  return {b,ext,front:estate.p};
}
// Two reachable levels. The flight arrives outside the upper entrance, without crossing the lower room.
function keep(estate){
  estate.ground();
  const {B,r,b,t,k,w,d,ext,root}=estate;
  const ceremony=t.fort==='audience',portals={};
  const hidden=r.actions.some(a=>a.kind==='secret');
  const permit=r.ctx.access&&r.ctx.access!=='public'&&r.actions.find(a=>a.kind==='key'||a.kind==='permit');
  check(!r.ctx.access||r.ctx.access==='public'||permit,k,'Для запертого входа нужен ключ');
  B.s.entities[b].plan={layout:ceremony?'audience':'keep',section:'two-entrances',why:r.family.plan,policy:r.brief.policy,upper:1};
  const rise=round(Math.min(4.85,d*.255,Math.max(3.06,estate.rise*.85)));
  const flight=rise*1.94,front=estate.at(0,flight+2.76);
  const W=Math.max(8.7,w*.62),D=Math.max(5.22,d-flight-3.24);
  const center=move(front,0,-D/2);
  const reason=r.log.find(v=>v.applied.fort)?.reason||r.family.plan;
  const id=estate.part('keep',r.ctx.name,'keep',center,reason,b);
  const military=ceremony||['defence','lordship','stronghold'].includes(r.ctx.purpose);
  const topFloor=!military&&require('./storeys').fits(estate,W,D,rise);
  const entryPoint=move(front,2.68,2.45,rise);
  const end=move(front,2.68,2.45+flight);
  const stairs=estate.part('stairs',ceremony?'Парадный подъём':'Внешняя лестница','stairs',end,reason,id);
  if(navRule(B,estate.L,'route.height',{upper:true,reachable:true},stairs)){
    B.path(stairs,[end,entryPoint],2.19,'pale',{stairs:true,t:.29});
    for(const side of [-1,1]){
      B.run(stairs,move(lerp(end,entryPoint,.08),side*1.012,0,.57),move(lerp(end,entryPoint,.92),side*1.012,0,.57),.14,.16,'brass',{physics:'barrier'});
    }
  }
  const floor0=estate.stop('steps',end,stairs,estate.gate,[move(end,0,.52)]);
  const upper=estate.stop('landing',entryPoint,stairs,floor0);
  B.floorAt(stairs,move(front,1.25,1.18,rise),5.07,2.55,'pale',.31,{level:1});
  for(const x of [-1.13,3.55])B.drum(stairs,move(front,x,2.24),.21,.21,rise-.27,'stone',7,{physics:'solid'});
  for(let i=0;i<2;i++){
    const p=move(center,0,0,rise*i),z=rise*i;
    const level=estate.part('level.'+i,i?'Верхний ярус':'Нижний ярус','level',p,r.family.section,id,{level:i});
    const room=estate.part('chamber.'+i,r.family.rooms[i?1:2][0],'room',p,reason,level);
    B.floorAt(room,p,W,D,t.lining,.19,{level:i});
    frame(B,room,move(front,0,0,z),W,rise,ceremony?'pale':t.wall,'y',2.18,{level:i});
    frame(B,room,move(front,0,-D,z),W,rise,t.wall,'y',hidden&&!i?1.9:0,{level:i});
    for(const side of [-1,1]){
      const m=move(p,side*W/2);
      frame(B,room,m,D,rise,t.wall,'x',0,{level:i});
      for(let q=0;q<3;q++)B.detail(room,move(m,side*.16,(q-1)*D*.28,rise*.34),'window',[.76,.1,1.55],'glass',
        {form:t.opening,angle:Math.PI/2,trim:t.lining,level:i});
      B.solid(room,move(p,side*W*.31),.36,D*.83,rise,t.wall,{level:i});
    }
    const frontPoint=move(front,0,0,z);
    const via=i?[move(front,2.68,1.16,rise),move(front,0,1.16,rise),frontPoint]:[frontPoint];
    const home=estate.stop('keep.'+i,p,room,i?upper:estate.gate,via);
    if(permit){
      B.s.edges.at(-1).needs=[permit.id];
      const bar=estate.part('lock.'+i,'Запор яруса','gate',frontPoint,permit.reason,room,{requires:[permit.id]});
      B.solid(bar,frontPoint,2.18,.22,2.13,'gate',{physics:'barrier',hide:permit.id});
    }
    if(!i&&hidden)portals.secret={c:{host:room,node:home},axis:'y',side:-1,width:1.9,p:move(front,0,-D)};
    B.slot(k,i?'heart':'service',{node:home,p,owner:room,w:W*.59,d:D});
    if(!ceremony&&(!i||!topFloor)){
      const role=i?'inner':'side',loc=move(p,0,-D*.285);
      const recess=estate.part('bay.'+i,r.family.rooms[i?3:4][0],'sector',loc,reason,room,{role});
      const n=estate.stop('bay.'+i,loc,recess,home);
      B.slot(k,role,{node:n,p:loc,owner:recess,w:W*.44,d:D*.35});
      B.box(recess,move(loc,0,0,.011),W*.38,D*.26,.012,'rug');
    }
    if(ceremony&&i)for(const s of [-1,1]){
      for(let n=1;n<5;n++)B.solid(room,move(front,s*W*.21,-n*D*.19,z),.74,.46,.64,'oak',{level:i});
      B.box(room,move(front,s*W*.33,.21,z+.98),.91,.12,2.27,'red',{level:i});
    }
  }
  B.floorAt(id,move(center,0,0,2*rise),W+.68,D+.68,'stone',.22,{layer:'roof'});
  if(military)for(let j of [-1,1])for(let l of [-1,1]){
    const p=move(center,j*W*.5,l*D*.5);
    // Towers are outside the approaches.
    estate.tower(id,p,1.01,rise*2.47,'stone');
  }
  if(military){
    for(let j=0;j<=10;j++)B.box(id,move(front,(j-5)*W/10,0,2*rise),W/19,.64,.71,'stone',{layer:'roof'});
  }else{
    const z=2*rise;
    const third=require('./storeys').upper(estate,W,D,front,center,rise,id);
    if(!third)roof(B,id,r,{high:false},center,W,D,z);
    const metal=['truss','iron','steel','girder'].includes(t.support);
    const floors=metal?Math.min(5,Math.max(2,t.levels)):2;
    if(metal&&floors>2&&!third){
      const height=rise*(floors-2);
      const top=move(center,0,0,z);
      B.solid(id,top,W*.79,D*.82,height,t.wall,{layer:'roof'});
      B.box(id,move(top,0,0,height),W*.86,D*.85,.22,t.lining,{layer:'roof'});
      for(let i=2;i<floors;i++)for(const s of [-1,1])
        B.box(id,move(top,0,s*D*.412,rise*(i-1.73)),W*.73,.14,rise*.47,'glass',{layer:'roof'});
      B.s.entities[id].properties={upperEnvelope:floors-2,accessibleLevels:2};
    }
    for(const side of [-1,1])for(let i=0;i<2;i++)for(const j of [1,2]){
      B.detail(id,move(front,side*(.21+.09*j)*W,.17,(i+.27)*rise),'window',[W*.067,.12,rise*.52],'glass',{trim:t.lining,form:t.opening});
    }
  }
  estate.stats.footprint=round(W*D+(military?4*Math.PI:0));
  estate.stats.floors=round(estate.stats.floors+W*D*2);
  return {b,ext,inside:id,portals,front:estate.p};
}
module.exports={keep,annulus};
