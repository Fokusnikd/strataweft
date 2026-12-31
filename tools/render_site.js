'use strict';
// Orthographic cover plates from the same world, shadows and mesh as the viewer.
// This is a maintainer tool. No remote images, rendering packages or game assets.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),vm=require('node:vm');
const code=['scripts/motion.js','viewer/raster.js','viewer/mesh.js','viewer/session.js']
  .map(file=>fs.readFileSync(path.join(__dirname,'../skill/strataweft-2',file),'utf8')).join('\n');
const {Studio,Session,Motion,Draw3D}=vm.runInNewContext(code+'\n;({Studio,Session,Motion,Draw3D})',Object.create(null));
function draw(world,width,height,yaw=-.45,pitch=-.70,phase=-1,cut=false){
  const scene=world.snapshots.at(phase),flags=new Set();
  const show=m=>Motion.active(m,flags)&&!(cut&&['roof','lid'].includes(m.layer));
  const geo=Studio.build(scene,cut);
  if(geo.unknown.length)throw Error(geo.unknown.join(', '));
  const center=Session.bounds(world).target,v={yaw,pitch,span:1,target:center};
  const ca=Math.cos(yaw),sa=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
  for(const m of geo.batches){
    if(!show(m))continue;
    const a=m.tris;
    for(let j=0;j<a.length;j+=10)for(const i of [j,j+3,j+6]){
      const x=a[i]-center[0],y=a[i+1]-center[1],z=a[i+2]-center[2];
      const u=x*ca+y*sa,w=(x*sa-y*ca)*sp-z*cp;
      minX=Math.min(minX,u);maxX=Math.max(maxX,u);
      minY=Math.min(minY,w);maxY=Math.max(maxY,w);
    }
  }
  const x=(minX+maxX)/2,y=(minY+maxY)/2;
  v.target=[center[0]+x*ca+y*sa*sp,center[1]+x*sa-y*ca*sp,center[2]-y*cp];
  v.span=Math.max(maxX-minX,(maxY-minY)*width/height)*1.036;
  const context={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}};
  const raster=Draw3D.raster({getContext:()=>context});
  raster.draw(Session.camera(v),geo.batches,{w:width,h:height,show,shadow:true,light:'day'});
  const pixels=raster.buffer();
  // A clear canvas under the world lets the same drawing sit on light or dark paper.
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    if(!raster.pick((x+.5)/width,(y+.5)/height))pixels[y*width+x]=0;
  }
  if(!pixels.some(x=>x!==0))throw Error('Empty view');
  return Buffer.from(pixels.buffer);
}
const u32=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n>>>0);return b};
const crcTable=Array.from({length:256},(_,n)=>{
  for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0);return n;
});
function chunk(tag,bytes){
  const body=Buffer.concat([Buffer.from(tag),bytes]);
  let c=0xffffffff;for(const byte of body)c=crcTable[(c^byte)&255]^(c>>>8);
  return Buffer.concat([u32(bytes.length),body,u32(~c)]);
}
function png(width,height,data){
  const rows=Buffer.alloc(height*(width*4+1));
  for(let y=0;y<height;y++)data.copy(rows,1+y*(width*4+1),y*width*4,(y+1)*width*4);
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),
    chunk('IHDR',Buffer.concat([u32(width),u32(height),Buffer.from([8,6,0,0,0])])),
    chunk('IDAT',zlib.deflateSync(rows,{level:9})),chunk('IEND',Buffer.alloc(0))]);
}
function world(src,id){return JSON.parse(fs.readFileSync(path.join(src,id,'world.json'),'utf8'))}
if(require.main===module){
  if(process.argv.length!==4)throw Error('node tools/render_site.js <worlds-DIRECTORY> <new directory>');
  const [src,dest]=process.argv.slice(2);
  const views={ford:[-.57,-.64],bell:[-.68,-.87,-1,true],cups:[.815,-.72]};
  fs.mkdirSync(dest,{recursive:true});
  for(const [id,camera]of Object.entries(views)){
    const drawing=draw(world(src,id),1640,1100,...camera);
    fs.writeFileSync(path.join(dest,id+'.png'),png(1640,1100,drawing),{flag:'wx'});
  }
}
module.exports={draw,png,world};
