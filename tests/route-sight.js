'use strict';
// Render from the player's eye with no route overlay, labels, selection
// tint or cutaway. Copy just the ownership tag to identify a signal in the
// z-buffer. The scene, order, dimensions and colours remain the same.
const assert=require('node:assert/strict');
const {Studio,Session,Motion,Draw3D}=require('./renderer').context();
const S=require('../skill/strataweft-2/scripts/route-search');
const width=480,height=270,mask='$observed';
function raster(){
 const context={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}};
 return Draw3D.raster({getContext:()=>context});
}
function evaluate(scene,g,v){
 const mark=g.marks.find(m=>m.owner===v.owner&&m.kind==='cue'&&m.node===v.from&&m.target===v.to);
 const target=p=>p.owner===v.owner&&Motion.range(p.p,mark.at)<.01&&(!v.when||p.show===v.when);
 const parts=scene.parts.map(p=>target(p)?{...p,owner:mask}:p);
 assert.ok(parts.some(p=>p.owner===mask),'Missing cue in scene '+v.owner);
 const {batches}=Studio.build({...scene,parts},false);
 const eye=v.eye,[x,y,z]=v.point.map((t,i)=>t-eye[i]);
 const camera=Session.camera({target:eye,span:0,yaw:Math.atan2(x,-y),pitch:Math.atan2(z,Math.hypot(x,y))},'walk');
 const view=raster();
 function count(flags){
   view.draw(camera,batches,{w:width,h:height,light:'day',shadow:false,show:b=>Motion.active(b,flags)});
   let pixels=0;
   for(let j=-14;j<=14;j++)for(let i=-14;i<=14;i++){
     if(view.pick(.5+i/width,.5+j/height)===mask)pixels++;
   }
   return pixels;
 }
 const trial=v.path&&S.play(g,v.path);
 if(trial)assert.ok(trial.ok);
 const first=count(new Set(trial?.frames.at(-2)?.flags||g.initial));
 const after=trial?count(trial.state.flags):first;
 return {from:v.from,to:v.to,visible:after>=4,pixels:after,...trial?{before:first}:{}};
}
function check(scene,g){
 const samples=g.audit.signals.filter(v=>v.kind==='cue').map(v=>evaluate(scene,g,v));
 return {width,height,samples};
}
module.exports={check};
