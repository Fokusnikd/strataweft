'use strict';
const assert=require('node:assert/strict');
const base='../skill/strataweft-2/scripts/';
const {asset,clone,digest}=require(base+'core');
const {example}=require(base+'world');
const {library}=require(base+'library');
const {specimen}=require('./coverage');
const {compile}=require(base+'compile');
const {complete}=require(base+'intent');
const {auditSurface}=require(base+'obligations');
const {Walk,route}=require(base+'proof');
const {review}=require(base+'review');
const {outdoor}=require(base+'knowledge');
const L=library();
function scenarios(){
 const rows=[];
 for(const purpose of Object.keys(L.programs))for(const horizon of Object.keys(L.horizons)){
   const s=specimen('form.guild'),z=s.sites[0],h=z.history[0];
   s.phases[0].horizon=horizon;z.terrain='valley';delete h.type;h.purpose=purpose;
   const r=review(s);assert.ok(!r.conflicts.length,purpose+'/'+horizon);
   const d=r.decisions[0],v=d.chosen;
   if(v.reduction)assert.ok(r.resolutions.some(a=>a.verified?.physical&&a.status==='substituted'));
   rows.push({purpose,horizon,type:v.id,score:v.score,tied:d.ties.length,status:v.reduction?'substituted':'direct',
     loss:v.reduction?.ru,marker:d.placements[0].status,policy:d.spatial.policy,eligible:d.selection.eligible});
 }
 const s=specimen('form.guild'),h=s.sites[0].history[0];
 h.purpose='science';h.activities=['compute'];delete h.type;s.phases[0].horizon='stone';
 assert.ok(review(s).conflicts.length,'Never substitute computing with calendar observations');
 return {total:rows.length,direct:rows.filter(x=>x.status==='direct').length,substituted:rows.filter(x=>x.status!=='direct').length,
  unresolved:0,nonNegotiableExceptions:1,rows};
}
function cases(){
 const summaries=[],bad=[];
 for(const id of Object.keys(L.briefs)){
   if(outdoor(L,id))continue;
   const row={id},checks={
     procession:{belief:'procession'},credential:{access:'key'},cache:{needs:['inside','secret']},stores:{needs:['service','archive']}};
   for(const [flag,context] of Object.entries(checks)){
    try{
      const s=specimen(id),h=s.sites[0].history[0];Object.assign(h,clone(context));
      const current=complete(s,L).source,sc=compile(current).snapshots[0],b=sc.entities['building:base'];
      const audit=auditSurface(sc);assert.deepEqual(audit.failures,[]);
      const walk=new Walk(sc);for(const a of current.actions)walk.act(a.id);
      walk.end();assert.equal(id,b.type);
      const targets=b.realized.hosts;
      if(flag==='credential'){
        const key='base.credential';
        assert.ok(b.realized.paths.some(x=>x.needs.includes(key)&&x.barriers.length));
        assert.ok(route(sc,sc.start,sc.actions[key].node,new Set()),'credential inaccessible');
        const target=targets.heart.node;
        assert.ok(!route(sc,sc.start,target,new Set()),'gate bypass');
        assert.ok(route(sc,sc.start,target,new Set([key])));
        new Walk(sc).act(key).go(target).end();
      }
      if(flag==='cache'){
        assert.ok(!route(sc,sc.start,sc.actions.chest.node,new Set()));
        assert.ok(route(sc,sc.start,sc.actions.chest.node,new Set(['seam'])));
        assert.ok(route(sc,sc.start,targets.heart.node,new Set()));
        assert.deepEqual(sc.actions.chest.requires,['seam']);
      }
      if(flag==='stores'){
        assert.ok(targets.service&&targets.inner&&targets.inner.node!==targets.service.node);
        new Walk(sc).go(targets.service.node).go(targets.inner.node).end();
      }
      row[flag]={physical:audit.checks,layout:b.plan?.layout||b.brief.shape,policy:b.plan?.policy,placement:b.applications[0].status};
    }catch(e){bad.push([id,flag,e.message.slice(0,130)])}
   }
   summaries.push(row);
 }
 assert.equal(bad.length,0,JSON.stringify(bad.slice(0,12)));
 return {types:summaries.length,contexts:summaries.length*4,results:summaries};
}
function demos(){
 const worlds=[],usage=new Set(),ops=new Set(),labels=new Set(),active=new Set(),excluded=new Set(),sources=new Set();
 for(const {id} of asset('../examples/index')){
   const p=review(example(id)),records=new Set(),actions=new Set(),applied=new Set(),related=new Set(),places=[];
   const cite=refs=>{for(const k of refs||[])if(L.cards[k])related.add(k)};
   assert.equal(p.conflicts.length,0,id+' '+p.conflicts[0]?.why);
   for(const d of p.decisions){
     if(L.cards[d.type])records.add(d.type);
     labels.add(d.type);
     for(const v of d.applications){
       if(v.omit)excluded.add(v.ref);
       else if(d.placements.some(x=>x.refs.includes(v.ref)&&x.entity)){records.add(v.ref);ops.add(v.operation)}
     }
     for(const t of d.trace)if(!t.omitted&&Object.keys(t.applied).length){
       if(L.byRule[t.rule])applied.add(t.rule);
       if(L.byRule[t.rule]||L.horizons[t.rule])cite(t.source);
     }
     places.push({site:d.site,phase:d.phase,type:d.type,marks:d.placements.map(a=>({refs:a.refs,owner:a.entity,status:a.status})),
       omitted:d.applications.filter(a=>a.omit).map(a=>[a.ref,a.omit])});
   }
   assert.deepEqual(p.contribution.direct,[...records].sort());
   const fields=p.decisions.flatMap(d=>d.effects);
   assert.equal(p.contribution.unplaced.length,fields.filter(f=>['unused','annotation'].includes(f.mode)).length);
   assert.equal(Object.values(p.contribution.effects).reduce((a,b)=>a+b,0),fields.length);
   assert.equal(p.contribution.unused+p.contribution.direct.length+p.contribution.source.length,Object.keys(L.cards).length);
   for(const t of records)usage.add(t);
   for(const k of L.paths)if(p.chosen[k.id]){applied.add(k.id);cite(k.source)}
   assert.deepEqual(p.contribution.rules,[...applied].sort());
   assert.deepEqual(p.contribution.source,[...related].filter(k=>!records.has(k)).sort());
   for(const k of applied)active.add(k);
   for(const k of related)sources.add(k);
   for(const a of p.source.actions)actions.add(a.id);
   worlds.push({id,knowledge:p.contribution.meaning,effects:p.contribution.effects,unplaced:p.contribution.unplaced,observations:[...records],indirect:[...related].filter(k=>!records.has(k)),places,active:[...applied],rules:applied.size,actions:actions.size,
     replacements:p.resolutions.map(r=>[r.status,r.site,r.from,r.requested,r.actual]),snapshots:p.geometries.map(g=>({
       phase:g.id,physicalChecks:g.surfaces.checks,directions:g.surfaces.directions,switches:g.surfaces.physical}))});
 }
 return {continuity:require('./continuity').totals(worlds),total:worlds.length,observations:usage.size,usedTypes:[...labels],architecture:[...usage].filter(x=>L.cards[x]?.scope).length,
   other:[...usage].filter(x=>L.hands[x]).length,operations:ops.size,activeRules:active.size,
   indirectOnly:[...sources].filter(k=>!usage.has(k)).length,absent:Object.keys(L.cards).filter(k=>!sources.has(k)&&!usage.has(k)).length,omittedAtLeastOnce:[...excluded],worlds};
}
function test(){return {scenarios:scenarios(),conditions:cases(),demos:demos()}}
module.exports={test,scenarios,cases,demos};
