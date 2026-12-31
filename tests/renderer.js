'use strict';
// Exercise the viewer's actual geometry translator without running a browser or recovering game images.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const base='../skill/strataweft-2/',scripts=base+'scripts/';
const {asset,clone,digest}=require(scripts+'core');
const {demos}=require(scripts+'world');
const {html}=require(scripts+'bundle');
const {library}=require(scripts+'library');
const {compile}=require(scripts+'compile');
const {specimen}=require('./coverage');
function context(){
 const code=['scripts/motion.js','viewer/raster.js','viewer/mesh.js','viewer/session.js'].map(p=>fs.readFileSync(path.join(__dirname,base,p),'utf8')).join('\n');
 const core=vm.runInNewContext(code+'\n;({Studio,Session,Motion,Draw3D})',Object.create(null));
 return core;
}
function test(){
 const {Studio,Session,Motion}=context(),worlds=demos();
 let phases=0,triangles=0,types=0;
 const styles=new Set(),unsupported=new Map();
 for(const w of worlds){
   assert.equal(Session.validate(w),w);
   for(const sc of w.snapshots){
     const prior=digest(sc);
     for(const cut of [false,true]){
       const mesh=Studio.build(sc,cut);assert.equal(mesh.unknown.length,0,w.title+' '+mesh.unknown);
       assert.ok(mesh.batches.length>0);
       const ids=new Set();
       for(const b of mesh.batches){
         assert.ok(sc.entities[b.id]);ids.add(b.id);
         assert.equal(b.tris.length%10,0);
         assert.ok(b.tris.every(Number.isFinite),b.id);
         triangles+=b.tris.length/10;
       }
       for(const e of Object.values(sc.actions))assert.ok(ids.has(e.owner),'Missing POI '+e.owner);
       if(!cut)for(const part of sc.parts)if(part.layer!=='collision')assert.ok(ids.has(part.owner),part.owner);
     }
     assert.equal(digest(sc),prior);
     phases++;
   }
 }
 const w=worlds[0],old=w.snapshots[0],now=w.snapshots.at(-1),diff=Session.difference(old,now);
 assert.ok(diff.added.some(e=>e.id==='building:yard')&&diff.changed.some(e=>e.id==='building:city'));
 assert.ok(diff.kept.length&&diff.removed.length);
 const flood=now.parts.filter(p=>p.owner==='water:yard'),dry=new Set(['sluice']);
 assert.ok(flood.some(p=>Motion.active(p,new Set())&&!Motion.active(p,dry)));
 assert.ok(now.parts.some(p=>p.owner==='receiver:yard'&&p.mat==='water'&&!Motion.active(p,dry)&&Motion.active(p,new Set(['sluice','valve']))));
 for(const a of w.walks){
   const follow=Session.follow(a.trace),first=follow.to(0),last=follow.to(follow.duration);
   assert.ok(Motion.range(first.pos,a.start)<.001&&Motion.range(last.pos,a.end)<.001);
   assert.deepEqual([...last.flags],a.actions);
 }
 assert.throws(()=>Session.validate({schema:'strataweft.spatial/2'}),/1\.7/);
 const bad=clone(w);bad.snapshots[0].entities.world.parent='world';
 assert.throws(()=>Session.validate(bad),/Цикл/);
 const earlier=bad.snapshots[0];earlier.entities.world.parent=null;
 const edge=earlier.edges[0];edge.b='absent';assert.throws(()=>Session.validate(bad),/Путь/);
 edge.b=old.edges[0].b;
 earlier.terrain[0].cols=0;assert.throws(()=>Session.validate(bad),/Рельеф/);
 earlier.terrain[0].cols=old.terrain[0].cols;
 const trace=bad.walks[0].trace;bad.walks[0].trace=[];
 assert.throws(()=>Session.validate(bad),/Повтор/);bad.walks[0].trace=trace;
 const prop=earlier.parts.find(x=>x.type==='prop');prop.model='unseen-display';
 const roof=earlier.parts.find(x=>x.type==='roof');roof.shape='unseen-roof';
 const hints=Studio.build(Session.validate(bad).snapshots[0]).unknown;
 assert.ok(hints.some(x=>x.includes(prop.model)&&x.includes(prop.owner)));
 assert.ok(hints.some(x=>x.includes(roof.shape)&&x.includes(roof.owner)));
 bad.layout.city.center=null;assert.throws(()=>Session.validate(bad),/Участок/);
 const page=html(worlds);
 assert.match(page,/connect-src 'none'/);
 assert.doesNotMatch(page,/<script[^>]+src=|<link[^>]+href=|<iframe|<img[^>]+src=|fetch\s*\(|new WebSocket/);
 const L=library();
 for(const type of Object.keys(L.members)){
   const sc=compile(specimen(type)).snapshots[0],mesh=Studio.build(sc);
   for(const v of mesh.unknown)unsupported.set(v,type);
   const hash=require('node:crypto').createHash('sha256');
   const count=mesh.batches.reduce((t,b)=>t+b.tris.length,0);
   const coords=new Float64Array(count*.9);let j=0;
   for(const {tris} of mesh.batches)for(let n=0;n<tris.length;n+=10)for(let a=n;a<n+9;a++){
     const coord=tris[a];if(!Number.isFinite(coord))throw Error(type+' non-finite vertex');coords[j++]=coord;
   }
   assert.equal(j,coords.length);
   hash.update(Buffer.from(coords.buffer));styles.add(hash.digest('hex'));
   types++;
 }
 assert.equal(unsupported.size,0,JSON.stringify([...unsupported]));
 return {examples:worlds.length,snapshots:phases,trianglesIncludingCuts:triangles,archetypes:types,
   distinctCoordinateStreams:styles.size,unknownSymbols:[...unsupported],networkDependencies:0,commonViewChanges:{
     added:diff.added.length,removed:diff.removed.length,kept:diff.kept.length,changed:diff.changed.length}};
}
if(require.main===module)console.log(test());
module.exports={test,context};
