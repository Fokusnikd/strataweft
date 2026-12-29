/* Draw the same NW–SE split, obstacles, landmarks and headroom used by Land. */
function landscapeArt(g,state,M,tree){
 const {tri,quad,group,block:B,beam,drum:D}=M,{point,lerp,dist}=Spatial,{tint}=Draw3D;
 const t=g.land,{x,y,w,h,cell,heights:H,cells,waterline:bed}=t;
 const vertex=(i,j)=>[x+i*cell,y+j*cell,H[j*(w+1)+i]-.048];
 const basalt=0x48565d,brass=0xd0a053,plaster=0xd4b994,green=0x46b7ae;
 group('world:root',null,null,'sea');
 for(let i=0;i<w;i+=4)for(let j=0;j<h;j+=4){
  const X=x+i*cell,Y=y+j*cell,b=cell*4;
  const k=(i*91+j*17)%13;
  quad([X,Y,bed],[X+b,Y,bed],[X+b,Y+b,bed],[X,Y+b,bed],tint(0x2b6576,.96+.035*Math.sin(i*.5+j*.14)));
  for(let a=0;a<3;a++){
   const u=X+1+(k*3+a*9)%5,v=Y+.6+((k+a*4)%10)*.68;
   beam([u,v,bed+.015],[u+.28+(k+a)%4*.5,v+.06,bed+.022],.08,.02,0x5091a1);
  }
 }
 for(const id of Object.keys(g.zones)){
  group('zone:'+id,id,null,'ground');
  const [high,low,foliage]=t.climate?.[id]?.colors||[0x879468,0x58796a,0x245247];
  for(let n=0;n<cells.length;n++){
   if(cells[n]!==id)continue;
   const i=n%w,j=Math.floor(n/w),a=vertex(i,j),b=vertex(i+1,j),c=vertex(i+1,j+1),d=vertex(i,j+1);
   const relief=Math.max(a[2],b[2],c[2],d[2])-Math.min(a[2],b[2],c[2],d[2]);
   const col=tint(relief>1.15?0x746d60:a[2]>1?high:low,.9+.06*Math.cos(i*.32+j*.28)+.018*(n%6));
   tri(a,b,c,col);tri(a,c,d,tint(col,.965+(n*13%7)*.012));
   for(const [p,q,v] of [[a,b,n-w],[b,c,n+1],[c,d,n+w],[d,a,n-1]])if(!cells[v]){
    const cut=(p,h)=>[p[0],p[1],h];
    const u=cut(p,bed),v1=cut(q,bed);
    const out=(a,z)=>[a[0]+(q[1]-p[1])*.09,a[1]-(q[0]-p[0])*.09,z];
    const span=Math.min(.42,Math.abs(bed-p[2])*.32);
    const m=out(p,p[2]-span),r=out(q,q[2]-span);
    quad(p,q,r,m,0x83765f);
    quad(m,r,v1,u,tint(0x54555b,.84+.047*(n%8)));
    if(n%2&&p[2]-bed>2)D(m[0],m[1],bed,.95,.53,p[2]-bed-.79,0x5d5b59,5);
    beam(u,v1,.29,.07,0x74a19c);
   }
  }
  for(const o of t.objects)if(o.zone===id){
   if(o.kind==='pine')tree(...o.p,o.height,foliage);
   else D(...o.p,.63,.39,o.height*.39,0x687476,5);
  }
 }
 if(t.under){
  const Z=t.under.from;
  group('zone:'+Z,Z,null,'conduit');
  for(let i=1;i<t.trail.length;i++){
   const a=t.trail[i-1],b=t.trail[i],n=Math.ceil(dist(a,b)/.9);
   if(i===1&&Spatial.inside(g.spaces[t.under.source],b))continue;
   const on=v=>point(Land.sample(t,...v).p,2,.012);
   const dx=(b[1]-a[1])/dist(a,b),dy=(a[0]-b[0])/dist(a,b);
   for(let j=0;j<n;j++){
    const p=on(lerp(a,b,j/n)),q=on(lerp(a,b,(j+1)/n));
    beam(p,q,1.45,.073,j%3?0xba9c75:0xb49878);
    for(const sign of [-1,1]){
     const shift=v=>[v[0]+dx*sign*.84,v[1]+dy*sign*.84,v[2]+.05];
     beam(shift(p),shift(q),.14,.18,j%6?basalt:brass);
    }
   }
  }
  group('zone:'+Z,Z,null,'wall');
  for(const {p:[x,y,z],span,clear,depth} of t.hollows){
   for(const sign of [-1,1]){
    B(x+sign*span/2,y,z-.29,.65,depth,clear+.3,basalt);
    for(const n of [-1,1])B(x+sign*span/2,y+n*1.7,z,.82,.24,clear,0x998167);
    B(x+sign*1.72,y,z+1.83,.65,depth,.38,0x88745a);
   }
   B(x,y,z+clear,span+.62,depth,.37,basalt);
   for(const dx of [-1.93,1.93])D(x+dx,y,z+1,.14,.1,.29,0xffad4d,5);
  }
 }
 for(const f of t.features){
  const [x,y,z]=f.p,h=f.height;
  group(f.id,f.id.slice(5),null,f.role==='shaft'?'conduit':'landmark');
  const disk=(a,r,s,v,c,n=8)=>D(x,y,z+a*h,r,s,h*v,c,n);
  const box=(a,w,d,v,c)=>B(x,y,z+a*h,w,d,v*h,c);
  if(f.role==='shaft'){
   disk(0,.47,.37,.86,basalt);disk(.86,.48,.45,.12,brass);disk(.98,.29,.29,.04,green);
  }else if(f.role==='procession'){
   box(0,1.88,1.88,.11,basalt);box(.11,1.7,1.7,.07,brass);
   disk(.17,.81,.51,.53,plaster,10);
   for(let j=0;j<6;j++)disk(.2+.085*j,.8-j*.045,.83-j*.045,.018,0x987559,10);
   disk(.7,.64,1.05,.08,basalt);disk(.78,1.09,1.09,.036,brass);
   if(f.cup){disk(.816,.32,1.56,.155,0xb06732,12);disk(.971,1.62,1.62,.034,brass,12);disk(1.006,1.43,1.43,.006,green,12)}
   else disk(.816,1.23,.08,.2,0x456364);
  }else if(f.role==='cooperative'){
   disk(0,1,1,.4,basalt);disk(.4,1,1.18,.08,plaster);disk(.481,.96,.96,.015,state.won()?green:0x343f40);
   for(const i of [-1,1])B(x+i*.73,y-.41,z+1.57,.22,.35,1.69,plaster);
   box(.92,2,.8,.1,brass);B(x,y,z+1.7,.2,.21,1.48,basalt);
  }else if(f.role==='industry'){
   disk(0,1,.6,.85,0x9e5237);disk(.84,.67,.69,.16,basalt);disk(.93,.7,.71,.04,plaster);
  }else if(f.role==='compute'){
   box(0,1.38,1.65,.99,basalt);
   for(let i=0;i<13;i++)box(.04+i*.077,1.7,1.9,.023,i%4?0x90acaf:green);
  }else{
   box(0,1.64,1.68,.84,plaster);box(.84,2,2,.07,basalt);disk(.91,1.25,.23,.14,brass,4);
   for(let i=0;i<4;i++)B(x,y+.85,z+h*(.09+.185*i),.82,.09,.35,basalt);
  }
 }
 for(const f of Object.values(g.finds)){
  const [x,y,z]=f.p;
  group(f.id,f.zone,g.spaces[f.owner].level,'control');
  if(f.kind==='secret_walls'){
   B(x+.75,y-.76,z,.14,1.64,2.17,0x826d56);
   B(x+.21,y-.76,z+2.12,1.26,1.65,.13,0x715946);
   if(!state.has(f.id)){
    for(let i=0;i<6;i++)B(x+.13,y,z+i*.35,1.15,.18,.34,i%2?0x927e69:0x937c5d);
    for(let i of [0,1,3,4])B(x-.24+i*.2,y+.099,z+.91,.054,.04,.052,brass);
   }
  }else if(f.kind==='devices'){
   D(x,y,z,.34,.21,.51,basalt);
   D(x,y,z+.51,.47,.47,.1,state.has(f.id)?green:0xff8c3d,10);
   for(const i of [0,1,2])B(x,y,z+.62,.95,.08,.06,brass,i*Math.PI/3);
  }else if(!f.carrier)D(x,y,z,.28,.19,.37,brass);
 }
 for(const v of Object.values(g.markers))if(v.rule==='mounted-part'||v.rule==='floor-mark'){
  group(v.id,v.zone,g.spaces[v.owner].level,'control');
  const [x,y,z]=v.p;
  for(const n of [-1,1])B(x+.054*n,y+.019,z+.018,.05,v.carrier?.062:.33,v.carrier?.18:.026,0xffb339);
 }
}
