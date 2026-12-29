'use strict';
const {move,check,round}=require('./core');
const {Field}=require('./motion');
const {lineDistance}=require('./fittings');
// Give cut buildings a real void in the surrounding stone and a continuous
// outer ledge. A slot for a later service opening stays clear of the rock.
function cutting(B,r,q,b){
 if(r.brief.shape!=='cut'||r.significance==='landmark'||r.values.remnant||b.portals?.secret||b.portals?.latch||b.portals?.lower)return;
 const k=q.id,host=B.s.entities[b.b],w=host.area.width,d=host.area.depth;
 const extent=w*.5+2.65,p=b.front;
 const id=B.entity('excavation:'+k,'ravine','Проход по выемке',b.ext,move(p,0,-d-2),{
   why:'Породу выбирали вдоль стен. Вокруг оставили проход к торцу и следы разной глубины вырубки.',origin:r.origin,
   properties:{cut:true,depth:d,clearance:2.65,openSky:true}});
 const edge=[[-extent,1.08],[-extent,-d-2.26],[extent,-d-2.26],[extent,1.08]];
 const door=B.locate(k,'door'),ps=[door.p,...edge.map(([x,y])=>move(p,x,y)),door.p];
 const keys=[door.node,...edge.map((_,i)=>k+'.cut.'+i),door.node];
 for(let i=1;i<=edge.length;i++)B.node(keys[i],id,ps[i],'ledge');
 for(let i=1;i<ps.length;i++)B.edge(k+'.rim.'+i,keys[i-1],keys[i],id);
 B.path(id,ps,1.97,'gravel');
 for(const sign of [-1,1]){
  const n=Math.ceil(d/1.61);
  for(let i=0;i<n;i++){
    const c=move(p,sign*(extent+3.13),-1.61*i-1.21,-.44),h=round(2.21+i/n*3.2+1.75*B.rng(k,'quarry',i,sign));
    B.drum(id,c,2.24,1.61,h,'cliff',6,{physics:'solid'});
    B.drum(id,move(c,0,0,h-.23),1.68,1.58,.4,'rock',6);
    B.box(id,move(c,-sign*1.88,0,h*.44),.21,.86,.17,'stone');
  }
 }
 for(let j=-Math.floor(extent/2);j<=Math.floor(extent/2);j++){
   const h=5.5+B.rng(k,'edge',j)*2.4;
   B.drum(id,move(p,j*2,-d-5.68,-.4),2.06,1.67,h,'cliff',7,{physics:'solid'});
 }
 B.focus(id,'Скальный обход',move(p,0,-d*.44,1.22),-.67,-.86,Math.max(w,d)*2.4);
 host.plan={...host.plan,perimeter:id};
}
function overlook(B,r,q){
 const k=q.id;
 if(!r.ctx.needs?.includes('view')||B.s.entities['lookout:'+k])return;
 const square=B.locate(k,'square'),field=new Field(B.s);
 const walks=B.s.edges.flatMap(e=>{
   const ps=[B.s.nodes[e.a].at,...e.via,B.s.nodes[e.b].at];return ps.slice(1).map((b,i)=>[ps[i],b]);
 });
 // Locate a free part of the foreground, outside all reserved passages.
 for(const side of [1,-1])for(const reach of [10.1,13,8]){
   const a=move(q.center,side*5.16,reach,.08),land=move(q.center,side*(q.half-6.1),reach,2.11);
   const p=move(land,side*1.4);
   if(walks.some(([u,v])=>[a,land,p].some(x=>lineDistance(x,u,v)<2.07)))continue;
   const ps=[square.p,a,land,p];
   if(ps.slice(1).some((v,i)=>Array.from({length:34},(_,j)=>v.map((x,k)=>x+(ps[i][k]-x)*j/34))
      .some(x=>field.collision(x[0],x[1],x[2]+.11,1.2,.34))))continue;
   const id=B.entity('lookout:'+k,'overlook','Обзорный уступ','zone:'+k,p,
     {origin:r.ctx.from,why:r.ctx.reason||'С верхней площадки видны вход и развилка.',connects:['building:'+k]});
   B.path(id,[square.p,a],1.65,'gravel');B.path(id,[a,land],1.76,'stone',{stairs:true});
   B.floorAt(id,p,2.81,3.19,'pale',2.14);
   B.box(id,move(p,side*1.3),.19,3.17,.54,'stone',{physics:'solid'});
   B.node(k+'.vista',id,p,'vista');B.edge(k+'.vista',square.node,k+'.vista',id,[a,land]);
   B.focus(id,'Обзор с уступа',p,.46,-.75,17);return;
 }
 check(false,k,'Для обзорного уступа нужна свободная площадка',['Развести транспортный и смотровой маршруты']);
}
module.exports={cutting,overlook};
