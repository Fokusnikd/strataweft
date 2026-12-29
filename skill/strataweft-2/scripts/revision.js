'use strict';
const {clone,digest}=require('./core');
// A survey belongs to an approved design. An earlier date keeps its own lot
// dimensions if the same land was later enlarged or built over. Rebuilding an
// edited period still uses live constraints, never a cached snapshot or mesh.
function geometry(s,i){
 const live=new Set(s.phases.slice(0,i+1).map(p=>p.id));
 return digest({
   dates:s.phases.slice(0,i+1),cultures:s.cultures,extensions:s.extensions,
   sites:s.sites.map(z=>({...z,history:z.history.filter(h=>live.has(h.from))})),
   links:s.links?.filter(x=>live.has(x.from)),
   mandates:s.charters?.filter(x=>live.has(x.from)),skills:s.knowledge?.filter(x=>live.has(x.from))
 });
}
function inherit(s,prior,L){
 if(!prior?.layout||prior.source.seed!==s.seed||digest(L.lock)!==digest(prior.lock))return null;
 const old=prior.source,order=old.sites.map(z=>z.id);
 const same=order.filter(id=>s.sites.some(z=>z.id===id));
 if(digest(same)!==digest(s.sites.map(z=>z.id).filter(id=>same.includes(id))))return null;
 const history=Object.create(null);
 for(const [i,p] of s.phases.slice(0,-1).entries()){
   if(p.id!==old.phases[i]?.id||geometry(s,i)!==geometry(old,i))continue;
   history[p.id]=prior.placement?.history[p.id]||prior.layout;
 }
 return {centers:Object.fromEntries(same.map(k=>[k,clone(prior.layout[k].center)])),history};
}
module.exports={inherit};
