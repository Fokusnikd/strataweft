'use strict';
const {Conflict,clone,digest,round}=require('./core');
const {survey}=require('./land'),{checkStory}=require('./contract');
const {permission}=require('./route-planner');
const support=/Уклон слишком велик|Физический проход|Unverified approach|Conflicting districts|Inconsistent movement|Route (?:invalid|blocked)/;
// An explicit entrance or via is immovable. Try different soft site centres
// only after the local correction and approach search have failed. Every
// proposal is recompiled from the story, with the original seed and heights.
function candidates(s,L,initial,err){
 if(!permission(s,'links')||!support.test(err.reason))return [];
 const rows=Object.values(survey(s,checkStory(s,L),L,initial?.centers));
 if(rows.length<2)return [];
 const fixed=new Set(s.sites.filter(z=>z.entry).map(z=>z.id));
 for(const l of s.links||[])if(l.via){fixed.add(l.a);fixed.add(l.b)}
 const picks=[],ids=new Set();
 const pin=rows.findIndex(z=>fixed.has(z.id));
 const stems=rows.map((z,i)=>{
   const last=rows[i-1];if(!last)return 0;
   const rise=Math.abs(last.center[2]-z.center[2]);
   const gap=z.bounds[0]-last.bounds[2];
   // The first descent to a lower crossing has 31% of the span, including
   // its 1.85 H step below the lower shore. Leave room to change direction.
   const run=Math.ceil((rise+1.85)/(.31*.50))+2;
   const bound=Math.max(gap,run);
   return {gap,bound};
 });
 const anchor=Math.max(0,pin);
 for(const [kind,extra,stagger] of [['extend',0,0],['stagger',9,5],['spread',23,-6]]){
   const centers=Object.fromEntries(rows.map(r=>[r.id,clone(r.center)]));
   const shift=i=>fixed.has(rows[i].id)?0:rows[i].center[1]+(i%2?stagger:-stagger);
   for(const dir of [1,-1]){
     let delta=0;
     for(let i=anchor+dir;i>=0&&i<rows.length;i+=dir){
       const t=stems[Math.max(i,i-dir)];
       delta+=dir*(t.bound-t.gap+extra);
       const r=rows[i];
       if(fixed.has(r.id)){delta=0;continue}
       centers[r.id]=[round(r.center[0]+delta),round(shift(i)),r.center[2]];
     }
   }
   if(!fixed.has(rows[anchor].id))centers[rows[anchor].id][1]=round(shift(anchor));
   const key=digest(centers);
   const moved=rows.filter(z=>digest(z.center)!==digest(centers[z.id])).map(z=>({site:z.id,before:z.center,after:centers[z.id]}));
   if(!moved.length||ids.has(key))continue;
   ids.add(key);
   picks.push({...initial,history:initial?.history||{},centers,repair:{kind,moved,at:err.at,why:err.reason}});
 }
 return picks;
}
function solve(s,L,placement,inspect){
 try{return inspect(placement)}
 catch(first){
   if(!(first instanceof Conflict))throw first;
   const tried=[];
   for(const proposal of candidates(s,L,placement,first)){
     try{
       proposal.repair.previous=tried;
       return inspect(proposal);
     }catch(e){
       if(!(e instanceof Conflict))throw e;
       tried.push({kind:proposal.repair.kind,at:e.at,why:e.reason});
     }
   }
   throw first;
 }
}
module.exports={solve,candidates};
