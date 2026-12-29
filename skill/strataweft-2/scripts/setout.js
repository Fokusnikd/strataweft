'use strict';
const {round,check}=require('./core');
// Keep the author's ordering along the main street. Solve the intervals between
// fixed entries independently. A saved control point leaves room for both
// approaches, so that a new wing never moves a pinned crossing through a wall.
function fit(rows,s,centers=null){
 const n=rows.length;
 const minimum=rows.map((r,i)=>i?rows[i-1].half+r.half+Math.max(12,Math.ceil(Math.abs(rows[i-1].center[2]-r.center[2])*2.7)+4):0);
 const preferred=rows.map((r,i)=>i?rows[i-1].half+r.half+Math.max(34,Math.ceil(Math.abs(rows[i-1].center[2]-r.center[2])*4.5+14)):0);
 const left=rows.map(r=>r.entry?.[0]??-Infinity),right=rows.map(r=>r.entry?.[0]??Infinity);
 for(const link of s.links||[]){
   if(!link.via)continue;
   const a=rows.findIndex(z=>z.id===link.a),b=rows.findIndex(z=>z.id===link.b);
   if(Math.abs(a-b)!==1)continue;
   const i=Math.min(a,b),j=i+1;
   if(!rows[i].entry)right[i]=Math.min(right[i],Math.min(...link.via.map(p=>p[0]))-rows[i].half+.5);
   if(!rows[j].entry)left[j]=Math.max(left[j],Math.max(...link.via.map(p=>p[0]))+rows[j].half-.5);
 }
 for(let i=1;i<n;i++)left[i]=Math.max(left[i],left[i-1]+minimum[i]);
 for(let i=n-2;i>=0;i--)right[i]=Math.min(right[i],right[i+1]-minimum[i+1]);
 const pins=rows.map((q,i)=>q.entry?i:-1).filter(i=>i>=0);
 for(let i=0;i<n;i++){
   const r=rows[i],a=pins.filter(v=>v<i).at(-1),b=pins.find(v=>v>i);
   check(left[i]<=right[i]+1e-6,r.id,'Недостаточно места между закреплёнными подходами',
     ['Раздвинуть входы по X на '+Math.ceil(left[i]-right[i])+' H','Уточнить границы соседнего участка']);
   if(r.entry)continue;
   const before=r.center.slice(),low=i?Math.max(left[i],rows[i-1].center[0]+minimum[i]):left[i];
   let [x,y]=before;
   if(a!=null&&b!=null){
     const total=preferred.slice(a+1,b+1).reduce((u,v)=>u+v,0),share=preferred.slice(a+1,i+1).reduce((u,v)=>u+v,0)/total;
     const u=rows[a].entry,v=rows[b].entry;
     if(x<low||x>right[i]||Math.abs(v[0]-u[0]-total)>2)x=u[0]+(v[0]-u[0])*share;
     if(Math.abs(y-u[1])>=32||Math.abs(y-v[1])>=32)y=u[1]+(v[1]-u[1])*share;
   }else if(a!=null||b!=null){
     const p=rows[a??b].entry;
     if(x<low||x>right[i])x=p[0]+(a!=null?1:-1)*preferred.slice(Math.min(a??b,i)+1,Math.max(a??b,i)+1).reduce((u,v)=>u+v,0);
     if(Math.abs(y-p[1])>=32)y+=p[1];
   }
   // Saved centers are soft, and cannot overrule manual approaches.
   const saved=centers?.[r.id];
   if(saved&&saved[2]===before[2]&&saved[0]>=low&&saved[0]<=right[i]&&
      (!i||Math.abs(rows[i-1].center[1]-saved[1])<32)&&(b==null||Math.abs(rows[b].entry[1]-saved[1])<32)){
     x=saved[0];y=saved[1];
   }
   x=round(Math.min(right[i],Math.max(low,x)));y=round(y);
   if(before[0]!==x||before[1]!==y){
     r.center=[x,y,before[2]];
     r.shift={before,after:r.center,reason:'Свободная площадка смещена между сохранёнными опорами.'};
   }
 }
}
module.exports={fit};
