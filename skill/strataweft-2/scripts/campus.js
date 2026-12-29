'use strict';
const {move,round}=require('./core');
const {roof,frame,facade}=require('./rooms');
const {navRule}=require('./layers');
// Four occupied wings face two yards. Their separations are walking space.
// On stepped ground both independent side walks rise to the same upper terrace.
function campus(E,en=false){
 const {B,r,w,d,k,b,t,ext,stats}=E,step=r.family.pattern==='terrace',full=r.significance==='full';
 const policy=r.brief.policy,plaza=r.brief.name==='park',privateSide=['private','filter','linear'].includes(policy);
 const plan=B.s.entities[b].plan={layout:plaza?'plaza':step?'terraces':'pavilions',policy,open:plaza?[1]:[],section:step?'rise':'shared',
   why:r.family.plan,entrances:[],service:policy==='service'?'outer':'court'};
 const inner=E.part('interior','Расположение корпусов','interior',E.at(0,d*.5),r.family.plan,b);
 const at=(x,y,z=0)=>E.at(x,y,z);
 const mid=d*.355,high=d*.52,z1=step?Math.min(2.73,(high-mid)*.48):0;
 const maxW=Math.max(3,w*.275),depth=d*.208;
 const floor=E.part('plinth',step?'Нижний уступ':'Мощение между домами','court',at(0,d*.48),r.family.section,ext);
 B.floorAt(floor,at(0,d*.5),w,d,'paving',.19);
 if(step){
   const bench=E.part('earthwork','Насыпь верхнего двора','terrace',at(0,(d+high)*.5,z1),r.family.section,ext);
   B.solid(bench,at(0,(d+high)*.5),w,d-high,z1,'base');
   B.floorAt(bench,at(0,(d+high)*.5,z1),w,d-high,'paving',.14);
   for(const s of [-1,1])B.box(bench,at(s*w*.41,high,z1-.2),w*.178,.17,.19,t.lining);
 }
 const dx=w*.305;
 const court=E.stop('low',at(0,mid),floor,E.root,[E.p]);
 const upper=E.stop('high',at(0,high+.13,z1),floor,court,[at(0,high,z1)]);
 if(step){
   // Replace the graph's grade change with two actual sets of steps and a central flight.
   navRule(B,E.L,'route.height',{upper:true,reachable:true},floor);
 }
 for(const x of [0,-dx,dx]){
   if(step)B.path(floor,[at(x,mid),at(x,high,z1)],Math.min(2.2,w*.17),'stone',{stairs:true,t:.23});
   else B.path(floor,[at(x,mid,.016),at(x,high,.016)],Math.min(1.62,w*.155),'gravel');
 }
 const low=E.part('storey.0','Передний двор','level',at(0,mid),r.family.plan,inner,{level:0});
 const upperOwner=step?E.part('storey.1','Верхний двор','level',at(0,high,z1),r.family.section,inner,{level:1}):low;
 const scale=step?.87:1;
 const lower=[0,2],higher=[3,4],names=['entry','heart','service','inner','side'];
 function wing(index,x,y,z,W,D,from,stop){
   const name=r.family.rooms[index][en?1:0],p=at(x,y,z);
   if(index===1&&plaza){
     const open=E.part('plaza',name,'court',p,r.family.plan,ext,{role:'heart',properties:{width:W,depth:D,openSky:true}});
     B.floorAt(open,p,W,D,'tile');const node=E.stop('room.1',p,open,from,[stop],'heart');
     B.slot(k,'heart',{node,p,owner:open,w:W,d:D});
     for(const j of [-1,1]){
       for(let n=0;n<3;n++)B.solid(open,move(p,j*(W*.39+n*.28),0,0),.32,D*.74,.3+.28*n,'pale');
       const side=at(j*dx,d*.537,z);B.edge(k+'.plaza.'+j,k+'.terrace.'+(j===1?1:0),node,open,[side,at(j*.061*w,d*.624,z)]);
     }
     return;
   }
   const wh=round(Math.max(2.53,E.rise*(index===1?1.07:scale*(.69+index*.047))));
   const face=E.part('wing.'+index,name,'wing',p,r.family.section,ext,{properties:{width:W,depth:D,rise:wh}});
   stats.footprint+=W*D;
   const can=full||index<2;
   if(can)plan.entrances.push(index);
   if(!can)B.solid(face,p,W,D,wh,t.wall);
   else{
     const owner=E.part('room.'+index,name,'room',p,r.family.plan,z?upperOwner:low,{role:names[index],properties:{width:W,depth:D,clearHeight:wh}});
     const door=move(p,0,D/2);
     B.floorAt(owner,p,W,D,'flag');
     frame(B,face,door,W,wh,t.wall,'y',Math.min(2.11,W-.76),{mould:t.lining});
     frame(B,face,move(p,0,-D/2),W,wh,t.wall,'y');
     for(const a of [-1,1])frame(B,face,move(p,a*W/2),D,wh,t.wall,'x');
     const node=E.stop('room.'+index,p,owner,from,[stop,door],names[index]);
     B.slot(k,names[index],{node,owner,p,w:W,d:D});
     stats.floors+=W*D;
   }
   if(W>3.3)for(const j of [-1,1])facade(B,face,r,{},move(p,j*W/2),D,'x',j,wh);
   roof(B,face,r,{high:index===1},p,W,D,wh);
 }
 for(const [j,side] of [-1,1].entries()){
   const x=side*dx;
   const a=at(x,mid),a2=at(x,high+.13,z1);
   const l=E.stop('base.'+j,a,floor,court);
   const u=E.stop('terrace.'+j,a2,floor,l,[at(x,high,z1)]);
   B.edge(k+'.upper.'+j,u,upper,floor);
   wing(lower[j],x,d*.167,0,maxW,depth,E.root,at(x,.07));
   wing(higher[j],x,d*.788,z1,maxW*.93,depth,u,a2);
   // Ring around the lower wings, not a dead end at the service building.
   const delta=Math.max(1.02,(w*.195-maxW*.50)/2),extX=side*(dx+maxW*.5+delta*.51);
   const bypass=!privateSide&&(!['service','work','ritual'].includes(policy)||j===1);
   if(bypass){
     const outer=[at(extX,-.34),at(extX,mid)];
     B.path(floor,[E.p,...outer,a],1.13,policy==='work'?'tile':'gravel');
     B.edge(k+'.yard.'+j,E.root,l,floor,outer);
   }else{
     const barrier=at(side*(dx+maxW*.5+(w*.5-dx-maxW*.5)/2),d*.167);
     B.solid(floor,barrier,Math.max(.25,w*.5-dx-maxW*.5),.19,1.56,t.wall);
   }
   if(full&&['ring','service','public'].includes(policy)){
     const lane=at(side*w*.081,mid);
     B.edge(k+'.staff.'+j,k+'.room.'+lower[j],court,floor,[at(x,.02),at(side*w*.081,.02),lane]);
     B.path(floor,[at(x,.02),at(side*w*.081,.02),lane],1.23,'paving');
   }
 }
 wing(1,0,d*.821,z1,w*.266,d*.266,upper,at(0,high+.18,z1));
 stats.floors=round(stats.floors);stats.footprint=round(stats.footprint);
 return {b,ext,inside:inner,front:E.p};
}
module.exports={campus};
