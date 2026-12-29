'use strict';
// Snapshots from the independent 2.1.0 offline distribution. Version and
// review metadata are intentionally outside this spatial projection.
const assert=require('node:assert/strict');
const {digest}=require('../skill/strataweft-2/scripts/core');
const {example}=require('../skill/strataweft-2/scripts/world');
const reference=require('./reference-2.1.json');
const project=w=>({terrain:w.terrain,parts:w.parts,nodes:w.nodes,edges:w.edges,sites:w.sites,links:w.links,actions:w.actions});
function compare(id,world){
 const old=reference[id];
 if(!old)return null;
 assert.equal(old.input,digest(example(id)),id+' source story changed');
 const views=world.snapshots.map(g=>({phase:g.phase.id,digest:digest(project(g))}));
 assert.deepEqual(views,old.views,id+' geometry, actions or access changed');
 assert.deepEqual(world.contribution.direct,old.direct,id+' direct uses');
 assert.deepEqual(world.contribution.source,old.source,id+' indirect uses');
 return {id,views:views.length,sites:old.sites};
}
function totals(worlds){
 const records=worlds.filter(w=>reference[w.id]);
 assert.equal(records.length,16);
 const first=new Set(records.flatMap(r=>r.observations));
 const other=new Set(records.flatMap(r=>r.indirect).filter(r=>!first.has(r)));
 const total=Object.keys(require('../skill/strataweft-2/scripts/library').library().cards).length;
 const touched=new Set(worlds.filter(w=>!reference[w.id]).flatMap(w=>w.observations));
 const fresh=[...touched].filter(k=>!first.has(k)&&!other.has(k));
 const result={demos:records.length,sites:records.reduce((n,w)=>n+reference[w.id].sites,0),
   snapshots:records.reduce((n,w)=>n+reference[w.id].views.length,0),direct:first.size,indirect:other.size,outside:total-first.size-other.size,
   newDemos:worlds.length-records.length,newDirect:[...touched].sort(),previouslyOutside:fresh.sort()};
 assert.deepEqual([result.sites,result.snapshots,result.direct,result.indirect,result.outside],[29,36,31,28,710]);
 return result;
}
module.exports={compare,totals,reference};
