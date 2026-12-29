'use strict';
const {asset,check,clone,own,digest}=require('./core');
const rebuild=['found','over','replace','clear'];
function install(L,shape){
 const policies=L.inheritance=asset('inheritance');
 for(const key of new Set([...Object.keys(shape),'extension','type','access','users','part','material',
   ...Object.values(L.horizons).flatMap(x=>Object.keys(x.properties)),
   ...[...L.rules,...Object.values(L.approaches)].flatMap(r=>Object.keys(r.set))])){
   const p=policies[key];
   check(p?.ru&&p.en&&p.owner&&p.policy&&p.merge&&p.change.length,key,'Missing inheritance policy');
 }
 return policies;
}
function byName(L,k){
 const x=L.inheritance[k]||(k.startsWith('local.')?L.inheritance.extension:null);
 check(x,k,'Missing inheritance policy');return x;
}
function carry(list,h){
 if(!list.length)return;
 // A new mandate does not silently restore a refusal. A later explicit
 // choice about the same reading is a new, inspectable author decision.
 const banned=new Map(),types=new Set();
 for(const prev of list){
   for(const q of prev.influences||[]){
     if(q.decision==='reject')banned.set(q.ref,q);
     if(q.decision==='adopt')banned.delete(q.ref);
   }
   for(const key of prev.rejectedTypes||[])types.add(key);
 }
 if(types.size)h.rejectedTypes=[...new Set([...(h.rejectedTypes||[]),...types])];
 for(const [k,v] of banned)if(!h.influences?.some(q=>q.ref===k&&q.decision!=='consider')){
   h.influences=[...(h.influences||[]).filter(a=>a.ref!==k),clone(v)];
 }
}
function current(values,log,key){return log.findLast(x=>own(x.applied,key))}
function put(values,log,key,v,rule,target,reason,source,phase){
 const old=current(values,log,key);
 if(old){old.overridden[key]={value:old.applied[key],by:rule};delete old.applied[key]}
 values[key]=v;
 log.push({rule,target,reason,source,retainedFrom:phase,applied:{[key]:v},overridden:{},omitted:''});
}
// Resolve each field separately. A change in a door, an emblem or a charter
// does not imply a change to the load-bearing frame.
function layer(s,L,z,ctx,prev,values,log){
 const profile=L.horizons[ctx.horizon],en=s.language==='en',records={};
 const earlier=prev?.lineage||{};
 const event=ctx.recurrence?'mandate':ctx.change;
 const sponsor=ctx.mandateRecord?.sponsor||ctx.patron;
 if(sponsor&&!own(ctx.properties,'patron')&&sponsor!==values.patron)
   put(values,log,'patron',sponsor,'holder.'+(ctx.mandate||z.id),'institution',
    en?'The named sponsor manages the site.':'Указанный заказчик распоряжается местом.',ctx.mandate?[ctx.mandate]:[],ctx.from);
 const keys=new Set([...Object.keys(values),...Object.keys(earlier)]);
 for(const k of keys){
   const p=byName(L,k),old=earlier[k],source=current(values,log,k);
   const broken=rebuild.includes(ctx.change);
   const explicit=own(ctx.properties,k)||source?.target==='local';
   const inherit=old&&!broken&&!explicit&&
     (p.policy==='fabric'||p.policy==='repair'&&!p.change.includes(event));
   if(inherit){
     const v=prev.values[k];if(v===undefined)continue;
     put(values,log,k,v,'inherit.'+k,p.owner,en?p.en:p.ru,old.sources,old.from);
     records[k]={...old,mode:'retained',via:prev.ctx.from};
   }else if(source){
     const same=old&&!broken&&old.rule===source.rule&&digest(prev.values[k])===digest(values[k])&&
       !p.change.includes(event)&&!(p.policy==='commission'&&prev.ctx.culture!==ctx.culture);
     const provenance=source.rule===profile.id?ctx.horizon:source.rule;
     const author=source.rule.startsWith('charter.')?ctx.mandateRecord?.sponsor:source.chosenBy||ctx.culture;
     records[k]={owner:p.owner,policy:p.policy,merge:p.merge,rule:provenance,sources:source.source,
      from:same?old.from:ctx.from,by:same?old.by:author,mode:explicit?'manual':same?'continued':old?'changed':'introduced',
      ...(old&&!same?{prior:{from:old.from,value:prev.values[k]}}:{})};
   }
 }
 return records;
}
function title(ctx){
 return ctx.mandateRecord?.sponsor||ctx.patron||ctx.culture;
}
function rights(r){
 return {custodian:title(r.ctx),users:r.ctx.culture,authority:r.ctx.mandateRecord?.id||null,
   access:r.ctx.access||(['ruin','closed'].includes(r.ctx.status)?'closed':'public'),from:r.ctx.from,
   belief:r.ctx.belief||null,holder:r.ctx.reading?.holder||null};
}
function objects(scene,states){
 for(const r of Object.values(states)){
   if(!r.lineage)continue;
   const zone=scene.entities['zone:'+r.site.id],b=scene.entities['building:'+r.site.id];
   zone.lineage=r.lineage;zone.authority=rights(r);
   b.authority=zone.authority;b.siteOrigin=r.origin;
   for(const obj of Object.values(scene.entities)){
     if(obj.site!==r.site.id||!['machine','item','service'].includes(obj.kind))continue;
     const history=obj.history||[];
     const parts={};
     for(const q of history)for(const [key,value] of Object.entries(q.repair||{}))
       parts[key]={value,from:q.from,by:q.culture||r.ctx.culture};
     for(const [key,value]of Object.entries(obj.repair||{}))if(!parts[key]||digest(parts[key].value)!==digest(value))
       parts[key]={value,from:scene.phase.id,by:'author'};
     const last=history.at(-1);
     obj.custody={origin:obj.origin,creator:obj.creator||r.builder,material:obj.properties?.material,
       users:obj.users||r.ctx.culture,custodian:last?.custodian||obj.properties?.custodian||zone.authority.custodian,
       access:last?.access||zone.authority.access,since:last?.from||r.ctx.from,parts};
   }
 }
}
function preserve(scenes){
 for(let i=1;i<scenes.length;i++){
   const scene=scenes[i],before=scenes[i-1];
   const renewed=new Set(scene.sites.filter(site=>{
     const h=scene.entities[site.owner].history.at(-1);
     return h.from===scene.phase.id&&rebuild.includes(h.change);
   }).map(z=>z.id));
   // These are continuing instances, not reissues of a prototype in the
   // receiving culture. Approval can still replace an individual component.
   for(const e of Object.values(scene.entities)){
     if(!e.id.startsWith('mark:')||renewed.has(e.site))continue;
     const old=before.entities[e.id];
     if(!old||old.role!==e.role||old.sample!==e.sample||!old.custody)continue;
     e.origin=old.origin;e.creator=old.creator;e.variant=old.variant;
     scene.samples[e.variant]??=clone(before.samples[old.variant]);
     e.custody.origin=old.custody.origin;e.custody.creator=old.custody.creator;
     if(e.users===old.users&&e.custody.custodian===old.custody.custodian&&e.custody.access===old.custody.access)
       e.custody.since=old.custody.since;
   }
   const keep=new Set(Object.values(scene.entities).map(e=>e.variant).filter(Boolean));
   for(const id of Object.keys(scene.samples))if(!keep.has(id)&&id.startsWith('mark:'))delete scene.samples[id];
 }
}
module.exports={install,preserve,carry,layer,rights,objects,byName,rebuild};
