'use strict';
const {check,round,vec,move}=require('./core');
const {v,lerp,xy}=require('./space');
const {pointsFor}=require('./land');
function sideways(a,b,w){
 const l=xy(a,b);
 return v((a[1]-b[1])*w/l,(b[0]-a[0])*w/l,0);
}
function rail(B,owner,a,b,w,kind){
 const n=Math.ceil(xy(a,b)/2.24);
 for(const s of [-1,1]){
   const [dx,dy]=sideways(a,b,w*.48*s);
   const from=move(a,dx,dy),to=move(b,dx,dy);
   for(let i=0;i<n;i++){
     const p=lerp(from,to,i/n),q=lerp(from,to,(i+1)/n);
     B.solid(owner,move(p,0,0,-.24),.2,.2,.95,kind==='bridge'?'pale':'iron');
     B.run(owner,move(p,0,0,.61),move(q,0,0,.61),.125,.12,kind==='bridge'?'brass':'timber',{physics:'barrier'});
     if(kind==='bridge'&&i%3===0)B.drum(owner,move(p,0,0,.71),.065,.21,.16,'brass');
   }
 }
}
function ravine(B,a,b,water=true){
 const lo=a.bounds[2],hi=b.bounds[0];
 const low=Math.min(a.center[2],b.center[2]),z=low-7;
 const c=v((lo+hi)/2,(a.center[1]+b.center[1])/2,z);
 const id=B.entity('gorge:'+a.id+'.'+b.id,'ravine',water?'Каменное горло':'Сухая расселина','world',c,{why:'Обрыв разделяет площадки. Пересечь его можно по сохранившимся переходам.',confidence:'reconstruction',properties:{water}});
 const span=hi-lo,len=Math.max(a.north,b.north)+Math.abs(a.center[1]-b.center[1])+21;
 const reach=water&&[a,b].some(q=>q.waterline===z)?5.8:0;
 const body=move(c,0,-len*.5+18+reach*.5,-1.7);
 B.box(id,body,span+.25,len+reach,1.7,water?'water':'cliff',{physics:water?'water':'solid'});
 for(let n=0;n<46;n++){
   const r=B.rng('water',id,n);
   const x=c[0]+(span-1)*(r-.5),y=c[1]+16-len*B.rng('foam',id,n);
   if(n%3&&water)B.box(id,v(x,y,z+.01),.06,.3+r*1.9,.022,'foam');
   else B.drum(id,v(x,y,z-1.1),1.24+r,.66,1.4+.6*r,'rock',6,{angle:r});
 }
 for(const p of [a,b]){
   const side=p===a?1:-1;
   for(let i=1;i<len*.55;i++){
     const y=-i*1.72+18,t=B.rng(id,'cliff',i,p.id);
     const h=p.center[2]-z+1;
     B.drum(id,v((p===a?lo:hi)+side*.1,p.center[1]+y,z-1.2),2+.6*t,.52+t*.48,h-1.35*t,'cliff',5,{angle:t});
   }
 }
 return id;
}
function connect(B,a,b,r,link,ord=0) {
 const sa=B.s.nodes[a.id+'.square'],sb=B.s.nodes[b.id+'.square'];
 if(!sa||!sb)return;
 const kind=link.kind,overland=!!B.s.entities['saddle:'+a.id+'.'+b.id];
 const ps=pointsFor(a,b,link.tier==='lower'?'channel':kind,r.values.alignment,B.rng('bend',link.id));
 if(link.via){
   const via=link.a===a.id?link.via:link.via.slice().reverse();
   check(via.every((p,n)=>p[0]>(via[n-1]||ps[3])[0]+.25&&p[0]<ps[7][0]-.25&&p[2]>Math.min(a.center[2],b.center[2])-6),link.id,
     'Проверьте порядок опор и высоту настила над руслом',['Сохранить входы и перенести опоры','Изменить направление разбивки']);
   ps.splice(4,3,...via);
 }
 const id=B.entity('link:'+link.id,'crossing',link.name,'world',ps[5],
   {why:link.reason,role:kind,origin:link.from,connects:[a.id,b.id],confidence:link.via?'decision':'reconstruction'});
 const width=kind==='channel'?2.35:Math.max(2.6,Math.min(4.6,r.values.streetWidth+(kind==='bridge'?1:0)));
 const mat=kind==='channel'?'basalt':kind==='bridge'?'ivory':'gravel';
 const ownerA=B.entity('approach:'+link.id+'.a','street',link.name+' · '+a.name,'zone:'+a.id,ps[1],{origin:link.from,why:link.reason,route:id});
 const ownerB=B.entity('approach:'+link.id+'.b','street',link.name+' · '+b.name,'zone:'+b.id,ps[9],{origin:link.from,why:link.reason,route:id});
 B.path(ownerA,ps.slice(0,4),width,mat);B.path(ownerB,ps.slice(-4),width,mat);
 B.path(id,ps.slice(3,8),width,mat,{t:kind==='bridge'?.52:.3,stairs:kind==='channel'});
 const gateKey='close:'+link.id;
 // The test closure is a visible cross-section on a narrow deck, away from the other crossing.
 const a1=ps[4],b1=ps[5],mid=lerp(a1,b1,.49);
 B.solid(id,move(mid,0,0,-.18),.42,width+.65,2.53,'red',{show:gateKey,angle:Math.atan2(b1[1]-a1[1],b1[0]-a1[0]),physics:'barrier'});
 for(let i=3;i<7;i++){
   const start=ps[i],end=ps[i+1];
   if(!overland||i===4)rail(B,id,start,end,width,kind);
   if(kind==='bridge'){
     const lo=Math.min(a.center[2],b.center[2])-7;
     require('./relief').arc(B,id,start,end,start[2]-lo,end[2]-lo,width);
   }
   if(!overland&&(i===3||i===6)){
     const p=i===3?end:start;
     const low=Math.min(a.center[2],b.center[2])-7.1;
     for(const s of [-1,1]){
       const [dx,dy]=sideways(start,end,width*.39*s);
       B.drum(id,v(p[0]+dx,p[1]+dy,low),.55,.4,p[2]-low-.15,'stone',7,{physics:'solid'});
     }
   }
 }
 B.node(link.id+'.a',id,ps[3],'portal'); B.node(link.id+'.b',id,ps[7],'portal');
 B.edge(link.id+'.a',a.id+'.square',link.id+'.a',ownerA,ps.slice(1,3));
 B.edge(link.id,link.id+'.a',link.id+'.b',id,ps.slice(4,7),{hide:gateKey,link:link.id});
 B.edge(link.id+'.b',link.id+'.b',b.id+'.square',ownerB,ps.slice(8,-1));
 const length=ps.slice(1).reduce((s,p,i)=>s+Math.hypot(...p.map((n,j)=>n-ps[i][j])),0);
 B.s.links.push({...link,owner:id,a:a.id,b:b.id,path:ps,width,length:round(length),gate:gateKey});
 B.s.entities[id].properties={width,length:round(length),start:ps[3],end:ps[7]};
 B.focus(id,link.name,ps[5],-.38,-.62,Math.max(48,xy(ps[3],ps[7])+14));
}
module.exports={ravine,connect,rail};
