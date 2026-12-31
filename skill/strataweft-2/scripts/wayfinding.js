'use strict';
const {move,round}=require('./core');
const {lerp,v,xy}=require('./space');
const {navRule}=require('./layers');
function approaches(s){
 return s.edges.flatMap(e=>{
   const points=[s.nodes[e.a].at,...e.via,s.nodes[e.b].at];
   return points.slice(1).map((b,i)=>[points[i],b]);
 });
}
function markerPosition(s,base){
 const {lineDistance}=require('./fittings'),walks=approaches(s);
 // Prefer the original shoulder. The sign must not block a diagonal approach
 // or the foot of the stairs when a narrow site compresses the fork.
 for(const [x,y] of [[-8.18,1.36],[-8.18,-1.36],[-7,1.6],[-7,-1.6],[-5.7,1.8],[-5.7,-1.8]]){
   const p=move(base,x,y);
   if(walks.every(([a,b])=>Math.max(a[2],b[2])<p[2]-1.16||Math.min(a[2],b[2])>p[2]+1.8||
       lineDistance(p,a,b)>.6))return p;
 }
 return null;
}
function restPosition(s,center){
 const {lineDistance}=require('./fittings'),walks=approaches(s);
 // Test the whole length, not only the midpoint, against the reserved
 // approaches including diagonal bypasses. Both sides fit a 9 H square.
 for(const [x,y]of [[2.53,2.21],[-2.53,2.21],[2.53,-2.21],[-2.53,-2.21]]){
    const p=move(center,x,y,.056);
    if(walks.every(([a,b])=>Math.max(a[2],b[2])<p[2]-1.1||Math.min(a[2],b[2])>p[2]+1.1||
      [-1,-.5,0,.5,1].every(k=>lineDistance(move(p,k,0),a,b)>.79)))return p;
 }
 return null;
}
function wayfinding(B,states,layout,L){
 const s=B.s;
 for(const site of s.sites){
   const k=site.id,q=layout[k],r=states[k],id=site.owner;
   require('./loggia').loggia(B,q,r,L);
   const links=s.links.filter(l=>l.a===k||l.b===k);
   const elevated=links.find(x=>x.kind==='bridge'),low=links.find(x=>x.kind==='channel');
   const square=B.locate(k,'square');
   const junction=links.map(x=>x.from).sort((a,b)=>B.order[a]-B.order[b])[1];
   const dock=r.ctx.services?.some(a=>a.water);
   const p=dock?restPosition(s,square.p):move(square.p,-.54,2.14,.056);
   if(navRule(B,L,'route.pause',{junction:links.length>1,flat:!!p},id)){
     const seat=B.entity('bench:'+k,'rest','Скамья у развилки',square.owner,p,
       {origin:junction,why:'Участники отдыхают на ровном краю, оставляя центр пути свободным.'});
     B.solid(seat,p,2.39,.56,.42,'timber');
     B.box(seat,move(p,0,.21,.39),2.4,.12,.5,'oak');
     const n=k+'.rest',target=move(p,0,p[1]<square.p[1]?.95:-.95);
     B.node(n,seat,target,'rest');B.edge(n,square.node,n,seat);
   }
   if(!navRule(B,L,'crossing.reveal',{bridge:!!elevated,underpass:!!low},id))continue;
   const side=elevated.a===k?1:-1;
   if(side<0)continue;
   const origin=B.order[elevated.from]>B.order[low.from]?elevated.from:low.from;
   const high=elevated.path[3],base=move(q.center,q.half-6.6,4.98,.064);
   const top=move(base,0,0,1.84);
   const view=B.entity('lookout:'+k,'overlook','Площадка двух дорог',id,top,
     {origin,why:'Перед развилкой различимы верхняя переправа и старое русло ниже неё. Вырез в парапете оставляет обе дороги в поле зрения.',
     connects:[elevated.owner,low.owner]});
   B.floorAt(view,top,4.3,3.07,'stone',1.94);
   const start=move(base,-6.21),land=move(top,-2.15);
   B.path(view,[start,land],1.72,'pale',{stairs:true});
   B.path(view,[square.p,move(start,-1.95,0,.072),start],1.76,'paving');
   for(const i of [-1,1]){
     B.solid(view,move(top,0,1.43*i),4.4,.28,.68,'pale');
     B.drum(view,move(top,2,1.41*i),.28,.25,1.28,'stone',8,{physics:'solid'});
     B.drum(view,move(top,2,1.41*i,1.28),.1,.42,.25,'gold');
   }
   B.solid(view,move(top,2.01,0),.25,2.6,.41,'stone');
   const n=k+'.vista';
   B.node(n,view,top,'vista');B.edge(n,square.node,n,view,[move(start,-1.95,0,.072),start,land]);
   B.focus(view,'Обе дороги',move(high,10,3,-1),-1.36,-.38,54);
   const shaft=markerPosition(s,base);
   if(!shaft)continue;
   const marker=B.entity('pointer:'+k,'marker','Медная развилка',id,shaft,
    {origin,why:'Светлая чаша отмечает шествие, тёмная балка указывает на служебный спуск.'});
   const at=s.entities[marker].at;
   B.solid(marker,at,.26,.26,1.69,'timber');
   B.box(marker,move(at,.27,0,1.3),1.03,.29,.19,'iron',{angle:.5});
   B.box(marker,move(at,.31,0,1.59),1.18,.22,.22,'brass',{angle:-.39});
 }
 for(const link of s.links)decorateCrossing(B,link,states,L);
}
function decorateCrossing(B,link,states,L){
 const pp=link.path,w=link.width,owner=link.owner;
 const alternate=link.kind==='channel',sacred=link.kind==='bridge';
 const legacy=states[link.a].values.remnant!=='rock'&&states[link.b].values.remnant!=='rock';
 const ribs=navRule(B,L,'route.lower',{underpass:alternate,legacy},owner);
 for(let i=0;i<pp.length-1;i++){
   const a=pp[i],b=pp[i+1],len=xy(a,b),theta=Math.atan2(b[1]-a[1],b[0]-a[0]);
   const offset=(p,d,z)=>move(p,-d*Math.sin(theta),d*Math.cos(theta),z);
   const span=i>=3&&i<7&&(sacred||alternate||i===4||!B.s.entities['saddle:'+link.a+'.'+link.b]);
   const n=Math.max(2,Math.ceil(len/(span?1.07:1.87)));
   if(span){
     for(const side of [-1,1]){
       const d=side*(w*.5-.04);
       B.run(owner,offset(a,d,-.11),offset(b,d,-.11),.17,.34,alternate?'iron':'brick');
     }
   }
   for(let j=1;j<n;j++){
     const p=lerp(a,b,j/n);
     if(!alternate||!span)B.box(owner,move(p,0,0,.005),.035,w*.95,.018,alternate?'iron':sacred?'base':'silt',{angle:theta});
     if(!span&&j%2===1)for(const side of [-1,1])B.box(owner,offset(p,w*.49*side,.006),len/n*.79,.12,.021,alternate?'iron':'pale',{angle:theta});
     if(!span||j%4!==1)continue;
     if(ribs&&i===5){
       for(const side of [-1,1])B.solid(owner,offset(p,side*w*.456,-.39),.29,.26,2.67,'iron',{angle:theta});
       B.box(owner,move(p,0,0,2.24),.4,w+.21,.34,'basalt',{angle:theta,physics:'solid'});
     }
     if(sacred&&j%8===1){
       const q=offset(p,w*.47,.27);
       B.drum(owner,q,.087,.067,2.54,'iron',6);
       B.box(owner,move(q,.19,0,1.16),.41,.06,1.18,'teal',{angle:theta});
       B.drum(owner,move(q,0,0,2.49),.2,.046,.39,'gold');
     }
   }
   if(sacred&&span&&(i===3||i===6)){
     const base=i===3?lerp(a,b,.42):lerp(a,b,.61);
     for(const side of [-1,1]){
       const p=offset(base,side*(w*.5+.26),-.54);
       B.drum(owner,p,.54,.47,4.38,'pale',8,{physics:'solid'});
       for(const z of [.44,3.27,4.28])B.drum(owner,move(p,0,0,z),.59,.61,.21,'brass',8);
       B.drum(owner,move(p,0,0,4.45),.65,.04,1.41,'slate',8);
     }
     B.run(owner,offset(base,-w*.5,3.04),offset(base,w*.5,3.04),.72,.65,'stone',{physics:'solid'});
     B.detail(owner,move(base,0,0,2.65),'seal',[.98,.72,.97],'gold',{angle:theta+Math.PI/2});
   }
 }
}
module.exports={wayfinding};
