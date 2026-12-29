'use strict';
const {move,round}=require('./core');
const {frame}=require('./rooms');
// One inhabited volume with functional sectors, never five enclosed rectangles.
function roundhouse(E,en){
 const {B,b,w,d,r,t,k,stats,ext,full}=E,kind=r.brief.name,stone=kind==='corbel',sod=kind==='sod',cone=kind==='cone';
 const n=stone?10:sod?12:cone?9:16;
 const radius=Math.min(w,d)*.416,centre=E.at(0,d*.51),height=stone?2.56:cone?1.72:sod?2.05:2.18;
 const slope=stone?radius*.68:cone?radius*1.03:sod?radius*.34:radius*.39;
 const visit=(theta,rat=1,z=0)=>move(centre,Math.sin(theta)*radius*rat,Math.cos(theta)*radius*rat,z);
 const hall=E.part('interior','Общее пространство','interior',centre,r.family.plan,b);
 const level=E.part('level','Ярус жилья','level',centre,r.family.section,hall,{level:0});
 const rim=E.part('shell','Кольцо опор','facade',centre,r.family.section,ext,{properties:{shape:kind,facets:n,radius}});
 const material=stone?'stone':sod?'silt':cone?'clay':'pale';
 const half=Math.PI/n,len=2*radius*Math.sin(half);
 const post=visit(0,Math.cos(half));
 B.drum(level,move(centre,0,0,-.15),radius+.17,radius+.17,.15,stone?'paving':'oak',n,{physics:'floor'});
 const width=Math.min(2.04,len-.26);
 const barrel=E.part('portal','Вход через край оболочки','portal',post,r.family.requires,rim);
 if(width>1.23)frame(B,barrel,post,len,height,material,'y',width);
 else B.solid(barrel,move(post,0,0,1.51),len+.16,.22,height-1.51,material);
 const foot=E.at(0,.09);
 B.path(barrel,[foot,post],1.35,'paving');
 for(let i=0;i<n;i++){
   const a=half*2*i;
   if(i)B.solid(rim,visit(a,Math.cos(half)),len+.052,stone?.38:.16,height,material,{angle:-a});
   if(!stone)B.drum(rim,visit(a+half),.093,.075,height+.15,'timber',6,{physics:'solid'});
   if(!stone){
     const top=visit(a+half,cone?.066:.176,height+slope+.16);
     B.run(rim,visit(a+half,1.09,height+.19),top,cone?.15:.093,.15,'timber',{layer:'roof'});
   }
 }
 if(stone){
   for(let j=0;j<9;j++){
     const R=radius*(1.07-j*.11);
     B.drum(rim,move(centre,0,0,height+j*slope/9),R,R-.104,slope/9+.009,j%3?'stone':'pale',n,{layer:'roof'});
   }
 }else{
   B.drum(rim,move(centre,0,0,height),radius*1.07,radius*(cone?.067:.18),slope,material,n,{layer:'roof'});
   B.drum(rim,move(centre,0,0,height+slope),radius*(cone?.08:.18),radius*.087,.15,'basalt',n,{layer:'roof'});
   if(sod)for(let j=2;j<n-1;j++)B.drum(rim,visit(2*half*j,1.024,-.11),.72,.46,1.72,'moss',7);
   if(kind==='felt')for(const z of [.57,1.36])for(let j=1;j<n;j++)
     B.run(rim,visit(2*half*j-half,1.026,z),visit(2*half*j+half,1.026,z),.08,.09,t.lining);
 }
 const by={},out=[],roles=['entry','heart','service','inner','side'],plan={layout:'ring.'+kind,policy:r.brief.policy,sectorCount:full?5:3,
    walls:n-1,required:[],why:r.family.plan,section:'single',openings:1};
 B.s.entities[b].plan=plan;
 const places=[visit(0,.67),centre,visit(-1.6,.58),visit(Math.PI,.62),stone?E.at(radius*.83,.9):visit(1.53,.61)];
 for(const i of (full?[0,1,2,3,4]:[0,1,4])){
   const p=places[i],role=roles[i],id=k+'.room.'+i;
   const kindRoom=i===1?'room':stone&&i===4?'court':'sector';
   const host=B.entity('room:'+k+'.'+i,kindRoom,r.family.rooms[i][+en],level,p,{why:r.family.plan,role,properties:{width:radius*.78,clearHeight:height,partition:false}});
   const node=B.node(id,host,p,role);
   B.slot(k,role,{node,p,owner:host,w:radius*.74,d:radius*.74});
   by[i]={host,p,node,face:rim,role:i};out.push(by[i]);
   const other=i===0||stone&&i===4?-1:i===1?0:i===4&&cone?0:1;
   const a=other<0?E.root:by[other].node;
   B.edge(id,a,node,host,i===0?[foot,post]:stone&&i===4?[foot,E.at(radius*.83,.09)]:[]);
   plan.required.push([other,i]);
   if(i!==0)B.drum(host,move(p,0,0,.008),.65,.64,.024,i===1?'rug':'flag',8);
 }
 if(kind==='felt'||sod){
   for(const [i,j] of (full?kind==='felt'?[[0,2],[2,3],[3,4],[4,0]]:[[2,3]]:[])){
     B.edge(k+'.perimeter.'+i,by[i].node,by[j].node,rim);
     const a=by[i].p,c=by[j].p;B.run(rim,move(a,0,0,.024),move(c,0,0,.024),.28,.021,'brass');
   }
 }
 if(stone){
   const p=places[4];
   B.path(rim,[foot,E.at(radius*.83,.09),p],1.3,'flag');
   B.drum(rim,move(p,.78,0),.38,.43,.5,'stone',10);
   B.drum(rim,move(p,.78,0,.505),.39,.39,.025,'water',10);
 }
 stats.footprint=stats.floors=round(radius**2*n*Math.sin(2*half)*.5);
 return {b,ext,inside:hall,front:E.p,layer:level,by,out,center:centre,portals:{}};
}
module.exports={roundhouse};
