#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {check,kind,read,asset,clone,schema,safeKey,VERSION,stable,digest}=require('./core');
const {library}=require('./library');
const {review,approve,build,checkWorld,verify,verifyWorld}=require('./review');
const {propose,brief}=require('./interview');
const {html}=require('./bundle');
const help=`Strataweft ${VERSION} · Node.js 18+ · local / локально
  movement                                 isolated ability tests / проверка навыков
  catalog [TEXT] [--id ID | --chapter GROUP | --lens 1..84 | --concepts | --inheritance | --audit]
  catalog --routes [TEXT | --id ID | --concepts | --audit]
  interview STORY.txt --out draft.json [--title TITLE] [--seed N] [--en]
  questions draft.json                     one author batch / все вопросы
  example [ID] [--routes] [--out story.json] list or export an independent example
  review draft.json|story.json|design.json --out review.json [--against previous.design.json] [--view preview.html]
  approve review.json --out design.json     only after author acceptance
  build design.json --out world.json [--view scene.html]
  inspect world.json [--id ID | --audit | --why RECORD] [--site SITE] [--phase ID]
  inspect world.json --routes [--id PATTERN] [--site SITE]
  check FILE.json                          world, design, draft, review or story
  viewer world.json --out scene.html        offline HTML
  demo [ID] [--routes] --out scene.html     default collection or route studies
  --replace on JSON only with a matching approved predecessor. Use fresh filenames for HTML.
Форматы 1.7 остаются в world.py и strataweft-3d-1.7.html.`;
function parse(argv){
 const a=[],opts={};
 for(let i=0;i<argv.length;i++){
   const key=argv[i];
   if(!key.startsWith('--'))a.push(key);
   else if(['--en','--help','--replace','--audit','--version','--concepts','--inheritance','--routes'].includes(key))opts[key.slice(2)]=true;
   else if(['--out','--title','--id','--phase','--chapter','--lens','--against','--why','--site','--seed','--view','--limit'].includes(key)){
     check(argv[i+1]&&!argv[i+1].startsWith('--'),key,'Требуется значение / Missing value');opts[key.slice(2)]=argv[++i];
   }else check(false,key,'Неизвестный флаг / Unknown option');
 }
 return {a,opts};
}
const format=o=>JSON.stringify(o,null,2)+'\n';
function write(files,replace=false,prior=null,input=null){
 const used=new Set(),todo=[];
 const key=p=>process.platform==='win32'?p.toLowerCase():p;
 for(const [name,data] of files){
   check(name,'--out','Задайте новый файл / Provide an output path');
   const file=path.resolve(name),text=typeof data==='string'?data:format(data);
   check(![...used].some(f=>key(f)===key(file)),file,'Дважды указан один путь / Duplicate target');used.add(file);
   if(input)check(key(path.resolve(input))!==key(file),file,'Сохраните исходник отдельно / Output must differ from input');
   if(fs.existsSync(file)){
     if(fs.readFileSync(file,'utf8')===text)continue;
     check(replace&&!!prior&&typeof data==='object',file,'Существующий файл сохранён. Укажите новое имя. / Existing file preserved.');
     const old=read(file);
     check(old.schema===data.schema&&old.signature===prior,file,'Другая версия данных / Different predecessor');
     if(data.schema===kind('design'))verify(old,'design');
     else {check(data.schema===kind('world'),file,'Нужен новый путь / Choose a new path');verifyWorld(old)}
   }
   todo.push({file,text});
 }
 for(const {file,text} of todo){
   fs.mkdirSync(path.dirname(file),{recursive:true});
   if(!fs.existsSync(file))fs.writeFileSync(file,text,{flag:'wx'});
   else{
     const tmp=file+'.'+process.pid+'.tmp';
     fs.writeFileSync(tmp,text,{flag:'wx'});fs.renameSync(tmp,file);
   }
 }
 return [...used];
}
function collection(routes=false){return asset(routes?'../examples/routes':'../examples/index')}
function manifest(id){
 const m=collection().find(x=>x.id===id)||collection(true).find(x=>x.id===id);
 check(m,id,'Нет такого примера / Unknown example');
 return m;
}
function example(id){
 const m=manifest(id);
 const s=asset('../examples/'+m.story);
 if(m.patch){
   const p=m.patch.path.split('.'),k=p.pop(),o=p.reduce((x,key)=>x[key],s);
   check(Object.hasOwn(o,k),id,'Example patch target not found');
   o[k]=m.patch.value;
 }
 return s;
}
function demos(id,routes=false){
 return (id?[manifest(id)]:collection(routes)).map(r=>{
   const w=build(approve(review(example(r.id))));
   return {...w,label:r.label};
 });
}
function catalog(L,term,o){
 if(o.routes){
   const {patterns,vocabulary,traits}=L.topology;
   if(o.audit)return {library:L.lock.topology,patterns:patterns.length,families:[...new Set(patterns.map(r=>r.family))],
     conditions:Object.keys(vocabulary).length,traits:Object.keys(traits).length};
   if(o.concepts)return {traits,vocabulary};
   if(o.id){
     const row=patterns.find(r=>r.id===o.id);
     check(row,o.id,'Неизвестный приём / Unknown pattern');return row;
   }
   return patterns.filter(r=>!term||JSON.stringify(r).toLowerCase().includes(term.toLowerCase()))
     .map(({id,family,slot,title})=>({id,family,slot,title}));
 }
 if(o.inheritance)return L.inheritance;
 if(o.concepts){
   const E=require('./evidence'),needle=(term||'').toLowerCase();
   return {roles:E.roles,stances:E.stances,capabilities:E.abilities,services:Object.keys(L.programs),purposes:L.purposes,
     concepts:Object.keys(L.concepts).sort().filter(k=>[k,L.concepts[k],E.english(k)].join(' ').toLowerCase().includes(needle))
       .map(key=>({key,ru:L.concepts[key],en:E.english(key)}))};
 }
 if(o.audit){
   const sources=Object.values(L.sources).flatMap(x=>Object.values(x)),items=Object.values(L.cards);
   return {...L.lock,records:items.length,architectureConditions:Object.keys(L.architecture).length,knowledgeConditions:Object.keys(L.criteria).length,properties:Object.keys(L.inheritance).length,concepts:Object.keys(L.concepts).length,primaryPurposes:Object.keys(L.purposes).length,citations:sources.length,urls:new Set(sources.map(x=>x.url)).size,
     architectural:items.filter(x=>x.scope).length,mapped:Object.keys(L.members).length,
     families:Object.values(L.families).filter(x=>x.members.length).length,prototypes:Object.values(L.families).filter(x=>!x.members.length).length,
     alternatives:L.alternatives.length,practices:Object.keys(L.approaches).length,observations:Object.keys(L.hands).length,
     briefs:new Set(Object.values(L.briefs).map(b=>b.name)).size,occupations:Object.keys(L.jobs).length,markers:Object.keys(L.markers).length,
     partitions:Object.keys(L.bays).length,rules:L.rules.length,navigation:L.paths.length,lenses:L.lenses.length,programs:Object.keys(L.programs).length,
     horizons:Object.values(L.horizons).map(x=>[x.id,x.ru,x.en]),chapters:Object.keys(L.sources)};
 }
 if(o.id){const r=L.describe(o.id);check(r,o.id,'Ключ не найден / Not found');return r}
 if(o.lens){const r=L.lenses.find(x=>x.id===Number(o.lens));check(r,o.lens,'1..84');return r}
 if(o.chapter){
   check(Object.hasOwn(L.sources,o.chapter),o.chapter,'Нужен раздел / Unknown chapter');
   return Object.values(L.cards).filter(c=>c.chapter===o.chapter).map(c=>({id:c.id,ru:c.name_ru,en:c.name_en,role:c.use.role,family:L.members[c.id]}));
 }
 return L.find(term||'',Math.max(1,Math.min(2000,Number(o.limit)||18)));
}
function main(argv){
 const {a,opts:o}=parse(argv),[cmd,input]=a,log=r=>process.stdout.write(typeof r==='string'?r+'\n':format(r));
 if(o.version)return log(VERSION);
 if(!cmd||o.help||cmd==='help')return log(help);
 const L=library();
 if(cmd==='movement')return log(require('./traversal').exercise());
 if(cmd==='catalog')return log(catalog(L,a.slice(1).join(' '),o));
 if(cmd==='example'){
   if(!input)return log(collection(o.routes).map(({id,label})=>({id,label})));
   const s=example(input);
   return log(o.out?write([[o.out,s]]):s);
 }
 if(cmd==='demo')return log(write([[o.out,html(demos(input,o.routes))]]));
 check(input,'input',help);
 if(cmd==='interview'){
   const draft=propose(fs.readFileSync(input,'utf8').replace(/^\ufeff/,''),{language:o.en?'en':'ru',seed:o.seed==null?37:Number(o.seed),title:o.title});
   const result=brief(draft.source,draft);
   log({draft:write([[o.out,draft]],false,null,input),...result});return;
 }
 const data=read(input);
 if(cmd==='questions'){
   schema(data,'draft');return log(brief(data.source,data));
 }
 if(cmd==='review'){
   const proposal=review(data,o.against?read(o.against):null);
   const files=[[o.out,proposal]];
   if(o.view){
     const view=proposal.conflicts.length?proposal.preview:{...require('./compile').compile(proposal.source,L,proposal.placement),preview:true,decisions:proposal.decisions,resolutions:proposal.resolutions};
     if(view)files.push([o.view,html([view])]);
   }
   return log({proposal:write(files,false,null,input),questions:proposal.brief.questions,conflicts:proposal.conflicts,resolutions:proposal.resolutions,
      assessment:proposal.brief.review,suggestions:proposal.brief.suggestions,assumptions:proposal.brief.assumptions,phases:proposal.geometries,protection:proposal.protection,
      routes:proposal.brief.routes,diff:proposal.changes,unapplied:proposal.unapplied,approved:false});
 }
 if(cmd==='approve'){
   const design=approve(data);
   return log({design:write([[o.out,design]],o.replace,design.replaces,input),signature:design.signature});
 }
 if(cmd==='build'){
   const w=build(data),files=[[o.out,w]];
   if(o.view)files.push([o.view,html([w])]);
   return log({world:w.title,paths:write(files,o.replace,data.replaces,input),snapshots:w.snapshots.length});
 }
 if(cmd==='viewer'||cmd==='inspect'){
   verifyWorld(data);checkWorld(data);
   if(cmd==='viewer')return log(write([[o.out,html([data])]],false,null,input));
   const s=o.phase?data.snapshots.find(x=>x.phase.id===o.phase):data.snapshots.at(-1);
   check(s,o.phase,'Неизвестный период / Unknown phase');
   if(o.routes){
     check(data.exploration?.phase===s.phase.id,'routes','Выберите игровой срез 2.3 / Choose a playable 2.3 snapshot');
     return log(require('./route-compile').describe(data.exploration,o.site,o.id));
   }
    if(o.why){
      const why=require('./explain');
      const site=o.site||s.sites[0].id;
      const explanation=why.describe(data,s,site,o.why);
      check(explanation,o.why,'Нужна запись и место из мира с meaning / Select a record and a site in a meaning-enabled world');
      return log(explanation);
    }
    if(o.audit&&o.site){
      const z=s.entities['zone:'+o.site];check(z?.evidence,o.site,'No evaluation at this site');
      return log(z.evidence);
    }
    if(o.audit){
      const audit=data.contribution;
     check(audit,'audit','Нет отчёта об использовании / Build a world with 2.1 or newer');
     const info=o.phase?audit.periods.find(row=>row.id===o.phase):audit;
      return log(info);
   }
   if(o.id){
     check(Object.hasOwn(s.entities,o.id),o.id,'В этот период объект отсутствует / No such object');
     const x=s.entities[o.id];
     const origin=data.meaning?.facts.filter(f=>x.causes?.includes(f.id));
      return log({entity:x,origin,programme:data.decisions?.find(d=>d.site===x.site&&d.phase===s.phase.id),variants:s.samples[x.variant],navigation:s.decisions.filter(d=>d.entity===x.id)});
   }
   return log({title:data.title,phase:s.phase,zones:s.sites,connections:s.links.map(l=>l.id),objects:Object.keys(s.entities)});
 }
 if(cmd==='check'){
   if(data.schema===kind('world')){verifyWorld(data);return log(checkWorld(data))}
   if(data.schema===kind('design'))return log(checkWorld(build(data),false));
   if(data.schema===kind('review')){verify(data,'review');return log({questions:data.brief.questions,conflicts:data.conflicts,resolutions:data.resolutions,lock:data.lock})}
   const p=review(data);return log({phases:p.geometries,questions:p.brief.questions,conflicts:p.conflicts,resolutions:p.resolutions});
 }
 check(false,cmd,help);
}
if(require.main===module){
 try{main(process.argv.slice(2))}
 catch(e){console.error(e.message);process.exitCode=2}
}
module.exports={example,demos,catalog,main};
