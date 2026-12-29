'use strict';
const {move,round}=require('./core');
const {frame,roof}=require('./rooms');
const {navRule}=require('./layers');
// An optional third level requires a landing of its own. Fit the side flight
// against the actual depth and headroom. Leave a roof terrace when no rise fits.
function fits(E,W,D,rise){return E.t.levels>=3&&W*.5+2.51<E.w*.5&&D*.76+.072>rise*1.63}
function upper(E,W,D,front,center,rise,keep){
 const {B,k,b,t,w,r,stats}=E;
 const left=-W/2-1.46,landing=move(front,left,.99,rise),z=rise*2;
 const depth=D*.76,foot=move(front,left,-depth,z);
 if(!fits(E,W,D,rise))return false;
 const why='Со стороны лестницы хватает места для верхнего яруса и отдельной площадки.';
 const level=E.part('level.2','Верхняя рабочая площадка','level',move(center,0,0,z),why,keep,{level:2});
 const stairs=E.part('stairs.2','Западный подъём','stairs',landing,why,level);
 navRule(B,E.L,'route.height',{upper:true,reachable:true},stairs);
 const first=move(front,0,1.11,rise),turn=move(front,left,1.11,rise);
 const connect=E.stop('highBridge',landing,stairs,k+'.keep.1',[move(front,0,0,rise),first,turn]);
 const key=B.s.edges.find(e=>e.id===k+'.keep.1')?.needs;
 if(key)B.s.edges.at(-1).needs=key;
 B.floorAt(stairs,move(front,left*.49,1.12,rise),-left+2.05,1.83,'stone',.21);
 const lip=move(foot,0,.915);
 B.path(stairs,[landing,lip],1.81,'pale',{stairs:true});
 const end=E.stop('stair.2',foot,stairs,connect,[lip]);
 B.floorAt(stairs,move(foot,1.12,0),3.96,1.84,'stone',.22);
 B.run(stairs,move(landing,-.84,0,.76),move(lip,-.84,0,.76),.14,.12,'brass',{physics:'barrier'});
 const extent=W*.84,d=D*.93,h=rise*.94,p=move(center,0,0,z);
 const room=E.part('chamber.2',r.family.rooms[3][0],'room',p,r.family.plan,level,{role:'inner'});
 const threshold=move(p,-extent*.5);
 frame(B,room,threshold,d,h,t.wall,'x',2.14,{level:2});
 frame(B,room,move(p,extent*.5),d,h,t.wall,'x',0,{level:2});
 for(const j of [-1,1]){
   const edge=move(p,0,j*d*.5);
   frame(B,room,edge,extent,h,t.wall,'y',0,{level:2});
   for(let i=-2;i<=2;i++)B.detail(room,move(edge,i*extent*.16,j*.145,h*.31),'window',[extent*.114,.139,h*.49],'glass',{level:2,trim:t.lining,form:t.opening});
 }
 const corner=move(p,-extent*.5-.52,-D*.26);
 const node=E.stop('keep.2',p,room,end,[corner,move(threshold,-.52),threshold]);
 B.slot(k,'inner',{p,node,owner:room,w:extent,d});
 roof(B,room,r,{high:true},p,extent,d,h);
 stats.floors=round(stats.floors+extent*d);
 B.s.entities[keep].properties={upperEnvelope:0,accessibleLevels:3};
 B.s.entities[b].plan.section='third-storey';
 return true;
}
module.exports={upper,fits};
