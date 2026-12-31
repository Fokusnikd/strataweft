'use strict';
const {check,round,clone,digest,Conflict}=require('./core');
const {permission,learner,choose}=require('./route-planner');
const {District,qualify}=require('./route-space');
const {network,returning,approaches}=require('./route-network');
const {trail}=require('./route-trail');
const {gate}=require('./route-threshold');
const {signs,hide}=require('./route-signs');
const {course}=require('./route-training');
const {verify,certify,trial,compare,contrast}=require('./route-check');
const M=require('./route-motion'), S=require('./route-search');
function loadRules(g){
 const flags=[g.escort,g.cargo].filter(Boolean);
 if(!flags.length)return;
 for(const e of g.edges){
   if(['use','rest'].includes(e.kind))continue;
   if(['walk','ride','gate','transfer'].includes(e.kind)){
     if(g.escort)e.escort=g.escort;
     if(g.cargo)e.cargo=g.cargo;
   }else e.not=[...new Set([...(e.not||[]),...flags])];
 }
}
function makeDistrict(s,z,sc,plan,progression,frame,L){
 const d=new District(s,z,sc,plan,progression,frame,L);
 network(d);trail(d);gate(d);returning(d);hide(d);signs(d);
 const school=progression.order.filter(k=>k.at===z.id);
 school.forEach((grant,i)=>course(d,grant,i));
 // An ability route can be a later shortcut. It cannot count as a second
 // entry for someone who has not yet obtained the ability. If necessary,
 // add an exterior stair now and keep the learned move for a faster return.
 const test=qualify(clone(d.g)),first=progression.initial.map(k=>'skill.'+k);
 const accessible=compare(test,first);
 if(!accessible[0].path&&compare(test)[0].path){
   d.useSlot('outer');
   const info=d.g.elements[d.owner];
   info.name=d.tr('Лестница до обучения','Approach before training');
   info.why={ru:'До получения умения доступна длинная лестница.',en:'A longer flight of steps can be used before learning the ability.'};
   d.node('outside',12,-16.35,.92,info.name,1.29);
   d.go('a','outside',{via:[[3.45,-13.47,.57]],w:1.66,mat:'stone'});
   d.take('outside','stair','Отпустить трос лестницы','Release the stair cable');
   d.take('b','stair','Поставить лестницу','Deploy stairs');
   d.go('outside','b',{via:[[20.12,-15.61,1.3]],need:['stair'],style:{show:'stair'},mat:'timber'});
 }
 // Real position and at least one path to it are required even for an
 // optional site. No interaction can be completed from a different site.
 // Where both approaches only require walking, give the public entrance
 // its own operable threshold. Both landings have a reachable control.
 const dryRun=qualify(clone(d.g));
 if(contrast(compare(dryRun)).status==='same-method'){
   d.useSlot('passage');
   const end=d.at('merge')?'merge':'out',key='crossing';
   const labels=d.ctx.water?['Поднять мостки','Raise the gangway']:d.ctx.shrine?
     ['Отвести створку ворот','Slide the ceremonial gate']:['Откинуть засов','Release the bolt'];
   const item=d.g.elements[d.owner];item.name=d.tr(...labels);
   item.why={ru:'На обоих подходах хватало ходьбы. У дальней калитки нужен отдельный приём.',en:'Both approaches were walks. Operate the far wicket from either landing.'};
   for(const n of ['d',end])d.take(n,key,...labels);
   d.barrier('d',end,key,{t:.27,width:3.43,mat:d.ctx.water?'timber':'oak'});
   for(const e of d.g.edges)if(e.from==='d'&&e.to===end||e.from===end&&e.to==='d'){
     (e.need??=[]).push(key);
   }
 }
 const g=qualify(d.g);
 if(sc.sites)require('./route-land').shape(d);
 loadRules(g);
 return g;
}
function confirm(g,sc){
 const a=certify(sc,g);
 const error=a.errors[0];
 const failed= a.undemonstrated[0]|| (error&&g.elements[error.owner]?.pattern);
 const visible=a.signals.filter(x=>x.visible||x.volume>.2);
 const blind=a.signals.length&&!visible.length;
 return {a,error,failed,blind};
}
function place(s,z,sc,progression,L,used){
 const excluded=new Set(),attempts=[],frames=approaches(sc,z,s.seed);
 let last,frame=0,flat=false;
 function decline(reason){
   const fresh=choose(s,sc,z,progression,L,used,excluded);
   if(progression.order.some(a=>a.at===z.id))
     throw new Conflict(z.id,'Некуда поставить обучение / Cannot place skill course · '+reason);
   return {site:z.id,exception:reason,attempts,decisions:fresh.decisions.map(c=>c.status==='selected'?{id:c.id,status:reason}:c)};
 }
 // Failed joins are retried with another approach. On incompatible room
 // assemblies replace the offending rule, then reconsider the combination.
 for(;;){
   const plan=choose(s,sc,z,progression,L,used,excluded);
   if(plan.exception)return decline(plan.exception);
   if(!frames[frame])return decline('frontage');
   const g=makeDistrict(s,z,sc,plan,progression,{...frames[frame],flat},L);
   const {a,error,failed,blind}=confirm(g,sc);
   let bad=failed;
   if(blind)bad=g.plan.cue||g.plan.terrain;
   if(!bad&&!error&&a.status==='pass'&&a.contrast.status==='distinct'){
     g.audit=a;g.attempts=attempts;g.frame=frame;
     for(const id of Object.values(g.plan))used.add(id);
     return require('./route-service').join(s,sc,g,certify);
   }
   const arrival=error&&[error.from,error.to].includes('street');
   if(!flat&&(error||blind)&&!arrival){
     attempts.push({id:bad,approach:frame,why:error?.reason||'occluded',repair:'regrade-landings'});
     flat=true;continue;
   }
   if(arrival&&frame+1<frames.length){
     attempts.push({approach:frame,why:error.reason,repair:'move-ramp'});frame++;flat=false;continue;
   }
   if(!bad&&error)bad=g.elements[error.reason]?.pattern;
   if(!bad&&a.contrast.status!=='distinct')bad=g.plan.threshold||g.plan.junction||g.plan.terrain;
   if(!bad)bad=g.plan.secret||g.plan.exit||g.plan.cue||g.plan.threshold||g.plan.terrain||g.plan.junction;
   last={id:bad,why:error?.reason||(blind?'occluded':a.status),step:error?.edge,failure:a.failure,approach:frame};
   attempts.push(last);
   if(!bad||excluded.has(bad))return decline(a.status==='unknown'?'unverified':'space');
   excluded.add(bad);flat=false;
 }
}


// Visit order matters only where the narrative says it does. Physical
// subgraphs share coordinates with the parent, but have local mechanisms.
// An excursion has a single interface (street, completion flag) and a proof
// of escape. No reset or cross-zone switch is assumed by the world search.
const region=require('./route-region');
const discovery=require('./route-discover');
const {physical}=require('./route-check');
function proveVisits(sc,g,pr){
 const stages=[...pr.initial];
 const results=[];
 const measure=M.sweeper(M.field(sc,g),g);
 for(const n of [null,...pr.order]){
   if(n)stages.push(n.id);
   const skills=stages.map(k=>'skill.'+k);
   const flags=new Set(skills), street={node:'street'};
   const target={...g.finish,node:'street'};
   const ok=g.training?.every(t=>!t.required||flags.has('skill.'+t.id))??true;
   const errors=new Map();
   const r=S.run(g,{start:'street',flags,finish:target,escape:street,strict:ok,pass:(e,st,next)=>{
     const {test}=measure(e,st,next);
     if(!test.ok&&!errors.has(e.id))errors.set(e.id,{edge:e.id,reason:test.reason});
     return test.ok;
   }});
   const proof=r.path&&M.replay(sc,g,r.path,{start:'street',flags,finish:target});
   const approaches=compare(g,flags);
   results.push({after:n?.id||null,available:stages.slice(),requiredReady:ok,
     approaches:approaches.map(a=>({side:a.side,path:a.path,status:a.status})),contrast:contrast(approaches),
     status:r.status,unsafe:r.unsafe,states:r.states,steps:r.path,
     distance:proof?.ok?round(proof.distance):null});
   if(errors.size||r.status==='unknown'||r.unsafe!==0||ok&&(r.status!=='pass'||!proof?.finished)||
         !approaches.every(u=>u.status==='pass')||contrast(approaches).status!=='distinct'){
     const stage=n?.id||'start';
     const error=new Conflict(g.site,'Не подтверждено прохождение после получения умения / Unverified progression · '+
       stage+' · '+r.status+' · '+JSON.stringify(r.failure||errors.values().next().value||contrast(approaches)));
     error.report={stage,failure:r.failure,errors:[...errors.values()]};
     throw error;
   }
 }
 return results;
}
function project(sc,exp,except=null){
 return require('./route-lab').base(sc,exp,except);
}
// Give repeated shelters, landings and rooms stable, distinct captions.
// Only the generated label changes. Authored names and graph ids stay intact.
function distinguish(g){
 const used=new Set(),next=new Map();
 for(const key of Object.keys(g.nodes)){
   const title=g.labels[key];
   if(!title)continue;
   let n=next.get(title)||1,name=title;
   while(used.has(name))name=title+' · '+(++n);
   next.set(title,n);used.add(name);g.labels[key]=name;
 }
}
function analyze(s,sc,L){
 const progression=learner(s),used=new Set();
 const districts=s.sites.map(z=>z.attachment?{site:z.id,exception:'annex',decisions:[]}:
   place(s,z,sc,progression,L,used));
 const exp={schema:'strataweft.routes/1',phase:sc.phase.id,library:L.lock.topology,progression,districts,
    names:L.topology.traits,conditions:L.topology.vocabulary,patterns:Object.fromEntries(L.topology.patterns.map(c=>[c.id,c.title]))};
 for(const r of districts)if(r.exception&&!['closed','authored','annex'].includes(r.exception)){
   throw new Conflict(r.site,'Нет проверенного подхода / Unverified approach · '+JSON.stringify(r.attempts.slice(-1)),['Пересмотреть планировку','Проверить привязанные входы']);
 }
 for(const d of districts.filter(r=>r.nodes)){
    const base=project(sc,exp,d);
    d.discovery=discovery.scan(base,d,progression);
    loadRules(d);
    for(;;){
      d.audit=certify(base,d);
      if(d.audit.status!=='pass'||d.audit.approaches.some(x=>!x.path)){
        check(d.discovery.registered.length,d.site,'Конфликт соседних участков / Conflicting districts · '+
           JSON.stringify(d.audit.errors[0]||d.audit.failure||d.audit.status));
        discovery.remove(d,'changed-state',d.audit);
        continue;
      }
      try{d.stages=proveVisits(base,d,progression);break}
      catch(err){
        if(!(err instanceof Conflict)||!err.report||!d.discovery.registered.length)throw err;
        discovery.remove(d,'ability-order',err.report);
      }
    }
 }
 let prev;
 for(const noGates of [false,true]){
   const g=exp.main=region.region(s,sc,districts,progression,{traits:L.topology.traits,noGates});
   const base=project(sc,exp,g);
   g.discovery=discovery.scan(base,g,progression);
   let result=g.audit=region.audit(s,base,g,districts);
   while(result.status!=='pass'&&g.discovery.registered.length){
     discovery.remove(g,'world-state',result);
     result=g.audit=region.audit(s,base,g,districts);
   }
   if(result.status==='pass'){
     if(prev)exp.correction=prev;
     break;
   }
   if(result.status==='unknown'||!result.errors.length||noGates)break;
   prev={reason:result.errors[0],replacement:'open-crossings'};
 }
 const root=exp.main,a=root.audit;
 check(a.status==='pass','journey','Нарушение проходимости / Route '+a.status+' · '+JSON.stringify(a.failure||a.errors[0]||a.missing));
 for(const row of [a,...a.examples]){
   const result=M.replay(project(sc,exp,root),root,row.path,{flags:row.flags});
   check(result.ok&&result.finished,'journey','Не удалось воспроизвести / Could not replay '+result.blocked+' '+result.reason);
   row.distance=round(result.distance);
 }
 for(const g of [root,...districts])if(g.nodes)distinguish(g);
 const all=districts.flatMap(d=>d.decisions||[]);
 const ids=status=>[...new Set(all.filter(r=>status.includes(r.status)).map(r=>r.id))].sort();
 const receipts=districts.flatMap(d=>Object.entries(d.audit?.proofs||{}));
 const verified=[...new Set(receipts.filter(([k,v])=>v.tested&&v.path).map(([k])=>k))].sort();
 const selected=ids(['selected']);
 check(selected.length===verified.length,'topology','Нет подтверждения / Missing effect');
 exp.summary={applicable:ids(['selected','alternative','fit']),selected,built:[...new Set(receipts.map(([k])=>k))].sort(),verified,
   applications:receipts.length,worldStates:a.states,localStates:districts.reduce((v,d)=>v+(d.audit?.states||0),0),
   shared:a.shared,shortcuts:[root,...districts].reduce((n,d)=>n+(d.discovery?.registered?.length||0),0),
   exceptions:districts.filter(d=>d.exception).map(d=>({site:d.site,reason:d.exception})),status:a.status};
 return exp;
}
function recheck(sc,exp){
 const models=[exp.main,...exp.districts.filter(r=>r.nodes)];
 const proofs=new Set();
 for(const g of models){
   const base=project(sc,exp,g);
   const root=g===exp.main;
   for(const cut of g.discovery.registered){
     const flags=[...g.initial,...exp.progression.available.map(k=>'skill.'+k)];
     const settings={start:cut.from,flags,finish:{node:cut.to}};
     const before=M.replay(base,g,cut.prior,settings),after=M.replay(base,g,cut.route||[cut.id],settings);
     check(before.finished&&after.finished&&round(before.distance)===cut.previous&&round(after.distance)===cut.length&&
       round(before.distance-after.distance)===cut.saving&&cut.saving>0,cut.id,'Обход не подтверждён / Unverified detour');
   }
   const now=root?physical(base,g).summary:verify(base,g);
   check(now.status==='pass'&&now.unsafe===0&&!now.errors.length&&
     digest(now)===digest(Object.fromEntries(Object.keys(now).map(k=>[k,g.audit[k]]))),g.id,
     'Проверка модели не совпала / Inconsistent movement · '+JSON.stringify(now.errors[0]||now.failure));
   if(!root){
     check(now.contrast.status==='distinct'&&digest(proveVisits(base,g,exp.progression))===digest(g.stages),
       g.id,'Изменился порядок прохождения / Inconsistent progression');
     for(const id of Object.values(g.plan)){
       const r=now.proofs[id];
       check(r?.tested&&r.path&&M.replay(base,g,r.path).ok,id,'Не подтверждено действие / Unverified effect');
       proofs.add(id);
     }
   }
   for(const r of [g.audit,...g.audit.examples||[]]){
     const result=M.replay(base,g,r.path,{flags:r.flags});
     check(result.ok&&result.finished&&(!root||round(result.distance)===r.distance),g.id,'Путь не воспроизводится / Failed replay '+result.blocked);
   }
 }
 for(const key of ['selected','built','verified'])check(digest([...proofs].sort())===digest(exp.summary[key]),key,'Несовпадение списка приёмов / Invalid route manifest');
 return exp.summary;
}
// review, approve and build can share an immutable local result in one process.
// The key includes the actual assembled scene (including custom placement).
const cache=new Map();
function generate(s,sc,L){
 const key=digest([s,sc,L.lock.topology]);
 if(!cache.has(key)){
   const exp=analyze(s,sc,L);
   if(cache.size>=12)cache.delete(cache.keys().next().value);
   cache.set(key,JSON.stringify(exp));
 }
 return JSON.parse(cache.get(key));
}
function describe(exp,site,id){
 const d=site?exp.districts.find(t=>t.site===site):null;
 check(!site||!!d,site,'Неизвестное место / Unknown site');
 if(id){
   const records=(d?[d]:exp.districts).flatMap(r=>{
      const choice=r.decisions?.find(x=>x.id===id);
      if(!choice)return [];
      const object=Object.values(r.elements||{}).find(a=>a.pattern===id);
      const produced=object?{object,transitions:r.edges.filter(e=>e.owner===object.id).map(e=>e.id),
         landmarks:r.marks.filter(m=>m.owner===object.id).map(m=>({kind:m.kind,node:m.node,target:m.target,at:m.at})),
         parts:r.parts.filter(q=>q.owner===object.id).length}:null;
      return [{site:r.site,...choice,produced,verification:r.audit?.proofs[id],attempts:r.attempts?.filter(x=>x.id===id)}];
   });
   check(records.length,id,'Нет оценки / No matching assessment');
   return records;
 }
 if(d)return {site:d.site,name:d.name,traits:d.traits,survey:d.survey,absent:d.absent,decision:d.decisions,exception:d.exception,attempts:d.attempts,
    stages:d.stages,discovery:d.discovery,audit:d.audit};
 return {schema:exp.schema,library:exp.library,progression:exp.progression,...exp.summary,
   examples:exp.main.audit.examples,lost:exp.main.audit.lost,correction:exp.correction,repair:exp.repair,
   districts:exp.districts.map(r=>({site:r.site,name:r.name,plan:r.plan,connection:r.connection,exception:r.exception,states:r.audit?.states,
     approaches:r.audit?.approaches.map(a=>({length:a.length,actions:a.actions,techniques:a.techniques})),shortcut:r.audit?.savings}))};
}
module.exports={makeDistrict,place,project,analyze,recheck,proveVisits,generate,describe};
