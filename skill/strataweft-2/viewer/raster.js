/* Flat shaded triangle renderer. Pixel-depth and picking share a single coverage test.
   Mesh batches are immutable between style or world-state changes. */
const Draw3D=(()=>{
'use strict';
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
function rgb(hex){
 if(typeof hex==='number')return hex;
 return parseInt(hex.replace('#',''),16);
}
function tint(c,scale=1,light=0){
 c=rgb(c);
 return (clamp((c>>16)*scale+light,0,255)<<16)|(clamp((c>>8&255)*scale+light,0,255)<<8)|clamp((c&255)*scale+light,0,255);
}
function blend(a,b,t){
 a=rgb(a);b=rgb(b);
 return (((a>>16)*(1-t)+(b>>16)*t)<<16)|(((a>>8&255)*(1-t)+(b>>8&255)*t)<<8)|((a&255)*(1-t)+(b&255)*t);
}
const tau=Math.PI*2;
function mesh(){
 const batches=[];
 let current;
 function group(id,z,level,layer='solid'){
  current={id,z,level,layer,tris:[],lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity]};
  batches.push(current);
  return current;
 }
 function tri(a,b,c,col){
  const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2],l=c[0]-a[0],m=c[1]-a[1],n=c[2]-a[2];
  let x=v*n-w*m,y=w*l-u*n,z=u*m-v*l;
  const s=Math.hypot(x,y,z)||1;
  if(z<0){x=-x;y=-y;z=-z}
  const shade=.80+.322*((-x*.54+y*.28+z*.78)/s);
  current.tris.push(...a,...b,...c,tint(col,shade));
  for(const p of [a,b,c])for(let k=0;k<3;k++){
   current.lo[k]=Math.min(current.lo[k],p[k]);current.hi[k]=Math.max(current.hi[k],p[k]);
  }
 }
 function quad(a,b,c,d,col){tri(a,b,c,col);tri(a,c,d,col)}
 function join(a,b,col,facets=0){
  for(let i=0;i<a.length;i++){
   const j=(i+1)%a.length;
   quad(a[i],a[j],b[j],b[i],facets?tint(col,1+((i*13%5)-2)*facets):col);
  }
 }
 function cap(points,col){
  for(let i=1;i<points.length-1;i++)tri(points[0],points[i],points[i+1],col);
 }
 function rect(x,y,z,w,d,angle=0){
  const a=Math.cos(angle),b=Math.sin(angle);
  return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[x+(a*i*w-b*j*d)*.5,y+(b*i*w+a*j*d)*.5,z]);
 }
 function block(x,y,z,w,d,h,col,angle=0,top=1){
  if(w<=0||d<=0||h<=0)return;
  const a=rect(x,y,z,w,d,angle),b=rect(x,y,z+h,w*top,d*top,angle);
  join(a,b,col);cap(b,col);cap(a,tint(col,.62));
 }
 function ring(x,y,z,r,sides,angle=0,ry=r){
  const out=[];
  for(let k=0;k<sides;k++)out.push([x+r*Math.cos(k*tau/sides+angle),y+ry*Math.sin(k*tau/sides+angle),z]);
  return out;
 }
 function drum(x,y,z,r,R,h,c,sides=8,angle=.18){
  const a=ring(x,y,z,r,sides,angle),b=ring(x,y,z,R,sides,angle);
  for(const p of b)p[2]+=h;
  join(a,b,c,.037);cap(b,c);cap(a,tint(c,.64));
 }
 function beam(a,b,width,depth,col){
  const d=Math.hypot(b[1]-a[1],b[0]-a[0])||1;
  const x=(b[1]-a[1])*width*.5/d,y=(a[0]-b[0])*width*.5/d;
  const front=(p,s)=>[p[0]+s*x,p[1]+s*y,p[2]];
  const top=[front(a,1),front(b,1),front(b,-1),front(a,-1)],bot=top.map(([x,y,z])=>[x,y,z-depth]);
  join(bot,top,col);cap(top,col);cap(bot,tint(col,.66));
 }
 const shadow=(x,y,z,w,d,c)=>cap(ring(x,y,z+.012,w,9,0,d),c);
 return {batches,group,tri,quad,join,cap,rect,block,ring,drum,beam,shadow};
}
// Cache an orthographic light map until visibility or a physical state changes.
// The same clipped triangles supply colour, lighting, depth and the object under the cursor.
function sunlight(batches){
 let x1=Infinity,x2=-Infinity,y1=Infinity,y2=-Infinity;
 for(const m of batches){
  x1=Math.min(x1,m.lo[0]+.79*m.lo[2]);x2=Math.max(x2,m.hi[0]+.79*m.hi[2]);
  y1=Math.min(y1,m.lo[1]-.53*m.hi[2]);y2=Math.max(y2,m.hi[1]-.53*m.lo[2]);
 }
 if(!(x2>x1&&y2>y1))return null;
 const scale=Math.min(22,1980/(x2-x1),1430/(y2-y1)),W=Math.ceil((x2-x1)*scale+4),H=Math.ceil((y2-y1)*scale+4);
 const originX=x1-1/scale,originY=y1-1/scale;
 const D=new Float32Array(W*H).fill(-Infinity);
 for(const m of batches){
   const t=m.tris;
   for(let i=0;i<t.length;i+=10){
     const a=t[i+2],b=t[i+5],c=t[i+8];
     const x=(t[i]+.79*a-originX)*scale,y=(t[i+1]-.53*a-originY)*scale;
     const xB=(t[i+3]+.79*b-originX)*scale,yB=(t[i+4]-.53*b-originY)*scale;
     const xC=(t[i+6]+.79*c-originX)*scale,yC=(t[i+7]-.53*c-originY)*scale;
     const u=xB-x,v=yB-y,r=xC-x,s=yC-y,area=u*s-r*v;
     if(Math.abs(area)<.008)continue;
     const xx=Math.ceil(Math.min(x,xB,xC)),yy=Math.ceil(Math.min(y,yB,yC));
     const dx=Math.floor(Math.max(x,xB,xC)),dy=Math.floor(Math.max(y,yB,yC));
     const A=s/area,B=-r/area,C=-v/area,F=u/area;
     for(let j=yy;j<=dy;j++){
       let n=(xx-x)*A+(j-y)*B,q=(xx-x)*C+(j-y)*F,idx=j*W+xx;
       for(let k=xx;k<=dx;k++,idx++,n+=A,q+=C)if(n>=-.00001&&q>=-.00001&&n+q<1.00001){
         const z=a+n*(b-a)+q*(c-a);
         if(z>D[idx])D[idx]=z;
       }
     }
   }
 }
 return {originX,originY,W,H,D,scale};
}
function raster(canvas){
 let lightmap,shadowKey,savedBatches;
 const ctx=canvas.getContext('2d',{alpha:false});
 let x0,y0,z0,ca,sa,cp,sp,ortho,focal,scale,W,H,img,pixels,Z,hit,ids=[],sun=1,fog,night;
 const nd=.035;
 function project(x,y,z){
  const d=depth(x,y,z);
  const k=ortho?scale:focal/Math.max(nd,d);
  return [W*.5+((x-x0)*ca+(y-y0)*sa)*k,H*.5+(((x-x0)*sa-(y-y0)*ca)*sp-(z-z0)*cp)*k,d];
 }
 function depth(x,y,z){return ((x-x0)*sa-(y-y0)*ca)*cp+(z-z0)*sp}
 function paint(x0,y0,z0,x1,y1,z1,x2,y2,z2,color,id){
  const minX=Math.max(0,Math.ceil(Math.min(x0,x1,x2))),maxX=Math.min(W-1,Math.floor(Math.max(x0,x1,x2)));
  const minY=Math.max(0,Math.ceil(Math.min(y0,y1,y2))),maxY=Math.min(H-1,Math.floor(Math.max(y0,y1,y2)));
  if(minX>maxX||minY>maxY)return;
  const ux=x1-x0,uy=y1-y0,vx=x2-x0,vy=y2-y0,area=ux*vy-uy*vx;
  if(Math.abs(area)<1e-6)return;
  const Ux=vy/area,Uy=-vx/area,Vx=-uy/area,Vy=ux/area;
  const dz=Ux*(z1-z0)+Vx*(z2-z0);
  for(let y=minY;y<=maxY;y++){
   let u=(minX-x0)*Ux+(y-y0)*Uy,v=(minX-x0)*Vx+(y-y0)*Vy,k=y*W+minX;
   let z=z0+u*(z1-z0)+v*(z2-z0);
   for(let x=minX;x<=maxX;x++,u+=Ux,v+=Vx,z+=dz,k++){
    if(u>=-.000001&&v>=-.000001&&u+v<=1.000001&&z>Z[k]){
     Z[k]=z;pixels[k]=color;hit[k]=id;
    }
   }
  }
 }
 const packed=c=>(255<<24)|((c&255)<<16)|(c&65280)|(c>>16);
 function draw(cam,batches,opt){
  const w=opt.w,h=opt.h;
  if(w!==W||h!==H){
   canvas.width=W=w;canvas.height=H=h;
   img=ctx.createImageData(W,H);pixels=new Uint32Array(img.data.buffer);
   Z=new Float32Array(W*H);hit=new Uint32Array(W*H);
  }
  [x0,y0,z0]=cam.p;ca=Math.cos(cam.yaw);sa=Math.sin(cam.yaw);cp=Math.cos(cam.pitch);sp=Math.sin(cam.pitch);
  ortho=cam.mode==='orbit';scale=W/cam.span;focal=H*.76;
  night=opt.light==='moon';sun=night?.75:opt.light==='sun'?1.15:1;
  fog=night?0x142b3f:0x879b9a;
  Z.fill(-Infinity);hit.fill(0);ids=[''];
  const palette=night?[0x090f1f,0x213c55,0x0f2031]:ortho?[0x243b46,0x385363,0x172833]:[0x618caa,0xe9cf9e,0x1c3a45];
  for(let y=0;y<H;y++){
   const t=y/H;
   const color=blend(palette[1],t<.47?palette[0]:palette[2],Math.min(1,Math.abs(t-.47)*1.95));
   pixels.fill(packed(color),y*W,(y+1)*W);
  }
  const vertex=(a,b,c)=>{const f=ortho?scale:focal/c;return [W*.5+a*f,H*.5+b*f,ortho?-c:1/c]};
  for(const m of batches){
   if(!m.tris.length||!opt.show(m))continue;
   const mid=m.lo.map((v,k)=>(v+m.hi[k])/2),rad=Math.hypot(...m.hi.map((v,k)=>v-mid[k]));
   const [sx,sy,sd]=project(...mid),sr=ortho?rad*scale:focal*rad*2/Math.max(nd,sd-rad);
   if((!ortho&&sd+rad<nd)||sx+sr<0||sx-sr>W||sy+sr<0||sy-sr>H)continue;
   const id=ids.push(m.id)-1,sel=m.id===opt.selected;
   const a=m.tris;
   for(let i=0;i<a.length;i+=10){
    let x=a[i]-x0,y=a[i+1]-y0,z=a[i+2]-z0,uv=x*sa-y*ca;
    let ax=x*ca+y*sa,ay=uv*sp-z*cp,az=uv*cp+z*sp;
    x=a[i+3]-x0;y=a[i+4]-y0;z=a[i+5]-z0;uv=x*sa-y*ca;
    let bx=x*ca+y*sa,by=uv*sp-z*cp,bz=uv*cp+z*sp;
    x=a[i+6]-x0;y=a[i+7]-y0;z=a[i+8]-z0;uv=x*sa-y*ca;
    let cx=x*ca+y*sa,cy=uv*sp-z*cp,cz=uv*cp+z*sp;
    const cutDepth=ortho&&opt.close?Math.max(110,cam.span*1.5)-Math.max(1.42,cam.span*.32):nd;
    if((!ortho||opt.close)&&Math.max(az,bz,cz)<cutDepth)continue;
    let c=a[i+9];
    const glowing=(c>>16)>202&&(c&255)<121;
    if(night)c=glowing?tint(c,1.32):blend(tint(c,sun),0x183959,.46);
    else if(sun!==1)c=tint(c,sun);
    if(opt.mono){const y=((c>>16)*.27+(c>>8&255)*.63+(c&255)*.10)|0;c=y*65793}
    if(opt.diff?.has(m.id))c=blend(c,opt.diff.get(m.id),.54);
    if(sel)c=blend(c,0xffb343,.18);
    if(!ortho)c=blend(c,fog,clamp((az+bz+cz-48)/320,0,.88));
    const col=packed(c);
    if((!ortho||opt.close)&&Math.min(az,bz,cz)<cutDepth){
     const pts=[[ax,ay,az],[bx,by,bz],[cx,cy,cz]],clip=[];
     for(let j=0;j<3;j++){
      const u=pts[j],v=pts[(j+1)%3];
      if(u[2]>=cutDepth)clip.push(vertex(...u));
      if((u[2]>=cutDepth)!==(v[2]>=cutDepth))clip.push(vertex(...u.map((e,k)=>e+(v[k]-e)*(cutDepth-u[2])/(v[2]-u[2]))));
     }
     for(let j=2;j<clip.length;j++)paint(...clip[0],...clip[j-1],...clip[j],col,id);
    }else{
     const ka=ortho?scale:focal/az,kb=ortho?scale:focal/bz,kc=ortho?scale:focal/cz;
     paint(W*.5+ax*ka,H*.5+ay*ka,ortho?-az:1/az,W*.5+bx*kb,H*.5+by*kb,ortho?-bz:1/bz,
      W*.5+cx*kc,H*.5+cy*kc,ortho?-cz:1/cz,col,id);
    }
   }
  }
  if(!night&&opt.shadow!==false){
   if(savedBatches!==batches||shadowKey!==opt.shadowKey){
     savedBatches=batches;shadowKey=opt.shadowKey;
     lightmap=sunlight(batches.filter(m=>m.tris.length&&opt.show(m)));
   }
   if(lightmap){
     const {originX,originY,W:stride,H:height,D,scale:L}=lightmap;
     const offset=.069+2.92/L;
     const xx=(x0-originX)*L,yy=(y0-originY)*L;
     for(let j=1;j<H-1;j++){
       let i=j*W+1;
       for(let x=1;x<W-1;x++,i++){
         if(!hit[i])continue;
         const depth=ortho?-Z[i]:1/Z[i],step=ortho?1/scale:depth/focal;
         const right=(x-W*.5)*step,down=(j-H*.5)*step,hor=depth*cp+down*sp;
         const z=z0+depth*sp-down*cp;
         const X=xx+L*(right*ca+hor*sa+.79*z),Y=yy+L*(right*sa-hor*ca-.53*z);
         const ix=X|0,iy=Y|0,k=iy*stride+ix;
         const h=z+offset;
         const occ=(D[k]>h?.25:0)+(D[k+1]>h?.25:0)+(D[k+stride]>h?.25:0)+(D[k+stride+1]>h?.25:0);
         if(occ>0){
           const c=pixels[i];
           const r=(c&255)*(1-occ*(ortho?.39:.29)),g=(c>>8&255)*(1-occ*(ortho?.31:.25)),b=(c>>16&255)*(1-occ*.21)+occ*7;
           pixels[i]=(255<<24)|(Math.min(255,b)<<16)|(g<<8)|r;
         }
       }
     }
   }
 }
 // Fine silhouettes and edge highlights are computed in screen space.
  const chosen=ids.map(x=>x===opt.selected);
  for(let p=W;p<hit.length-W;p++){
   const id=hit[p];
   if(!id)continue;
   if(chosen[id]&&(!chosen[hit[p-1]]||!chosen[hit[p+1]]||!chosen[hit[p-W]]||!chosen[hit[p+W]]))pixels[p]=packed(0xffcf76);
   else if(ortho&&(Math.abs(Z[p]-Z[p+1])>Math.max(.42,2/scale)||Math.abs(Z[p]-Z[p+W])>Math.max(.42,2/scale)))
    pixels[p]=0xff000000|((pixels[p]>>>1)&0x7f7f7f)+((pixels[p]>>>2)&0x3f3f3f);
  }
  ctx.putImageData(img,0,0);
 }
 function blendSplit(other,fraction){
   const n=Math.max(0,Math.min(W,Math.round(W*fraction)));
   const src=other.buffer();
   for(let y=0;y<H;y++)pixels.set(src.subarray(y*W,y*W+n),y*W);
   ctx.putImageData(img,0,0);
 }
 return {draw,project,blendSplit,buffer:()=>pixels,pick:(u,v)=>ids[hit[Math.floor(u*W)+Math.floor(v*H)*W]]};
}
return {mesh,raster,tint,blend,rgb};
})();
