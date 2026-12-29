'use strict';
// Both the reference build and the current one can run this probe. Exported artefacts
// contain signatures, not runnable code or paths into the author's project.
const assert=require('node:assert/strict');
const {digest,clone}=require('../skill/strataweft-2/scripts/core');
const {library}=require('../skill/strataweft-2/scripts/library');
const {stateAt,checkStory}=require('../skill/strataweft-2/scripts/contract');
const {suggest}=require('../skill/strataweft-2/scripts/selection');
const {compile}=require('../skill/strataweft-2/scripts/compile');
const specimen=id=>require('./coverage').specimen(id);

function group(values,by){
 const cells=new Map();
 for(const i of values){const tag=by(i);if(!cells.has(tag))cells.set(tag,[]);cells.get(tag).push(i)}
 return Array.from(cells.keys()).sort().map(k=>cells.get(k));
}
// Canonical rooted, undirected connectivity. Colours, names, coordinates, meshes,
// and the lexical order of points must not inflate the number of route patterns.
function connectivity(scene){
 const ids=Object.keys(scene.nodes), start=ids.indexOf(scene.start);
 assert.ok(start>=0);
 const g=ids.map(()=>new Set());
 for(const e of scene.edges){const a=ids.indexOf(e.a),b=ids.indexOf(e.b);assert.ok(a>=0&&b>=0);g[a].add(b);g[b].add(a)}
 function search(cells){
  for(;;){
   const after=cells.flatMap(v=>group(v,n=>cells.map(c=>c.reduce((t,i)=>t+Number(g[n].has(i)),0)).join('/')));
   if(after.length===cells.length)break;
   cells=after;
  }
  const i=cells.findIndex(v=>v.length>1);
  if(i<0){
   const order=cells.flat();
   return order.map((x,n)=>order.slice(n+1).map(y=>+g[x].has(y)).join('')).join('|');
  }
  let best=null;
  const tried=[];
  for(const x of cells[i]){
   // Exchanging true twins is an automorphism of the current partition.
   if(tried.some(a=>g[x].size===g[a].size&&[...g[x]].every(v=>v===a||g[a].has(v))))continue;
   tried.push(x);
   const code=search([...cells.slice(0,i),[x],cells[i].filter(y=>y!==x),...cells.slice(i+1)]);
   if(best===null||code<best)best=code;
  }
  return best;
 }
 return digest(search([[start],ids.map((_,i)=>i).filter(i=>i!==start)]));
}
function rank(z,ctx,L=library()){
 const rows=suggest(z,ctx,L).filter(c=>!c.blocked.length);
 if(!rows.length)return {winner:null,top:[],contenders:0,ties:0,strength:null};
 const equal=rows.filter(c=>c.score===rows[0].score);
 return {winner:rows[0].id,top:rows.slice(0,4).map(r=>r.id),ties:equal.length,
   strength:rows[0].score,contenders:rows.length,reduced:!!rows[0].reduction};
}
function blind(id,L=library(),activities=false){
 const d=specimen(id),z=d.sites[0],h=z.history[0];
 delete h.type;if(activities)h.activities=L.briefs[id].jobs;
 // A second guard against leaking the exact answer via the fixture name.
 h.name='Участок';z.name='Участок';
 const a=stateAt(d,checkStory(d,L),z,0,L);
 const ctx={...a.ctx,type:undefined,pattern:undefined,scope:undefined,roofable:undefined};
 const r=rank(z,ctx,L);
 assert.equal(r.winner,a.type,id);
 const inverse=Object.create(L);inverse.briefs=Object.fromEntries(Object.entries(L.briefs).reverse());
 assert.equal(rank({...z,name:'Renamed'}, {...ctx,name:'Без названия'},inverse).winner,r.winner);
 const sc=compile(d,L).snapshots.at(-1),agent=sc.entities['building:base'];
 assert.equal(agent.type,r.winner);assert.ok(agent.applications[0].entity);
 require('./coverage').verifyAccess(sc,'auto '+id);
 r.excluded=a.selection.rejected.length;r.selectedMarker=agent.applications[0].mark;
 r.effect=agent.applications[0].status; r.selectionScore=a.selection.selected.axes;
 r.runnersUp=a.selection.alternatives.slice(0,2).map(v=>({id:v.id,score:v.score}));
 if(a.selection.rejected.length)r.exclusion=a.selection.rejected[0];
 return {...r,id,group:L.cards[id].group,same:r.winner===id,listed:r.top.includes(id)};
}
const summary=(list,L)=>({
 total:list.length,winners:new Set(list.map(r=>r.winner).filter(Boolean)).size,conflicts:list.filter(r=>!r.winner).length,
 catalogue:new Set(list.map(r=>r.winner).filter(k=>L.cards[k])).size,
 prototypes:list.filter(r=>r.winner&&!L.cards[r.winner]).length,tied:list.filter(r=>r.ties>1).length,
 reduced:list.filter(r=>r.reduced).length,
 ...(list[0]&&'same' in list[0]?{exact:list.filter(r=>r.same).length,listed:list.filter(r=>r.listed).length,
   other:list.filter(r=>r.winner&&!r.same).length,ambiguousExact:list.filter(r=>r.same&&r.ties>1).length}:{})
});
function standard(L){
 const rows=[];
 for(const purpose of Object.keys(L.programs))for(const horizon of Object.keys(L.horizons)){
  const z={terrain:'valley',id:'base',height:1};
  const ctx={purpose,horizon,change:'found',public:true,site:z.id,seed:32};
  rows.push({...rank(z,ctx,L),purpose,horizon});
 }
 return summary(rows,L);
}
function probe(matrix=null){
 const L=library(),ids=Object.keys(L.members).sort();
 const ranking=ids.map(id=>blind(id,L)),informed=ids.map(id=>blind(id,L,true));
 const layouts=matrix?matrix.results.filter(v=>L.cards[v.id]):ids.map(id=>{
   const world=compile(specimen(id),L),s=world.snapshots[0],b=s.entities['building:base'];
   return {id,topology:connectivity(s),geometry:digest(s.parts),detail:b.properties.significance,rooms:Object.values(s.entities).filter(x=>x.kind==='room').length};
 });
 const layout=items=>({total:items.length,topology:new Set(items.map(r=>r.topology)).size,geometry:new Set(items.map(r=>r.geometry)).size});
 return {reference:require('./reference-2.0.json'),blind:summary(ranking,L),informed:summary(informed,L),standard:standard(L),interior:layout(layouts.filter(r=>r.rooms)),exterior:layout(layouts.filter(r=>!r.rooms)),ranking,withActivities:informed};
}
if(require.main===module){
 const {ranking,withActivities,...results}=probe();console.log(JSON.stringify(results));
}
module.exports={probe,connectivity,blind,standard};
