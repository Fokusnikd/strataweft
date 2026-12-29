'use strict';
const {asset,check,index,own,plain,isText,lintKeys}=require('./core');

// An occupation can be served by different historical institutions. Names of
// places (including their translated titles) never participate in the ranking.
const groups={
 worship:['ritual','sanctuary'],burial:['burial'],repair:['craft'],supply:['water'],
 store:['storage'],council:['civic','lordship'],work:['industry','craft'],industry:['industry','energy'],
 transport:['transport','waterfront'],defence:['stronghold','defence'],housing:['housing','household'],
 knowledge:['knowledge','education'],trade:['trade'],science:['science']
};
function accepts(p,g){return p===g||!!groups[p]?.includes(g)}
const outputs={
 alignment:'street',streetWidth:'street',scale:'plot',investment:'plot',support:'frame',bay:'frame',opening:'opening',
 threshold:'threshold',screen:'threshold',service:'service',levels:'level',emblem:'facade',roof:'roof',lining:'interior',
 overhang:'roof',pitch:'roof',spire:'roof',wall:'wall',silhouette:'roof',patron:'building',light:'interior',clearAxis:'approach',
 admission:'threshold',flow:'supply',periods:'selection',office:'court',desk:'yard',remnant:'ground'
};
const recipients=patch=>Object.fromEntries(Object.keys(patch).map(k=>[k,outputs[k]||'site']));
const nonRooms=new Set(['open','linear']);
function outdoor(L,id){
 const c=L.cards[id];return !!(L.structures[id]||['settlement','network'].includes(c?.scope)||nonRooms.has(L.family(id).pattern));
}
function install(L,valid){
 const briefs=asset('briefs'),activity=asset('activities'),{readings,approaches}=asset('practices');
 L.briefs=Object.create(null);L.jobs=activity.labels;
 L.approaches=index(approaches,'approaches');L.readings=readings;L.hands=Object.create(null);
 for(const [name,{members,...brief}] of Object.entries(briefs)){
  for(const id of members){
   const t=activity.types[id],f=L.family(id);
   check(t&&t.jobs.length&&t.jobs.every(k=>own(L.jobs,k))&&!L.briefs[id]&&f.rooms[t.slot],id,'Check occupation and host');
   L.briefs[id]={name,...brief,...t,uses:[...new Set(brief.uses)],programMark:brief.mark,unit:outdoor(L,id)?'land':
    ['cluster','terrace'].includes(f.pattern)&&brief.shape!=='roof'?'ensemble':'building'};
   L.briefs[id].requirements=require('./programme').specify(f,L.briefs[id],L.cards[id]?.scope);
  }
 }
 for(const p of approaches)check(Object.entries(p.set).every(([k,v])=>valid(k,v))&&p.groups.length,p.id,'Check transferable operation');
 for(const c of Object.values(L.cards)){
   if(c.scope){check(!!L.briefs[c.id]&&!readings[c.id],c.id,'Missing place brief');continue}
   const p=L.approaches[readings[c.id]];
   check(!!p&&c.use.boundary,c.id,'No reviewed analogy');
   L.hands[c.id]={ref:c.id,role:c.use.role,chapter:c.chapter,operation:p.id,
     rooms:p.groups,prefer:p.prefer,target:p.target,set:p.set,mark:p.mark,receivers:recipients(p.set),
     observed:c.use.effect,unless:c.use.boundary,limit:c.use.limit,
     title:p.ru,english:p.en,condition:guards[c.chapter]};
 }
 check(Object.keys(readings).length===Object.keys(L.hands).length,'practices','Orphan reading');
 L.alternatives=asset('alternatives');
 for(const a of L.alternatives){
   check(L.briefs[a.type]&&L.programs[a.purpose]&&L.markers[a.mark]&&a.jobs.every(k=>own(L.jobs,k)),a.type,'Check substitution');
 }
 return {briefs,activity,readings,approaches,guards,groups,outputs,alternatives:L.alternatives,
   programmes:Object.fromEntries(Object.entries(L.briefs).map(([id,b])=>[id,b.requirements]))};
}
const guards={
 technology:'Уточнить, сохранились ли только следы, пользование, обслуживание, обучение или производство.',
 society:'Нужны ответственный участник и подтверждённая практика.',
 mythology:'Указать рассказ и того, кто опирается на него. Предание остаётся версией.',
 layers:'Нужен предшественник на этом участке и событие преобразования.',
 beliefs:'Требуется явно принятый обряд и его носитель.',
 settlements:'Проверить рельеф и назначение участка.',
 material:'Указать носителя и заказ образца.'
};
function checkEvidence(record,L,id,accounts){
 if(record.influences===undefined)return;
 check(Array.isArray(record.influences),id,'influences must be a list');
 const seen=new Set();
 for(const x of record.influences){
   check(plain(x)&&own(L.hands,x.ref)&&!seen.has(x.ref)&&isText(x.why),id,'Уточните ссылку и мотив переноса / Use a unique observation and reason');
   seen.add(x.ref);
   lintKeys(x,['ref','why','decision','mode','by','basis'],id);
   check(['adopt','consider','reject'].includes(x.decision),x.ref,'Ожидается adopt, consider или reject');
   if(x.basis!==undefined)check(own(accounts,x.basis),x.ref,'No such account');
   if(x.by!==undefined)check(isText(x.by),x.ref,'Назовите носителя решения');
   if(x.mode!==undefined)check(L.hands[x.ref].chapter==='technology'&&['trace','use','repair','make','teach'].includes(x.mode),x.ref,'Назовите отдельное умение');
 }
}
function canPractice(h,c,x,record){
 if(x.decision!=='adopt')return x.decision==='reject'?'Отклонено автором':'Ожидает решения автора';
 if(!(x.auto&&require('./evidence').compatible(h,c,x.causes))&&!c.rooms.some(g=>accepts(h.purpose,g))&&!['layers'].includes(c.chapter)&&!h.relatedGroups?.some(g=>c.rooms.includes(g)))
   return 'Другой вид деятельности · '+c.rooms.join(', ');
 if(record==='future')return 'Свидетельство ещё не появилось';
 if(record==='unknown'||record==='proposal')return 'Нет подтверждённого основания';
 if(record==='legend'&&!['mythology','beliefs'].includes(c.chapter))return 'Предание не подтверждает технологию или устройство места';
 const by=x.by||h.patron||h.institution;
 if(c.chapter==='layers'&&(!h.previous||h.change==='found'))return guards.layers;
 if(c.chapter==='society'&&!by)return guards.society;
 if(c.chapter==='material'&&!by)return guards.material;
 if(c.chapter==='beliefs'&&(!h.belief||h.belief==='none'||!by))return guards.beliefs;
 if(c.chapter==='mythology'&&(!h.myth||!by))return guards.mythology;
 if(c.chapter==='settlements'&&!h.terrain)return guards.settlements;
 if(c.chapter==='technology'){
   const skill=h.capability;
   if(!x.mode)return guards.technology;
   if(skill&&x.mode!=='trace'){
    const yes={make:skill.produce,repair:skill.service==='full',teach:skill.teach,use:skill.operate&&skill.access&&skill.right};
    if(!yes[x.mode])return 'Владелец не подтвердил это умение · '+x.mode;
   }
 }
 return '';
}
// A grounded claim can be inferred. Site choices shadow the same analogy
// in the cultural defaults. Never turn a myth into a claim about production.
function practices(ctx,lists,L,db){
 const all=[];
 for(const [where,rows,base] of lists){
   for(const [i,x] of (rows||[]).entries()){
    const a=L.hands[x.ref],story=x.basis&&db.accounts[x.basis];
    const status=story?.from&&db.order[story.from]>db.order[ctx.phase]?'future':story?.kind;
    const earlier=all.findLast(d=>d.ref===x.ref&&!d.omit);
    let omit=canPractice(ctx,a,x,status);
    const refusal=all.findLast(d=>d.ref===x.ref&&d.decision==='reject');
    if(refusal&&x.decision==='adopt'&&where!=='site')omit='Запрет автора / Explicit refusal · '+refusal.where;
    if(earlier){
      if(x.decision==='consider')continue;
      if(!omit||x.decision==='reject')earlier.omit='Уточнено на уровне '+where;
    }
    all.push({...x,...(earlier?.causes&&!omit?{causes:earlier.causes}:{}),where,operation:a.operation,mark:a.mark,target:a.target,
      rank:base+.1*(i+1)/rows.length,patch:x.mode==='trace'?{}:a.set,
      by:x.by||ctx.patron||ctx.institution||ctx.culture,reason:a.title+' · '+x.why,omit});
   }
 }
 return all;
}
function qualify(h,L){
 const list=h.practices||[];
 return [...new Set(list.filter(r=>!r.omit&&r.mode!=='trace').flatMap(r=>L.approaches[r.operation].prefer))];
}
module.exports={install,accepts,outdoor,recipients,canPractice,practices,qualify,checkEvidence,groups};
