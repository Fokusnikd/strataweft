'use strict';
// A source ID is counted once in each period and once across the world. Direct
// material evidence wins over explanatory citations. A blocked analogy is not a use.
function survey(scenes,L){
 function summarize(entries){
   const distinct=arr=>[...new Set(arr)].sort();
   const direct=distinct(entries.flatMap(x=>x.direct));
   const source=distinct(entries.flatMap(x=>x.source)).filter(id=>!direct.includes(id));
   const rules=distinct(entries.flatMap(x=>x.rules));
   const operations=distinct(entries.flatMap(x=>x.operations));
   const omitted=entries.flatMap(x=>x.omitted);
   const effects={};
   for(const entry of entries)for(const [key,count] of Object.entries(entry.effects))effects[key]=(effects[key]||0)+count;
   const unplaced=entries.flatMap(x=>x.unplaced);
   const total=Object.keys(L.cards).length;
   return {direct,source,rules,operations,omitted,effects,unplaced,total,unused:total-direct.length-source.length};
 }
 const periods=scenes.map(sc=>{
   const direct=[],source=[],rules=[],operations=[],omitted=[],effects={},unplaced=[];
   const cite=ids=>source.push(...ids.filter(k=>L.cards[k]));
   for(const nav of sc.decisions){
     if(nav.omitted||!Object.keys(nav.applied).length)continue;
     if(L.byRule[nav.rule]){rules.push(nav.rule);cite(nav.source)}
   }
   for(const z of sc.sites){
     const site=sc.entities[z.owner],building=sc.entities['building:'+z.id];
     if(L.cards[building.type])direct.push(building.type);
     for(const f of site.effects||[]){
       effects[f.mode]=(effects[f.mode]||0)+1;
       if(f.mode==='unused'||f.mode==='annotation')unplaced.push({site:z.id,phase:sc.phase.id,key:f.key,reason:f.explanation,source:f.source});
     }
     for(const op of building.applications||[]){
       if(!op.entity||!sc.entities[op.entity])continue;
       for(const id of op.refs){
         const hand=L.hands[id];
         if(hand){direct.push(id);operations.push(hand.operation)}
       }
     }
     for(const t of site.decisions||[]){
       if(t.omitted&&t.practice)omitted.push({id:t.source[0],site:z.id,from:sc.phase.id,reason:t.omitted});
       if(t.omitted||!Object.keys(t.applied).length)continue;
       if(L.byRule[t.rule])rules.push(t.rule);
       if(L.byRule[t.rule]||L.horizons[t.rule])cite(t.source);
     }
   }
   return {id:sc.phase.id,...summarize([{direct,source,rules,operations,omitted,effects,unplaced}])};
 });
 return {...summarize(periods),periods};
}
module.exports={survey};
