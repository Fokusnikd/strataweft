/* Interpret geometric parts literally. There is no typology, site or story lookup in this file. */
const Studio=(()=>{
'use strict';
const {tint,blend}=Draw3D;
const ink={
 iron:0x354857,metal:0x758289,wood:0x975e3e,oak:0x9a633b,timber:0x654533,bark:0x3f3228,reed:0xc39b58,
 stone:0xd1b893,brick:0x994e3e,copper:0xbb6d3d,bronze:0xb3884c,brass:0xdaa255,gold:0xffce71,
 clay:0xd18960,fibre:0xd79450,earth:0xa87148,basalt:0x626877,plaster:0xe8d3aa,concrete:0x9b9e94,
 alloy:0x759192,ceramic:0xdbd2be,steel:0x526977,zinc:0x587280,thatch:0xb98b47,tile:0xae4e31,slate:0x315467,
 pine:0x205647,leaf:0x658547,grass:0x7f9864,heath:0x92985f,moss:0x668565,sand:0xccac78,snow:0xe0e5d8,
 paving:0xc5af8d,flag:0x9e8d7b,inlay:0xd4b995,gravel:0xd5ad78,cliff:0x56565b,rock:0x72716b,
 pale:0xe4cca7,paleStone:0xdfd7bb,base:0x7f776c,ivory:0xe9cf9d,water:0x258899,foam:0x8ad6cc,silt:0x826751,
 glass:0x23404a,red:0xc8462e,rug:0xb66140,teal:0x297276,gate:0x613f34,black:0x152332,light:0xffda83,white:0xf8e7c7
};
function land(M,t){
 const [x,y]=t.p,s=t.step,c=ink[t.mat],stride=t.cols+1;
 const point=(i,j)=>[x+i*s,y+j*s,t.heights[j*stride+i]];
 const edge=(a,b,i)=>{
  const m=[a[0],a[1],a[2]-.38],n=[b[0],b[1],b[2]-.38];
  M.quad(a,b,n,m,tint(c,.77));
  M.quad(m,n,[b[0],b[1],t.base],[a[0],a[1],t.base],tint(ink.cliff,.9+(i%4)*.051));
 };
 for(let j=0;j<t.rows;j++)for(let i=0;i<t.cols;i++){
   if(t.cut[j*t.cols+i])continue;
   const a=point(i,j),b=point(i+1,j),d=point(i+1,j+1),e=point(i,j+1);
   const noise=.977+Math.sin(i*.74+j*.28)*.034+Math.sin(i*4.55+j*28.78)*.023;
   const slope=Math.abs(a[2]-d[2])+Math.abs(b[2]-e[2]);
   const col=tint(blend(c,ink.rock,Math.min(1,slope*.4)),noise);
   M.tri(a,b,d,col);M.tri(a,d,e,tint(col,.991));
   const k=j*t.cols+i;
   if(!i||t.border?.[k-1])edge(e,a,j);if(i===t.cols-1||t.border?.[k+1])edge(b,d,j);
   if(!j||t.border?.[k-t.cols])edge(a,b,i);if(j===t.rows-1||t.border?.[k+t.cols])edge(d,e,i);
 }
}
function roof(M,t,c){
 const [x,y,z]=t.p,[w,d,h]=t.size,b=M.rect(x,y,z,w,d);
 if(t.shape==='flat'){
   M.block(x,y,z,w,d,.17,c);
   for(const j of [-1,1]){
     M.block(x,y+j*(d-.16)/2,z+.17,w,.15,.29,tint(c,1.23));
     M.block(x+j*(w-.16)/2,y,z+.17,.15,d,.29,tint(c,1.23));
   }
   M.block(x-.12*w,y,z+.17,w*.41,d*.55,.32,tint(c,.67));
   for(let i=-1;i<2;i++)M.block(x-.12*w+i*.106*w,y,z+.49,.046*w,d*.47,.06,ink.glass);
   return;
 }
 if(t.shape==='cupola'){
   M.block(x,y,z,w,d,.25,c);
   const r=Math.min(w,d)*.49;
   M.drum(x,y,z+.19,r,r*.8,h*.64,c,12);
   M.drum(x,y,z+.19+h*.64,r*.8,.24,h*.36,tint(c,1.09),12);
   M.drum(x,y,z+h+.19,.21,.08,.86,ink.brass);return;
 }
 if(t.shape==='barrel'){
   const n=7,j=t.along,sh=j?w:d,rad=Math.min(h,sh*.48);
   const end=(u,s)=>[x+(j?Math.cos(u)*sh/2:s*w/2),y+(j?s*d/2:Math.cos(u)*sh/2),z+Math.sin(u)*rad];
   for(let k=0;k<n;k++){
     const a=Math.PI*k/n,b=Math.PI*(k+1)/n;
     M.quad(end(a,-1),end(b,-1),end(b,1),end(a,1),tint(c,1-.014*k));
     for(const t of [-1,1])M.tri(end(a,t),end(b,t),[x+(!j?t*w/2:0),y+(j?t*d/2:0),z],ink.stone);
   }return;
 }
 if(t.shape==='hip'){for(let i=0;i<4;i++)M.tri(b[i],b[(i+1)%4],[x,y,z+h],tint(c,1.08-.052*i));return}
 const j=t.along?0:1;
 const a=[x+(j?w/2:0),y+(j?0:-d/2),z+h],f=[x-(j?w/2:0),y+(j?0:d/2),z+h];
 M.tri(b[j],b[j+1],a,ink[t.trim]||ink.timber);
 M.tri(b[j+2],b[(j+3)%4],f,ink[t.trim]||ink.timber);
 M.quad(b[j+1],b[j+2],f,a,tint(c,.86));M.quad(b[(j+3)%4],b[j],a,f,c);
 M.beam(a,f,.12,.12,tint(c,1.39));
 const n=Math.max(2,Math.floor((j?w:d)*.69));
 for(let i=1;i<n;i++){
   const q=i/n;
   const mid=(u,v)=>u.map((g,k)=>g+(v[k]-g)*q+(k===2?.028:0));
   const tip=mid(a,f);
   M.beam(mid(b[j+1],b[j+2]),tip,.045,.04,tint(c,.67));
   M.beam(mid(b[j],b[(j+3)%4]),tip,.045,.04,tint(c,.77));
 }
}
function prop(M,t,c,unknown){
 const [x,y,z]=t.p,[w,d,h]=t.size,a=t.angle||0,co=Math.cos(a),si=Math.sin(a),trim=ink[t.trim]||ink.timber;
 const box=(u,v,g,W,D,H,col,top=1)=>M.block(x+u*co-v*si,y+u*si+v*co,z+g,W,D,H,col,a,top);
 const ring=(r,q,n,g,col,start=0)=>M.drum(x,y,z+start,r,q,g,col,n,a);
 const at=(u,v,g)=>[x+u*co-v*si,y+u*si+v*co,z+g];
 switch(t.model){
 case 'fir':case 'tree':case 'shrub':{
   const fir=t.model==='fir',q=Math.min(w*.5,h*.36);
   M.shadow(x,y,z,q*1.22,q*.91,0x485843);
   if(fir)for(let i=0;i<3;i++)ring(q*(1-i*.19),.045,7,h*.47,tint(c,.86+i*.13),h*(.19+.19*i));
   else{
     ring(q*.61,q,7,h*.31,c,h*.32);ring(q,.13*q,7,h*.37,tint(c,1.14),h*.63);
     M.drum(x+q*.51,y+q*.21,z+h*.48,q*.72,.12,h*.39,tint(c,1.08),6);
   }break;
 }
 case 'window':case 'screen':{
   const arch=['arch','round','porthole','iris'].includes(t.form);
   const hh=arch?h*.72:h;
   box(0,0,0,w+.19,d,hh+.06,trim);
   box(0,0,.09,w,d+.036,hh-.1,c);
   if(arch)for(const side of [-1,1]){
     M.tri(at(-w/2,d*side*.6,hh),at(w/2,d*side*.6,hh),at(0,d*side*.6,h),c);
   }
   box(0,0,hh*.4,w+.12,d+.063,.065,trim);
   const n=t.model==='screen'?5:t.form==='screen'?3:1;
   for(let i=0;i<n;i++)box((i/(n+1)-.5+1/(n+1))*w,0,.05,.054,d+.088,hh-.05,trim);
   box(0,0,-.03,w+.26,d+.15,.088,ink.pale);break;
 }
 case 'arch':{
   const j=11;
   for(let i=0;i<j;i++){
      const pt=(n,r)=>at(Math.cos(Math.PI*n/j)*w*.5*r,.13,h*Math.sin(Math.PI*n/j)*r);
      M.quad(pt(i,.8),pt(i+1,.8),pt(i+1,1),pt(i,1),i%2?c:tint(c,.84));
      M.tri(pt(i,.8),pt(i+1,.8),at(0,.092,0),ink.bark);
   }
   break;
 }
 case 'rose':{
   for(let i=0;i<12;i++){
     const pt=(i,r)=>at(Math.cos(i*Math.PI/6)*w*.5*r,d*.5,h*.5*Math.sin(i*Math.PI/6)*r);
     M.quad(pt(i,1),pt(i+1,1),pt(i+1,.86),pt(i,.86),c);
     M.tri(pt(i,.86),pt(i+1,.86),pt(0,0),i%2?ink.glass:ink.teal);
     M.tri(pt(i*.999,.31),pt(i+.53,.73),pt(i+1,.31),ink.gold);
   }
   box(0,d*.54,-.17,.34,.08,.34,ink.light);break;
 }
 case 'cabinet':{
   const door=ink[t.door]??c,work=t.emblem==='stamp';
   box(0,0,.05,w,d,h-.12,c);
   box(0,0,0,w+.09,d+.08,.1,tint(c,.69));
   box(0,0,h-.09,w+.12,d+.09,.112,work?ink.iron:tint(c,.72));
   for(const side of [-1,1]){
     box(side*w*.235,d*.5,.14,w*.445,.075,h-.32,tint(door,1.14));
     for(let i=0;i<2;i++)box(side*w*.235,d*.56,.24+h*i*.405,w*.34,.064,h*.31,tint(door,.79));
     for(const f of [.22,.75])box(side*w*.418,d*.56,h*f,.16,.087,.069,'worn'===t.condition?ink.iron:ink.brass);
     box(side*w*.076,d*.65,h*.49,.056,.082,.145,ink.brass);
   }
   if(work){
     box(0,d*.62,h*.68,.28,.077,.203,ink.iron);
     for(const j of [-1,1])box(j*.049,d*.694,h*.709,.027,.02,.13,ink.gold);
   }
   if(t.locked)box(0,d*.71,h*.4,.165,.095,.19,ink.gold);
   if(t.condition==='worn')for(let n=0;n<4;n++)box(w*.239,d*.63,h*(.13+n*.036),.09+n*.037,.026,.029,ink.pale);
   break;
 }
 case 'statue':{
   const scale=h/3.26;
   ring(w*.78,w*.72,8,h*.17,ink.stone);
   ring(w*.64,w*.68,8,h*.075,ink.brass,h*.17);
   ring(w*.52,w*.53,8,h*.17,ink.stone,h*.245);
   ring(w*.58,w*.54,8,h*.058,ink.pale,h*.415);
   ring(w*.43,w*.22,8,h*.291,c,h*.473);
   ring(w*.19,w*.36,7,h*.101,tint(c,1.13),h*.755);
   ring(w*.14,w*.192,8,h*.094,tint(c,1.23),h*.856);
   ring(w*.21,.055,8,h*.067,tint(c,.79),h*.936);
   for(let s of [-1,1]){
     M.beam(at(s*.29,0,h*.84),at(s*.36,.16,h*.765),.17,.16,c);
     if(t.condition!=='damaged'||s===1)M.beam(at(s*.36,.16,h*.765),at(s*.16,.49,h*.815),.138,.147,c);
   }
   M.drum(x-si*.47,y+co*.47,z+h*.792,.128,.37,.214*scale,ink.gold,10);
   M.drum(x-si*.47,y+co*.47,z+h*.792+.217*scale,.322,.322,.014,ink.teal,10);
   for(const s of [-1,1])box(s*.095,w*.54,h*.305,.039,.037,.18,ink.bronze);
   break;
 }
 case 'chest':{
   box(0,0,0,w,d,h*.61,c);
   box(0,t.open?-d*.48:0,h*.62,w+.02,t.open?.09:d+.035,t.open?d:h*.35,tint(c,1.18),t.open?1:.93);
   for(const s of [-1,1])box(s*w*.33,0,0,.086,d+.055,t.open?h*.65:h,ink.iron);
   box(0,d*.5,h*.35,.18,.09,.21,ink.brass);
   if(t.open)box(0,0,h*.61,w*.65,d*.73,.025,ink.black);break;
 }
 case 'seal':case 'wheel':{
   const n=t.model==='seal'?6:12;
   for(let i=0;i<n;i++){
     const u=i*Math.PI*2/n,v=(i+1)*Math.PI*2/n;
     const pt=(t,r)=>at(w*Math.cos(t)*r,d*.5,h*(.5+Math.sin(t)*r));
     M.quad(pt(u,.49),pt(v,.49),pt(v,.34),pt(u,.34),c);
     if(i%2===0)M.tri(pt(u,.47),pt(v,.43),at(0,d*.5,h*.5),c);
   }
   box(0,0,h*.37,w*.24,d,h*.24,ink.gold);break;
 }
 default: unknown.add('prop · '+t.model+' · '+t.owner);box(0,0,0,w,d,h,0xc76f94);
 }
}
function build(scene,cutaway=false){
 const M=Draw3D.mesh(),unknown=new Set();
 for(const t of scene.terrain){
   M.group(t.owner,t.base,0,'terrain');
   if(!Object.hasOwn(ink,t.mat))unknown.add('terrain · '+t.mat+' · '+t.owner);
   land(M,Object.hasOwn(ink,t.mat)?t:{...t,mat:'rock'});
 }
 let last;
 const floors=new Map(scene.sites.map(z=>[z.id,z.entry[2]]));
 const trim=new Set(['room','door','facade','finish','portal','level','wing','outbuilding','exterior','motif','keep']);
 for(let t of scene.parts){
   if(t.layer==='collision')continue;
   if(cutaway){
     const e=scene.entities[t.owner];
     if(e&&trim.has(e.kind)&&floors.has(e.site)&&!(t.level>0)){
       const plane=floors.get(e.site)+1.06;
       if(t.p[2]>plane+.02||['arch','window','screen','rose'].includes(t.model))continue;
       if(t.type==='box'&&t.p[2]+t.size[2]>plane&&t.p[2]<plane){
         t={...t,size:[t.size[0],t.size[1],plane-t.p[2]]};
       }
       if(t.type==='drum'&&t.p[2]+t.size[2]>plane&&t.p[2]<plane){
         t={...t,size:[t.size[0],t.size[1],plane-t.p[2]]};
       }
     }
   }
   const k=t.owner+'|'+(t.layer||'body')+'|'+(t.show||'')+'|'+(t.hide||'')+'|'+(t.level||0);
   if(k!==last){
     const m=M.group(t.owner,t.p[2],t.level||0,t.layer||'body');
     m.show=t.show;m.hide=t.hide;last=k;
   }
   const c=ink[t.mat]??0xc76f94;
   if(!Object.hasOwn(ink,t.mat))unknown.add(t.mat);
   const [x,y,z]=t.p,[w,d,h]=t.size||[];
   if(t.type==='box')M.block(x,y,z,w,d,h,c,t.angle||0);
   else if(t.type==='run')M.beam(t.p,t.end,t.w,t.d,c);
   else if(t.type==='drum')M.drum(x,y,z,w,d,h,c,t.n,t.angle);
   else if(t.type==='roof'){
     if(!['flat','hip','barrel','gable','cupola'].includes(t.shape))unknown.add('roof · '+t.shape+' · '+t.owner);
     roof(M,t,c);
   }
   else if(t.type==='prop')prop(M,t,c,unknown);
   else unknown.add(t.type);
 }
 return {batches:M.batches,unknown:[...unknown]};
}
return {build,ink};
})();
