/* Run via python -m unittest discover -s tests. Uses only Node's standard library. */
'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'../skill/strataweft');
const S=require(path.join(root,'scripts/spatial.js'));
const {worlds,inventory}=JSON.parse(fs.readFileSync(0,'utf8'));
const env=vm.createContext({Spatial:S});
for(const f of ['raster','atelier'])vm.runInContext(fs.readFileSync(path.join(root,'viewer',f+'.js'),'utf8'),env);
const A=vm.runInContext('Atelier',env),style={types:{},instances:{},variants:{},eras:{}};
const coverage={};
for(const [family,entries] of Object.entries(S.library)){
 const ids=Object.keys(inventory).filter(k=>k.startsWith(family+'.')).map(k=>k.split('.')[1]).sort();
 assert.deepEqual(Object.keys(entries).sort(),ids);
 coverage[family]=ids.length;
}
function build(d){
 const g=S.compile(d),c=S.context(d,g);
 assert.deepEqual(g.problems,[]);
 return {g,c};
}
function meshes(d,g,c,profile=style){
 const art=A.build(d,g,c,profile);
 for(const m of art){
  assert(m.tris.every(Number.isFinite),'non-finite mesh '+m.id);
  assert(d.records[m.id]||g.parts[m.id],m.id);
 }
 return art;
}
function prepared(d){
 const {g,c}=build(d);
 return {g,c,art:meshes(d,g,c)};
}
function traverse(d,g,c,e,reverse=false){
 const path=reverse?e.path.slice().reverse():e.path;
 const start=g.ports[e.ends[+reverse]];
 const before=SpatialPoint(start.p,start.axis,-.46*start.sign);
 const target=g.ports[e.ends[+!reverse]];
 const after=SpatialPoint(target.p,target.axis,-.44*target.sign);
 const host=g.spaces[start.host];
 if(!c.clear(host,before))return 'start blocked '+start.host;
 let loc={p:before,id:start.host};
 for(const [j,v] of path.concat([after]).entries()){
  let a=loc.p;
  loc=c.move(loc,v[0]-a[0],v[1]-a[1]);if(S.dist(loc.p,v)>.37)return 'stuck '+j+' '+loc.id+' '+JSON.stringify(loc.p)+' -> '+JSON.stringify(v)
 }
 return loc.id!==target.host?'wrong host':null;
}
function SpatialPoint(...a){return S.point(...a)}

let walks=0;
for(const [k,d] of Object.entries(worlds)){
 const original=JSON.stringify(d),{g,c,art}=prepared(d);
 assert.equal(Object.keys(g.ports).length,d.counts.port);
 assert.equal(Object.keys(g.items).length,d.counts.instance);
 assert.equal(Object.keys(g.edges).length,d.counts.connection);
 for(const m of art.filter(m=>m.id.startsWith('facade:'))){
  const entry=g.spaces[g.zones[g.parts[m.id].zone].entry];
  assert(m.lo[2]>=entry.p[2]+1.8,'frontage obstructs walk '+m.id);
  assert(m.hi[0]-m.lo[0]<=entry.s[0]+1&&m.hi[1]-m.lo[1]<=entry.s[1]+1,'aggregate frontage '+m.id);
 }
 assert.equal(JSON.stringify(d),original);
 assert.deepEqual(g,S.compile({...d,records:Object.fromEntries(Object.entries(d.records).reverse())}));
 assert.equal(c.wet('room:yard.entry'),false);
 for(const name of Object.keys(d.world.flags))c.toggle(name);
 for(const m of Object.keys(g.markers))if(m.startsWith('action:'))c.toggle(m);
 for(const item of Object.values(g.items)){
  assert(art.some(m=>m.id===item.id&&m.tris.length),'missing geometry '+item.id);
  const host=g.spaces[item.owner];
  assert(item.approach&&c.clear(host,item.approach),'stand blocked '+item.id);
 }
 for(const e of Object.values(g.edges)){
  assert.equal(e.path[0][2],g.spaces[e.a].p[2]);
  assert.equal(e.path.at(-1)[2],g.spaces[e.b].p[2]);
  if(e.mode!=='walk'||!c.open(e.id))continue;
  for(const rev of e.both?[false,true]:[false]){
   assert.equal(traverse(d,g,c,e,rev),null,e.id+' '+rev);walks++;
  }
 }
}
const d=worlds.procession,{g,c}=build(d);
const latch='connection:city.back',drain='connection:yard.spill';
for(const [unbar,sluice] of [[false,false],[true,false],[false,true],[true,true]]){
 c.reset();
 if(unbar)c.toggle('action:city.unbar');
 if(sluice)c.toggle('action:yard.sluice');
 assert.equal(c.open(latch,true),unbar);assert.equal(c.open(drain),sluice);
 assert.equal(c.wet('room:yard.spill'),!sluice);
 assert.equal(c.safe('room:yard.spill')===null,!sluice);
 assert.equal(c.wet('room:yard.turn'),false);
 assert.equal(traverse(d,g,c,g.edges[drain])===null,sluice);
 assert.equal(traverse(d,g,c,g.edges[latch])===null,unbar);
 assert.equal(meshes(d,g,c).some(m=>m.layer==='water'),!sluice);
}
c.reset();
assert(g.edges[latch].length<36);
assert.equal(g.edges['connection:world.bridge'].width,2);
assert.equal(g.edges['connection:world.bridge'].path[1][2],4);
const before=meshes(d,g,c);
assert(before.some(m=>m.id==='facade:city.sanctum'));
const after=meshes(d,g,c,{...style,variants:{'variant:cabinet.oak':{material:'iron'}}});
const different=before.filter((m,i)=>m.tris.some((t,j)=>t!==after[i].tris[j]));
assert.deepEqual(Array.from(new Set(different.map(m=>m.id))).sort(),['instance:author.left','instance:author.right']);
assert.equal(d.records['instance:author.old'].local.parts.door.material,'timber');
assert.equal(d.records['instance:author.east'].variant,d.records['instance:author.west'].variant);
const tide=build(worlds.tide);
for(const [k,levels] of [['bridge',[10,5]],['lift',[-2,4]]]){
 const id='connection:world.'+k,e=tide.g.edges[id];
 assert.deepEqual([e.path[0][2],e.path.at(-1)[2]],levels);
 assert(!tide.c.open(id));
 tide.c.toggle('steam');
 assert(tide.c.open(id));assert.equal(tide.c.open(id,true),k==='lift');
 tide.c.reset();
}
const post=build(worlds.postal),P='connection:world.';
assert.equal(post.g.edges[P+'wait'].mode,'action');
assert(post.c.apply(P+'wait'));assert(!post.c.open(P+'boat'));
post.c.toggle('address');assert(post.c.open(P+'boat'));
assert(post.c.apply(P+'ebb'));assert(!post.c.open(P+'boat'));
const echo=build(worlds.echo);
assert.equal(echo.g.edges[P+'mirror'].mode,'transfer');
assert(echo.c.open(P+'pipe'));assert(!echo.c.open(P+'bridge'));
echo.c.toggle('note');assert(echo.c.apply(P+'sow'));
assert(!echo.c.open(P+'pipe'));assert(echo.c.open(P+'bridge'));
assert(!Object.keys(echo.g.spaces).some(k=>echo.c.wet(k)));
function invalid(change){
 const bad=structuredClone(d);change(bad);
 assert.throws(()=>S.compile(bad));
}
invalid(d=>d.schema='other');
invalid(d=>d.records['port:world.bridge.a'].connection=latch);
invalid(d=>d.records['instance:author.left'].variant='variant:ghost');
invalid(d=>d.records['placement:author.left'].standH[1]=NaN);
const missing=structuredClone(d);
missing.records['port:world.bridge.a'].xyz=[9,400,4];
const gap=S.compile(missing);
assert(gap.problems.some(x=>x.id==='connection:world.bridge'&&x.ends.length===2&&x.locations.length===2));
assert(!S.context(missing,gap).open('connection:world.bridge'));
const future=structuredClone(d);
future.records['type:newObject']=future.records['type:marker'];
future.counts.type++;
future.records['variant:cabinet.oak'].typeRef='type:newObject';
const unexpected=S.compile(future);
assert.equal(unexpected.problems.filter(v=>v.reason==='unknown-type').length,2);
assert(meshes(future,unexpected,S.context(future,unexpected)).some(m=>m.id==='instance:author.left'&&m.layer==='unresolved'&&m.tris.length));
const board=g.items['instance:city.room.entry.board'];
assert.notDeepEqual(board.stand,board.approach);
assert(!c.clear(g.spaces[board.owner],board.stand));
const solid=Object.values(g.parts).find(p=>p.role==='wall'&&p.s[1-p.axis]>1.1);
const pos=SpatialPoint(solid.p,solid.axis,-.55*solid.sign);
const stopped=c.move({p:pos,id:solid.owner},solid.axis?0:4*solid.sign,solid.axis?4*solid.sign:0);
assert.equal(stopped.id,solid.owner);
assert((stopped.p[solid.axis]-solid.p[solid.axis])*solid.sign<-.15);
assert.deepEqual(g,JSON.parse(JSON.stringify(g)));
// Exercise extra forms in real rooms, without mutating the shared demo.
for(const kind of Object.keys(S.library.type)){
 const sample=structuredClone(d),id='instance:author.left';
 sample.records['variant:cabinet.oak'].typeRef='type:'+kind;
 const {art}=prepared(sample);
 const fixture=art.find(m=>m.id===id);
 assert(fixture.tris.length,kind);
 assert(!art.some(m=>m.id===id&&m.layer==='unresolved'),kind);
}
for(const kind of Object.keys(S.library.link)){
 const sample=structuredClone(d),key='connection:city.turn_out',link=sample.records[key];
 link.kind=kind;
 if(kind==='drop')link.both=false;
 if(['dash','jump','combo'].includes(kind)){
  link.needs=link.moves=kind==='combo'?['dash','jump']: [kind];
  for(const k of link.needs)sample.world.flags[k]={name:k};
 }
 if(kind==='lock')link.requires=['unbar'];
 const {g,c,art}=prepared(sample);
 assert.equal(g.edges[key].mode,S.library.link[kind]);
 assert(art.some(m=>m.id===key&&m.tris.length));
 if(kind==='drop')assert(!c.open(key,true));
 if(kind==='lock'){assert(!c.open(key));c.toggle('action:city.unbar');assert(c.open(key))}
 if(link.moves.length){assert(!c.open(key));for(const f of link.moves)c.toggle(f);assert(c.open(key))}
}
for(const [k,row] of Object.entries(inventory).filter(([k])=>k.startsWith('place.'))){
 const sample=structuredClone(d);
 Object.assign(sample.records['structure:city.sanctum'],{template:k,form:row.form,depth:row.depth});
 const p=S.compile(sample).parts['structure:city.sanctum'];
 assert.notEqual(p.family,'custom',k);assert(p.enclosure,k);
}
for(const key of Object.keys(S.library.room)){
 const sample=structuredClone(d);
 sample.records['room:city.turn'].kind=key;
 assert.notEqual(S.compile(sample).spaces['room:city.turn'].family,'custom');
}
for(const [k,rule] of Object.entries(inventory)){
 if(k.startsWith('preset.'))assert(rule.values);
 if(k.startsWith('effect.'))assert(inventory[rule.related]);
 if(k.startsWith('detail.'))assert(rule.representation);
 if(k.startsWith('technique.'))assert(rule.label);
}
const rules={};
for(const [key,rule] of Object.entries(inventory)){
 const [kind,name]=key.split('.');
 const family=S.library[kind]?.[name];
 rules[key]=family?{family,check:({place:'envelope',room:'space',program:'enclosure',link:'mode+mesh',type:'mesh'})[kind]}:
  {consumer:rule.consumer,check:rule.mode==='prompt'?'prompt':'catalog'};
}
console.log(JSON.stringify({coverage,walks,worlds:Object.keys(worlds),states:4,rules}));
