'use strict';
const {VERSION,kind,digest,check,schema,clone,plain,own,changes,isText}=require('./core');
const {library}=require('./library');
const {brief}=require('./interview');
const {checkStory,stateAt}=require('./contract');
const {compile}=require('./compile');
const {auditEdges,route,Walk}=require('./proof');
function worldHash(w){
  const {contentDigest,label,...body}=w;
  return digest(body);
}
function verifyWorld(w){
  schema(w,'world');
  check(isText(w.signature)&&isText(w.contentDigest)&&w.contentDigest===worldHash(w),'world',
    'Обнаружены внешние изменения / World edited outside the approval pipeline',
    ['Сохранить под новым именем','Перенести правки в исходный замысел и проверить разницу']);
}
function checkWorld(w,exercise=true){
  schema(w,'world');if(w.signature!==undefined||w.contentDigest!==undefined)verifyWorld(w);
  const report=[];
  check(w.phases?.length===w.snapshots?.length&&w.snapshots.length,'phases','Пропущены исторические состояния');
  for(const [i,s] of w.snapshots.entries()){
    check(s.phase.id===w.phases[i].id,s.phase.id,'Срезы не по порядку');
    const flags=new Set(Object.keys(s.actions));
    const ids=new Set();
    for(const [id,e] of Object.entries(s.entities)){
      check(id===e.id&&(!e.parent||s.entities[e.parent]?.children.includes(id)),id,'Отсутствует владелец / Orphan');
      if(e.variant)check(s.samples[e.variant],e.variant,'Образец не найден');
      for(const c of e.children)check(s.entities[c]?.parent===id,c,'Неверная принадлежность');
    }
    for(const p of s.parts){
      check(s.entities[p.owner]&&p.p.length===3&&p.p.every(Number.isFinite),p.owner,'Нет владельца или координат');
      if(p.hide)check(flags.has(p.hide)||s.links.some(l=>l.gate===p.hide),p.hide,'Неизвестный переключатель');
      if(p.show)check(flags.has(p.show)||s.links.some(l=>l.gate===p.show),p.show,'Неизвестный переключатель');
    }
    for(const [key,a] of Object.entries(s.actions)){
      check(a.id===key&&s.nodes[a.node]&&s.entities[a.owner]&&a.requires.every(r=>flags.has(r)),key,'Нет подхода или условия действия');
    }
    for(const e of s.edges){
      for(const id of e.needs||[])check(flags.has(id),e.id,'Нет условия перехода '+id);
      check(!ids.has(e.id)&&s.nodes[e.a]&&s.nodes[e.b]&&s.entities[e.owner],e.id,'Повтор или отсутствующие концы связи');
      ids.add(e.id);
    }
    require('./ledger').validate(s,w);
    const surfaces=exercise?require('./obligations').auditSurface(s):null;
    const tests=surfaces?.failures||[];
    check(!tests.length,s.phase.id,'Граф и геометрия не совпадают / Physical mismatch '+JSON.stringify(tests[0]),
      ['Уточнить положение предмета','Выбрать другой тип','Изменить границы']);
    if(i===w.snapshots.length-1){
      for(const z of s.sites)check(route(s,s.start,z.id+'.square',flags),z.id,
        'Зона недоступна от старта / Missing route',['Задать переход','Исключить необязательный участок из текущей сборки']);
      if(exercise){
        const walk=new Walk(s);
        const remaining=new Set(flags);
        while(remaining.size){
          let found=false;
          for(const id of remaining){
            const a=s.actions[id];
            if(!a.requires.every(k=>walk.field.flags.has(k))||!route(s,walk.node,a.node,walk.field.flags))continue;
            walk.act(id);remaining.delete(id);found=true;
          }
          check(found,'actions','Недостижимые условия / Unsatisfied '+[...remaining].join(', '));
        }
        walk.end(w.mission?.goal);
      }
    }
    let routes;
    if(w.exploration&&i===w.snapshots.length-1){
      check(w.exploration.phase===s.phase.id&&w.exploration.library===w.lock.topology,s.phase.id,'Срез и версия маршрутов / Route version mismatch');
      const r=exercise?require('./route-compile').recheck(s,w.exploration):w.exploration.summary;
      routes={status:r.status,verified:r.verified.length,states:r.worldStates,local:r.localStates,shortcuts:r.shortcuts};
    }else check(!w.lock.topology||!w.signature||i!==w.snapshots.length-1,'routes','Нет проверки маршрутов / Missing route proof');
    report.push({id:s.phase.id,entities:Object.keys(s.entities).length,paths:s.edges.length,parts:s.parts.length,actions:flags.size,surfaces,...routes?{routes}:{}});
  }
  return report;
}
function dependencies(s,L){
  const db=checkStory(s,L),decisions=[],ruleKeys=new Set(),local=new Set();
  for(const [i,p] of s.phases.entries())for(const z of s.sites){
    const r=stateAt(s,db,z,i,L);
    if(!r)continue;
    for(const d of r.log){
      if(!d.omitted&&L.byRule[d.rule])ruleKeys.add(d.rule);
      if(d.rule.startsWith('local.'))local.add(d.rule.slice(6));
    }
    decisions.push({phase:p.id,site:z.id,horizon:r.ctx.horizon,culture:r.ctx.culture,type:r.type,
      family:r.family.id,brief:r.brief,programme:r.family.pattern,scope:r.scope,significance:r.significance,
      chosen:r.selection.selected,alternatives:r.selection.alternatives,ties:r.selection.ties,
      selection:{ranked:r.selection.shortlist,excluded:r.selection.rejected,eligible:r.selection.eligible,candidates:r.selection.candidates},
      activities:[...new Set([...(r.ctx.activities||[]),...r.brief.jobs])].map(key=>({key,ru:L.jobs[key],en:key,requested:!!r.ctx.activities?.includes(key)})),
      profile:L.horizons[r.ctx.horizon],origin:r.origin,patron:r.ctx.patron,mandate:r.ctx.mandateRecord?.id,
      capability:r.ctx.capability||null,belief:r.ctx.belief,account:r.ctx.myth||null,
      applications:r.ctx.practices,properties:r.values,trace:r.log});
  }
  return {decisions,ruleKeys,unapplied:(s.extensions||[]).filter(x=>!local.has(x.id)).map(x=>({id:x.id,why:x.except}))};
}
function fingerprint(world){
  return Object.fromEntries(world.snapshots.flatMap(s=>{
    const shapes=Object.create(null);
    for(const p of s.parts)(shapes[p.owner]??=[]).push(p);
    for(const p of s.terrain)(shapes[p.owner]??=[]).push(p);
    const rows=Object.values(s.entities).map(e=>{
      const props={...e};delete props.children;
      const data={record:digest(props),geometry:digest(shapes[e.id]||[]),paths:digest(s.edges.filter(y=>y.owner===e.id)),
        use:digest(Object.values(s.actions).filter(y=>y.owner===e.id))};
      return [s.phase.id+'/'+e.id,data];
    });
    if(world.exploration?.phase===s.phase.id)for(const r of [world.exploration.main,...world.exploration.districts]){
      rows.push(['exploration/routes:'+(r.id||r.site),{record:digest([r.plan,r.traits,r.exception,r.elements]),
        geometry:digest([r.nodes,r.parts,r.terrain]),paths:digest([r.initial,r.edges,r.finish]),use:digest([r.marks,r.training])}]);
    }
    return rows;
  }));
}
function compare(old,newer){
  const diff={source:[],affected:[],unchanged:0,added:[],removed:[]};
  const a=old.snapshots?fingerprint(old):old,b=fingerprint(newer);
  for(const k of Object.keys(a)){
    if(!own(b,k))diff.removed.push(k);
    else {const fields=Object.keys(a[k]).filter(f=>a[k][f]!==b[k][f]);
      if(fields.length)diff.affected.push({id:k,fields});else diff.unchanged++}
  }
  for(const k of Object.keys(b))if(!own(a,k))diff.added.push(k);
  return diff;
}
function retain(previous,next){
  const kept=[],touched=[];
  for(const field of ['actions','links']){
    if(Array.isArray(previous[field])&&!previous[field].length&&next[field]===undefined){
      next[field]=[];kept.push(field+'/empty');
    }
  }
  for(const top of ['overrides','bindings']){
    const copy=(from,to,keys)=>{
      for(const [k,v] of Object.entries(from)){
        check(!['constructor','__proto__','prototype'].includes(k),k,'Unsupported ID');
        const path=keys.concat(k);
        if(!own(to,k)){to[k]=clone(v);kept.push(path.join('/'))}
        else if(plain(v)&&plain(to[k]))copy(v,to[k],path);
        else if(digest(v)!==digest(to[k]))touched.push({path:path.join('/'),before:v,after:to[k]});
      }
    };
    if(previous[top])copy(previous[top],next[top]??={},[top]);
  }
  function keepFields(old,target,path,fields){
    for(const key of fields){
      if(!own(old,key))continue;
      const k=path+'/'+key;
      check(target,k,'Пропал объект с авторской разметкой',['Привязать прежний ID','Сохранить отдельную версию замысла']);
      if(!own(target,key)){
        target[key]=clone(old[key]);kept.push(k);
      }else if(digest(old[key])!==digest(target[key])){
        touched.push({path:k,before:old[key],after:target[key]});
      }
    }
  }
  if(previous.exploration){
    next.exploration??={};
    keepFields(previous.exploration,next.exploration,'exploration',['facts','abilities']);
  }
  for(const z of previous.sites){
    const target=next.sites.find(a=>a.id===z.id);
    keepFields(z,target,z.id,['entry','boundary','reserve']);
    for(const h of z.history){
      const nextAge=target?.history.find(a=>a.from===h.from);
      require('./decisions').retain(h,nextAge,z.id+'/'+h.from,kept);
      keepFields(h,nextAge,z.id+'/'+h.from,['properties','needs','type','approach','access','influences','rejectedTypes']);
    }
  }
  for(const field of ['cultures','charters','phases']){
    for(const old of previous[field]||[]){
      const row=next[field]?.find(x=>x.id===old.id);
      if(!row)continue;
      require('./decisions').retain(old,row,field+'/'+old.id,kept);
    }
  }
  for(const z of previous.items||[]){
    const target=next.items?.find(a=>a.id===z.id);
    for(const h of z.history)keepFields(h,target?.history.find(a=>a.from===h.from),z.id+'/'+h.from,['at']);
  }
  for(const l of previous.links||[])keepFields(l,next.links?.find(x=>x.id===l.id),l.id,['via']);
  return {kept,touched};
}
function manual(s){
  for(const [k,set] of Object.entries(s.overrides||{})){
    check(['items','samples','sites'].includes(k)&&plain(set),k,'Нет получателя правки');
    for(const [id,patch] of Object.entries(set)){
      const row=s[k]?.find(r=>r.id===id);
      check(row&&plain(patch),id,'Исчез объект с ручной привязкой / Orphaned override',['Вернуть ID','Перенести правку вручную']);
      if(k==='sites'){
        check(Object.keys(patch).every(k=>k==='properties'||k==='entry'),id,'Ожидаются properties и/или entry');
        if(patch.entry)row.entry=clone(patch.entry);
        if(patch.properties)row.history.at(-1).properties={...row.history.at(-1).properties,...patch.properties};
      }else{
        const fields=k==='items'?['at','repair','condition','components']:['material','size','motif','components','name'];
        check(Object.keys(patch).every(f=>fields.includes(f)),id,'Неизвестное поле экземпляра или образца');
      }
    }
  }
  return s;
}
function seal(value){const {signature,...rest}=value;return digest(rest)}
function verify(value,type){
  schema(value,type);check(value.signature===seal(value),type,'Документ менялся после проверки / Review again',['review','approve']);
}
function review(input,prior=null,L=library()){
  if(input.schema===kind('design'))verify(input,'design');
  else if(input.schema!==kind('draft'))schema(input,'story');
  const draft=input.schema===kind('draft')?input:null;
  const raw=clone(input.authored||input.source||input);schema(raw,'story');
  const intent=require('./intent'),adapt=require('./adaptation');
  if(prior)verify(prior,'design');
  const previous=prior?.authored||prior?.source;
  // Externally pinned spans are reinstated before planning, including when the
  // new input asks for automatic routes. An explicit empty list is never filled.
  const automatic=raw.links===undefined;
  const pins=(previous?.links||[]).filter(l=>l.via);
  const protect=prior?retain(automatic&&pins.length?{...previous,links:undefined}:previous,raw):{kept:[],touched:[]};
  const authored=clone(raw);manual(raw);
  const {source:s,decisions:suggestions}=intent.complete(raw,L,{pins});
  if(automatic&&pins.length){
    for(const pin of pins){
       const next=s.links.find(l=>l.id===pin.id&&l.a===pin.a&&l.b===pin.b);
       check(next,pin.id,'Изменены конечные точки закреплённого перехода');
       next.via=clone(pin.via);protect.kept.push(pin.id+'/via');
    }
    authored.links=clone(s.links);
  }
  const answers={...prior?.answers,...input.answers};
  const issues=require('./decisions').find(s);
  const {resolutions,conflicts}=issues.length?{resolutions:[],conflicts:issues}:adapt.solve(s,L);
  let world,geometries,placement;
  if(!conflicts.length){
    const inspect=()=>{
      const saved=require('./revision').inherit(s,prior,L);
      return require('./route-repair').solve(s,L,saved,project=>{
        const w=compile(s,L,project);
        const geometries=checkWorld(w);
        placement=project;
        return {world:w,geometries};
      });
    };
    ({world,geometries}=adapt.physical(s,L,resolutions,conflicts,inspect));
  }
  if(world)conflicts.push(...require('./decisions').obligations(s,world,L));
  const info=brief(s,draft?{...draft,answers}:null,L,answers);
  info.suggestions=suggestions;
  const routes=world?.exploration;
  if(routes)info.routes=require('./route-compile').describe(routes);
  if(world?.meaning)info.review=require('./ledger').report(world);
  if(conflicts.length){
    const preview=adapt.inspection(s,conflicts,L);
    const result={schema:kind('review'),lock:L.lock,source:s,authored,answers,chosen:{},decisions:[],unapplied:[],geometries:[],
      protection:protect,changes:prior?{source:changes(previous,authored)}:null,replaces:prior?.signature||null,brief:info,
      resolutions,conflicts,preview,geometryDigest:null};
    result.signature=seal(result);return result;
  }
  const evaluation=dependencies(s,L);
  for(const [site,plot] of Object.entries(world.layout))if(plot.shift)info.suggestions.push({site,kind:'position',...plot.shift,why:plot.shift.reason});
  for(const d of evaluation.decisions){
    const snapshot=world.snapshots[world.phases.findIndex(p=>p.id===d.phase)];
    d.effects=snapshot.entities['zone:'+d.site].effects;
    const zone=snapshot.entities['zone:'+d.site];
    if(zone.evidence)Object.assign(d,{tally:zone.evidence.counts,services:zone.evidence.services,sourceFacts:zone.evidence.facts,
      authority:zone.authority,lineage:zone.lineage});
    const host=snapshot.entities['building:'+d.site];
    d.spatial=host.plan?{...host.plan,...(host.access?{threshold:host.access.actual}:{})}:host.access||{section:host.area.floors?'vertical':'outdoor'};
    d.placements=host.applications;d.realized=host.realized;
    d.replacements=resolutions.filter(x=>x.site===d.site&&x.from===host.history.at(-1).from);
  }
  for(const r of resolutions){
    const card=L.cards[r.requested],brief=L.briefs[r.requested];
    if(card||brief)r.requestedName={ru:card?.name_ru||brief?.ru,en:card?.name_en||brief?.en};
    const phase=world.snapshots.find(p=>p.phase.id===r.from);
    const host=phase.entities['building:'+r.site];
    check(r.constraint==='roofEntry'?host.access?.actual===r.actual:host.type===r.actual,r.site,'Результат подбора разошёлся с проверенной сборкой');
    r.verified={phase:r.from,entity:host.id,physical:true,dimensions:[host.area.width,host.area.depth]};
  }
  for(const key of Object.keys(s.bindings||{})){
    check(world.snapshots.some(x=>x.entities[key]||x.samples[key]||Object.values(x.samples).some(v=>v.ref===key)),key,'Привязка потеряла получателя');
  }
  for(const f of world.snapshots)for(const w of f.decisions)evaluation.ruleKeys.add(w.rule);
  const chosen=Object.fromEntries([...evaluation.ruleKeys].sort().map(id=>[id,L.byRule[id].version]));
  const changeset=prior?compare(prior.summary,world):null;
  if(changeset)changeset.source=changes(prior.source,s);
  const res={schema:kind('review'),lock:L.lock,source:s,authored,answers,chosen,decisions:evaluation.decisions,resolutions,conflicts,
    unapplied:evaluation.unapplied,brief:info,geometries,protection:protect,changes:changeset,replaces:prior?.signature||null,
    placement,contribution:world.contribution,geometryDigest:digest(world)};
  res.signature=seal(res);return res;
}
function approve(proposal,L=library()){
  verify(proposal,'review');require('./adaptation').rejected(proposal,L);
  check(!proposal.brief.questions.length,'answers','Остались существенные вопросы / Resolve in draft: '+proposal.brief.questions.map(q=>q.id).join(', '));
  const {source,answers,chosen,decisions,unapplied,lock,geometryDigest,replaces}=proposal;
  check(digest(lock)===digest(L.lock),'library','Библиотека изменилась / Review with current library');
  const world=compile(source,L,proposal.placement);
  check(digest(world)===geometryDigest,'geometry','Предпросмотр устарел / Review changed');
  const design={schema:kind('design'),source,authored:proposal.authored,resolutions:proposal.resolutions,answers,chosen,decisions,unapplied,assumptions:proposal.brief.assumptions,
    suggestions:proposal.brief.suggestions,routes:proposal.brief.routes,lock,geometryDigest,replaces,placement:proposal.placement,layout:world.layout,summary:fingerprint(world)};
  design.signature=seal(design);return design;
}
function build(design,L=library()){
  verify(design,'design');
  check(digest(design.lock)===digest(L.lock),'version','Версии изменились / Version mismatch',['review DESIGN --against DESIGN','Использовать прежнюю библиотеку']);
  const world=compile(design.source,L,design.placement);
  check(digest(world)===design.geometryDigest,'geometry','Геометрия изменилась / Review with this compiler');
  checkWorld(world);
  const w={...world,signature:design.signature,decisions:design.decisions,resolutions:design.resolutions,suggestions:design.suggestions,answers:design.answers,assumptions:design.assumptions,
    rejected:design.source.rejected||[],unapplied:design.unapplied};
  w.contentDigest=worldHash(w);
  return w;
}
module.exports={review,approve,build,verify,checkWorld,compare,manual,verifyWorld};
