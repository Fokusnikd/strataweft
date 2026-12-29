'use strict';
const {check,move,round,distance}=require('./core');
const {v,xy,lerp}=require('./space');
const {Field}=require('./motion');
const {rail}=require('./crossing');
// The right of way is reserved for every date of a lot, including before
// construction. A future bridge may not pierce a house in an earlier view.
function spans(a,b,all){
 return Object.values(all).filter(q=>q.center[0]>a.center[0]&&q.center[0]<b.center[0]);
}
function ramp(B,q,side,margin){
 const field=new Field(B.s),start=B.s.nodes[q.id+'.square'].at;
 for(const shift of [2.35,3.02,4.7,6.3,8.1,-3.05,-5.85,-7.4]){
   const x=side*shift;
   const a=move(q.center,x,5.16,.089),b=move(q.center,x,8.87,.095),
         c=move(q.center,x,17.96,1.82),d=v(q.center[0]+x+side*3.3,margin,q.center[2]+2.36);
   const path=[start,a,b,c,d];
   const clear=path.slice(1).every((v,i)=>{
     const old=path[i],steps=Math.ceil(xy(old,v)/.16);
     for(let p=0;p<steps;p++){
       const u=lerp(old,v,p/steps);
       if(field.collision(u[0],u[1],u[2]+.13,1.24,.33))return false;
     }
     return true;
   });
   if(clear)return path;
 }
 check(false,q.id,'Нет полосы для внешнего обхода',['Сдвинуть передний двор','Снять привязку соседней службы']);
}
// Trace the outside of each occupied lot. Single long chords make separate bends
// collapse into one straight line, so keep a pair of shoulders per outcrop.
function contour(pa,pb,skipped,limit,peak){
 const trail=[],span=pb[0]-pa[0];
 for(const q of skipped){
   const t=(q.center[0]-pa[0])/span,datum=lerp(pa,pb,t)[2];
   const spread=Math.min(q.half*.91,span*.22);
   const lift=Math.min(peak+2,Math.max(-2.2,q.center[2]-datum+1.62));
   const reach=Math.min(14,spread*.62)+Math.min(3,Math.max(0,q.center[2]-datum)*.3);
   for(const [u,offset,z] of [[-1,0,.35],[-.48,.76,.8],[.11,1,1],[.66,.64,.68],[1,0,.3]]){
     const p=lerp(pa,pb,t+u*spread/span);
     trail.push(v(p[0],limit+4.8+reach*offset,p[2]+z*lift));
   }
 }
 return trail;
}
function shelf(B,owner,q,body){
 const x=q.center[0],half=Math.floor(q.half*.97),origin=x-half,cols=half*2;
 const lip=q.bounds[3],along=X=>{
   const i=Math.max(1,body.findIndex(p=>p[0]>=X));
   const a=body[i-1],b=body[i];
   return lerp(a,b,(X-a[0])/(b[0]-a[0]));
 };
 const crown=along(x);
 // Very remote, hand-placed control points keep their explicit supports.
 if(crown[1]-lip>55||crown[1]-lip<3)return null;
 const rows=Math.ceil(Math.max(...body.filter(u=>u[0]>=origin-3&&u[0]<=x+half+3).map(p=>p[1]),crown[1])+6-lip);
 if(rows>68)return null;
 const heights=[],cut={},id=B.entity('shelf:'+owner.slice(5)+'.'+q.id,'terrain','Выступ под обходом',owner,crown,
  {why:'Обход держится на скальном выступе. Овраг отделяет склон от дороги к воротам.',properties:{around:q.id}});
 let low=q.center[2]-9;
 for(let i=0;i<=cols;i++){
   const X=origin+i,[,y,top]=along(X);
   const trim=Math.abs((X-x)/half),side=3*Math.pow(trim,4);
   const crest=Math.max(1,y-lip),tip=crest+4.35-side+.5*Math.cos(X*.61);
   for(let j=0;j<=rows;j++){
     const sideFall=Math.min(4.16,Math.max(0,j-crest-1)*1.42);
     const s=Math.min(1,Math.max(0,(j-1)/Math.max(1,crest-3)));
     const ravine=4.7*Math.sin(Math.PI*s)**2;
     const high=q.center[2]-3.4;
     const z=high*(1-s)+(top-.47)*s-ravine-sideFall-
       (1-s)*(.4+2.1*B.rng(id,i,j))-.15*trim;
     heights[j*(cols+1)+i]=round(z);if(j<=tip+1)low=Math.min(low,z-1);
     if(i<cols&&j<rows&&j>tip)cut[j*cols+i]=true;
   }
   if(i>2&&i<cols-2&&i%3===0){
     const p=v(X,y+2.17,top-2.26);
     B.drum(id,move(p,0,0,-2),1.47,.85,2.93,'rock',6,{physics:'solid'});
     if(B.rng(id,'tree',i)>.42)B.detail(id,move(p,0,0,.84),'fir',[1.47,1.47,2.8+B.rng(i,id)*2.4],'pine');
   }
 }
 B.s.terrain.push({owner:id,p:[origin,lip],cols,rows,step:1,heights,cut,border:cut,mat:'heath',base:low});
 return [origin,x+half];
}
function rim(B,a,b,skipped,link){
 const maxY=Math.max(a.bounds[3],b.bounds[3],...skipped.map(q=>q.bounds[3]));
 // The eroded terrain extends beyond the occupied building lot. Use the
 // surveyed field's actual edge even when its low cells look like empty space.
 const margin=Math.max(maxY,...skipped.map(q=>q.terrain.p[1]+q.terrain.rows*q.terrain.step));
 const side=Math.max(maxY+7.8,margin+2.55);
 const left=ramp(B,a,1,side),right=ramp(B,b,-1,side);
 const pa=left.at(-1),pb=right.at(-1),peak=Math.min(4.6,xy(pa,pb)*.028);
 const via=link.via?(link.a===a.id?link.via:link.via.slice().reverse()):contour(pa,pb,skipped,side-4.8,peak);
 const mid=Math.floor(via.length/2);
 const body=[pa,...via,pb];
 for(let j=1;j<body.length;j++){
   const p=body[j-1],q=body[j];
   check(q[0]>p[0]+.5,link.id,'Опоры обхода меняют порядок / Reversed rim anchors');
   for(const site of skipped){
     const [x,y,X,Y]=site.bounds;
     if(q[0]<x-1.45||p[0]>X+1.45)continue;
     const sample=t=>lerp(p,q,Math.max(0,Math.min(1,(t-p[0])/(q[0]-p[0]))))[1];
     check(Math.min(sample(x-1.45),sample(X+1.45))>Y+1.45,link.id,
       'Закреплённый обход пересекает занятый участок · '+site.id,['Вынести промежуточные опоры за отметку Y '+round(Y+1.5)]);
   }
 }
 const id=B.entity('link:'+link.id,'crossing',link.name,'world',via[mid],{why:link.reason,role:link.kind,origin:link.from,connects:[a.id,b.id],
   properties:{via:'rim',around:skipped.map(q=>q.id),clearance:round(side-maxY),terrainEdge:round(margin)},confidence:link.via?'decision':'reconstruction'});
 const shelves=link.via?[]:skipped.map(q=>shelf(B,id,q,body)).filter(Boolean);
 const width=2.59,gate='close:'+link.id;
 const draw=(q,ps,suffix)=>{
   const key=link.id+'.'+suffix,ap=B.entity('approach:'+key,'street',link.name+' · '+q.name,'zone:'+q.id,ps[2],
     {why:link.reason,origin:link.from,route:id});
   B.path(ap,ps,width,'paving',{t:.24});
   for(const p of ps.slice(1))B.drum(ap,move(p,0,0,-.24),.37,.37,.24,'stone',12,{physics:'floor'});
   B.node(key,id,ps.at(-1),'portal');B.edge(key,q.id+'.square',key,ap,ps.slice(1,-1));
 };
 draw(a,left,'a');draw(b,right,'b');
 B.path(id,body,width,'stone',{t:.43});
 for(let i=1;i<body.length;i++){
   const start=body[i-1],end=body[i];
   const inset=Math.min(.21,1.52/xy(start,end));
   rail(B,id,i===1?lerp(start,end,inset):start,i===body.length-1?lerp(start,end,1-inset):end,width,'pass');
   const n=Math.ceil(xy(start,end)/9.6);
   const base=Math.min(a.center[2],b.center[2])-8;
   for(let k=0;k<n;k++){
     const p=lerp(start,end,k/n);
     const stop=lerp(start,end,(k+1)/n),mid=lerp(p,stop,.5);
     if(shelves.some(([X,Y])=>X<=p[0]&&stop[0]<=Y))continue;
     const foot=Math.min(base,p[2]-3.2,stop[2]-3.2);
     const dry=p[0]<a.bounds[2]||p[0]>b.bounds[0];
     B.drum(id,v(p[0],p[1],foot),dry?5.9:1.71,dry?2.34:1.28,p[2]-foot-.44,dry?'cliff':'stone',dry?7:8);
     B.drum(id,move(p,0,0,-1.39),1.43,1.86,.95,'pale',8);
     B.run(id,move(p,0,0,-2.17),move(mid,0,0,-.51),2.08,.52,'pale');
     B.run(id,move(mid,0,0,-.51),move(stop,0,0,-2.17),2.08,.52,'pale');
   }
   if(i<body.length-1)B.drum(id,move(end,0,0,-.43),.34,.34,.43,'stone',12,{physics:'floor'});
 }
 const centre=lerp(via[mid-1],via[mid],.52);
 B.solid(id,move(centre,0,0,-.08),.45,width+.45,2.23,'red',{physics:'barrier',show:gate,
    angle:Math.atan2(via[mid][1]-via[mid-1][1],via[mid][0]-via[mid-1][0])});
 B.edge(link.id,link.id+'.a',link.id+'.b',id,via,{hide:gate,link:link.id});
 const path=[...left,...via,...right.reverse()],length=round(path.slice(1).reduce((v,p,i)=>v+distance(path[i],p),0));
 B.s.links.push({...link,tier:'rim',owner:id,a:a.id,b:b.id,path,width,length,gate});
 Object.assign(B.s.entities[id].properties,{width,length,start:pa,end:pb});
 B.focus(id,link.name,via[mid],-.23,-.73,Math.max(53,xy(pa,pb)*1.04));
}
module.exports={spans,rim};
