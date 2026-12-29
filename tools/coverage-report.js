'use strict';
// Build the portable index from the exact library and the machine-readable test results.
// It is also usable from a local file without fetching the viewer, fonts or JSON.
const fs=require('node:fs');
const {library}=require('../skill/strataweft-2/scripts/library');
const {asset}=require('../skill/strataweft-2/scripts/core');
const assert=require('node:assert/strict');
function index(a){
 const L=library(),d=a.variations.demos,q=a.comparison,r=a.variations.scenarios;
 assert.equal(a.lock.library,L.lock.library,'Audit and library differ');
 const rows=xs=>Object.fromEntries(xs.map(x=>[x.id,x]));
 const examples=rows(asset('../examples/index')),m=rows(a.matrix.results),t=rows(a.transfer.results);
 const checks22=a.semanticSelection;
 assert.equal(a.lock.compiler,L.lock.compiler,'Report was built with a different compiler');
 const selection=rows(checks22.rows);
 const captions={
   orchard:['Проверка весов на рынке','Checking market weights'],
   idyll:['Школа над излучиной','School on the bend'],
   riverbank:['Писцы у реки','Riverside scribes'],
   ferry:['Переправа для книг','A crossing for books'],
   hall:['Сход у старого колодца','Hearing at the old well'],
   shelter:['Голос под камнем','A voice beneath stone'],
   beds:['Зерно после паводка','Grain after the flood'],
   press:['Школа наборщиков','The typesetters’ school'],
   remnant:['Подношения в горах','Offerings in the hills'],
   furnace:['Семейная кузница','The family forge'],
   permit:['Указ о допуске','A decree on reading rights'],
   voice:['Хранительница механизма','The keeper of the machine']
 };
 const stories=Object.entries(captions).map(([id,[ru,en]])=>({ru,en,...a.readings.cases.find(q=>q.id===id)}));
 assert.ok(stories.length===a.readings.cases.length&&stories.every(s=>s.story));
 const legacy=d.worlds.slice(0,d.continuity.demos);
 const old=new Set(legacy.flatMap(w=>w.observations.concat(w.indirect)));
 const blind=rows(q.ranking),informed=rows(q.withActivities),checks=rows(a.variations.conditions.results);
 const cards=Object.values(L.cards).map(c=>{
   const id=c.id,f=L.briefs[id],v=L.hands[id],e=!!f;
   assert.ok(e?!!m[id]&&!!blind[id]&&!!informed[id]:!!t[id],id+' has no proof');
   const demos=d.worlds.filter(z=>z.observations.includes(id)).map(z=>z.id);
   const indirect=d.worlds.filter(z=>z.indirect.includes(id)).map(z=>z.id);
   const role=demos.length?'direct':indirect.length?'indirect':'sample';
   const citations=c.sources.map(k=>L.sources[c.chapter][k]).map(({publisher,title,url})=>({publisher,title,url}));
   const tests=stories.filter(s=>s.agent.observed.applied.includes(id)).map(z=>z.id);
   const sig=selection[id];
   assert.ok(sig&&sig.object&&sig.refused,id+' missing automatic or negative case');
   const base={id,sig,tests,formerlyOutside:!old.has(id),conditions22:L.criteria[id]||[L.architecture[id]],ru:c.name_ru,en:c.name_en,chapter:c.chapter,kind:c.use.role,scope:c.scope,group:c.group,
     context:c.context_ru,observation:c.fact_ru,limit:c.use.limit,effect:c.use.effect,exception:c.use.boundary,
     role,demos,indirect,citations};
   if(!e)return {...base,trial:t[id],operation:v.title,english:v.english,condition:v.condition,receivers:v.receivers};
   const form=L.family(id);
   return {...base,architecture:true,trial:m[id],form:form.ru,english:f.en,operation:f.ru,
     jobs:f.jobs.map(k=>L.jobs[k]),jobKeys:f.jobs,programme:f.requirements,blind:blind[id],informed:informed[id],conditions:checks[id]};
 });
 assert.equal(cards.length,a.catalog.cards);
 assert.equal(cards.filter(c=>c.role==='direct').length,d.observations);
 assert.equal(cards.filter(c=>c.role==='indirect').length,d.indirectOnly);
 assert.equal(cards.filter(c=>c.role==='sample').length,d.absent);
 const rules=Object.values(L.byRule).map(z=>({...z,test:a.history.applications[z.id],worlds:d.worlds.filter(w=>w.active.includes(z.id)).map(w=>w.id)}));
 assert.ok(rules.every(x=>x.test&&x.except));
 const worlds=d.worlds.map(w=>({...w,name:examples[w.id].label}));
 const scenarios=r.rows.map(x=>({...x,id:x.purpose+'.'+x.horizon,title:L.programs[x.purpose].ru,era:L.horizons[x.horizon].ru}));
 const {ranking,withActivities,...comparison}=q;
 assert.equal(cards.filter(c=>c.formerlyOutside).length,d.continuity.outside);
 return {version:a.version,cards,rules,worlds,scenarios,comparison,stories,continuity:d.continuity,
   results:a.readings.summary,semantic:checks22.result,concepts:L.concepts,markers:L.markers,
   controls:a.readings.controls,receivers:cards.filter(c=>c.formerlyOutside&&(c.tests.length||c.demos.length)).length,
   counts:{direct:d.observations,indirect:d.indirectOnly,sample:d.absent,forms:a.catalog.families,ops:a.transfer.operations,
     active:d.activeRules,replaced:r.substituted,directPlans:r.direct,conflicts:r.unresolved,adapted:a.transfer.adapted}};
}
function start(){
 const data=JSON.parse(document.getElementById('data').textContent);
 const $=s=>document.querySelector(s);
 const esc=v=>String(v??'').replace(/[&<>"']/g,a=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[a]));
 let english=false,tab='stories',choice='',matches=[],cursor=0;
 const t=(a,b)=>english?b:a,letter=o=>english?o.en:o.ru;
 const catalog=Object.fromEntries(data.cards.map(c=>[c.id,c]));
 const dict={technology:'Техника',layers:'Слои и перестройки',settlements:'Поселения',architecture:'Архитектура',complexes:'Ансамбли',modern:'Современные сооружения',society:'Общество',mythology:'Мифология',beliefs:'Верования',material:'Вещи и отделка'};
 const label=x=>english?x:dict[x]||x;
 const title=x=>tab==='stories'||tab==='cards'?letter(x):tab==='rules'?x.id:tab==='worlds'?x.name:t(x.title||x.purpose,x.purpose)+' · '+t(x.era,x.horizon);
 const status=x=>({applied:t('Применено','Applied'),merged:t('Объединено','Merged'),direct:t('В мире','Direct'),indirect:t('Источник','Cited'),sample:t('В испытании','Test only'),substituted:t('Замена','Reduced'),exact:t('На месте','As planned'),adapted:t('Адаптировано','Adapted')}[x]||x);
 const go=(id,k='cards')=>'<button class="go" data-tab="'+k+'" data-go="'+esc(id)+'">'+esc(k==='cards'&&catalog[id]?letter(catalog[id]):k==='stories'?letter(data.stories.find(x=>x.id===id)):k==='worlds'?data.worlds.find(x=>x.id===id)?.name||id:id)+'</button>';
 const inline=(ids,k)=>ids.map(id=>go(id,k)).join(' ')||'—';
 const one=k=>catalog[k]?go(k):esc(k);
 const note=v=>v?'<p>'+esc(v)+'</p>':'',hd=v=>'<h3>'+esc(v)+'</h3>';
 const line=(k,v)=>'<div class="line"><span>'+esc(k)+'</span><b>'+v+'</b></div>';
 const chips=vs=>vs.map(v=>'<em>'+esc(v)+'</em>').join(' ');
 const kv=x=>chips(Object.entries(x||{}).map(([k,v])=>k+' · '+(Array.isArray(v)?v.join(', '):v)));
 const tag=(v,k)=>'<small class="'+k+'">'+esc(v)+'</small>';
 const options=(els,caption)=>'<option value="">'+esc(caption)+'</option>'+els.map(([k,v])=>'<option value="'+esc(k)+'">'+esc(v)+'</option>').join('');
 function stats(){
   const c=data.counts,a=data.comparison,b=a.reference;
   const stat=(num,txt,sub)=>'<div><b>'+num+'</b><span>'+esc(txt)+'</span><small>'+esc(sub)+'</small></div>';
const m=data.semantic,r=data.results,f=data.continuity;
   $('#stats').innerHTML=stat(r.current.agent.clean+' <i>/ '+data.stories.length+'</i>',t('Рассказы после правок','Stories after fixes'),
     t('С первой попытки прошли '+r.first.agent.clean+' из '+data.stories.length,r.first.agent.clean+' passed the first run'))+
    stat(m.tested+' <i>/ '+data.cards.length+'</i>',t('Проверено по отдельности','Individual tests'),
     t(m.architectural+' построек и '+m.practices+' практик',m.architectural+' places, '+m.practices+' practices'))+
    stat(m.contextualChange+' <i>/ '+m.architectural+'</i>',t('Выбор здания изменился','Building choice changed'),
     t('После добавления признаков места','After adding contextual traits'))+
    stat(c.direct+' <i>/ '+data.cards.length+'</i>',t('Прямой вклад в '+data.worlds.length+' миров','Direct in '+data.worlds.length+' demos'),
     t('Ещё '+c.indirect+' как источники, '+c.sample+' вне демонстраций',c.indirect+' further sources, '+c.sample+' outside demos'));
   const prompts={
    stories:t('12 рассказов и ожидаемые последствия записаны до проверки. ИИ разобрал каждый рассказ один раз. После исправлений повторили те же входы. Нажмите на рассказ, чтобы разобрать ошибки.',
     '12 stories and expectations were written before evaluation. One assistant interpretation per story. Corrections are tested by replaying the same inputs. Select a story to compare errors.'),
    cards:t('В 2.1 за пределами 16 примеров осталось '+f.outside+' наблюдений. Из них '+data.receivers+' повлияли на две новые демонстрации или на проверочные рассказы. Для всех '+f.outside+' есть отдельная проверка на признаках из каталога и отказе автора.',
     f.outside+' observations were absent from the 16 original demos. '+data.receivers+' appear in the two new demos or the 12 stories. All '+f.outside+' are separately tested with catalogue cues and author rejection.'),
        rules:t('Из '+data.rules.length+' базовых правил в демонстрациях есть результат у '+c.active+'. Для каждого правила проверены применение и исключение. Ещё '+c.ops+' способов переноса знаний описаны в карточках наблюдений.','Of '+data.rules.length+' core rules, '+c.active+' affect demos. Each has a positive case and an exclusion. See observations for '+c.ops+' more transfer operations.'),
    scenarios:t('14 назначений на одном рельефе × 15 профилей. Прямых решений '+c.directPlans+', замен с потерей функции '+c.replaced+', конфликтов '+c.conflicts+'. Отдельный отрицательный тест запрещает подменять требование вычислений наблюдением календаря.','14 uses on the same terrain × 15 profiles. Direct '+c.directPlans+', reduced '+c.replaced+', unresolved '+c.conflicts+'. A separate negative case refuses to replace computing with calendar observations.'),
    worlds:t('Прежние '+f.demos+' миров прошли сравнение с 2.1. Совпали геометрия, действия и маршруты во всех '+f.snapshots+' состояниях. В них напрямую работала '+f.direct+' запись. Две новые истории используют автоматический подбор по фактам.',
     'The '+f.demos+' original worlds match the geometry, actions and routes of all '+f.snapshots+' states in 2.1. They used '+f.direct+' records directly. Two new demos use automatic selection from facts.')
   };
   $('#method').textContent=prompts[tab];
 }

 function graph(c){
   const g=c.trial.graph;
   const same=data.cards.filter(x=>x.trial.topology===c.trial.topology);
   const origin=g.nodes[g.start].p[2];
   const draw=(side)=>{
     const a=g.nodes.map(x=>x.p).concat(g.edges.flatMap(x=>x[2]));
     const points=a.map(([x,y,z])=>side?[-y,-z]:[x+.36*(z-origin),y-.62*(z-origin)]);
     const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2;
     const f=Math.min(245/Math.max(1,Math.max(...xs)-Math.min(...xs)),174/Math.max(1,Math.max(...ys)-Math.min(...ys)));
     const proj=p=>{
       const i=a.indexOf(p),v=points[i];
       return [139+(v[0]-cx)*f,112+(v[1]-cy)*f].map(q=>q.toFixed(2));
     };
     const title=side?t('Вид сбоку','Side elevation'):t('Вид с высоты','Oblique plan');
     const escTitle=esc(title);
     const line=([i,j,v])=>{
       const p=[g.nodes[i].p,...v,g.nodes[j].p],high=Math.abs(p[0][2]-p.at(-1)[2])>.3;
       const trace=p.map(z=>proj(z).join(',')).join(' ');
       return '<polyline fill="none" stroke-linecap="round" stroke-linejoin="round" stroke="'+(high?'#efb65b':'#98b9aa')+'" stroke-width="2.7" points="'+trace+'"/>';
     };
     const node=(v,k)=>{
       const [x,y]=proj(v.p),home=k===g.start,clr=home?'#f6d497':v.role==='heart'?'#ff8c66':'#f2f5e9';
       return '<circle cx="'+x+'" cy="'+y+'" r="'+(home?6:4.2)+'" fill="'+clr+'" stroke="#183b36" stroke-width="1.4"><title>'+esc(v.label)+' · '+v.p[2]+' H</title></circle>';
     };
     return '<svg role="img" aria-label="'+escTitle+'" viewBox="0 0 278 213"><text x="12" y="17" fill="#e4eddf" font-size="12">'+escTitle+'</text>'+
      g.edges.map(line).join('')+g.nodes.map(node).join('')+'</svg>';
   };
   const flat=Math.max(...g.nodes.map(v=>Math.abs(v.p[2]-origin)))<.25;
   return '<div class="figure">'+draw(false)+(flat?'':draw(true))+'</div><p class="detail">'+
    esc(t('Связи прохода. Песочный узел обозначает старт, коралловый — основную функцию, охра — перепад высоты.','Walk graph. Sand marks the start, coral the main use and ochre a change in height.'))+'</p>'+
     (same.length>1?'<button data-same="'+esc(c.trial.topology)+'" class="go">'+esc(t('Все типы с такой связностью','All types with this graph'))+' · '+same.length+'</button>':'');
 }
  const failed=r=>!r.built||['decoded','missing','extra','violations','conflicts'].some(key=>r[key].length>0);
 const explanation={
  primary:['Основное назначение и число мест','Use and site count'],copy:['Переписка и стол','Copying and desk'],storage:['Хранение в глубине','Protected storage'],
  crossing:['Переправа','Crossing'],public:['Публичное слушание','Public hearing'],supply:['Раздача воды','Water supply'],measure:['Весы','Balance'],
  school:['Школа','School'],tradition:['Отделение предания от умения','Belief and skill separated'],grain:['Хранилище зерна','Grain storage'],pass:['Пропуск до входа','Obtainable pass'],
  print:['Печатный стан и обучение','Printing and teaching'],offering:['Ниша для подношений','Offering niche'],smelt:['Печь для выплавки','Smelting hearth'],
  market:['Рынок','Market'],periods:['Смена режима доступа','Change of entry policy'],permission:['Право пользования','Right to operate'],
  apprentice:['Рабочее место ученика','Apprentice station'],duplicate:['Повтор предмета','Duplicate item'],resurrection:['Воскрешение','Resurrection'],
  'unasked-site':['Лишний участок','Unexpected site'],'unasked-water':['Служба на воде','Water service'],
  'unasked-mechanism':['Старинный механизм','Surviving machine'],'unasked-grain':['Переработка зерна','Grain processing'],
  'unasked-wash':['Промывка сырья','Washing raw material'],'unasked-production':['Производственная оснастка','Manufacturing equipment'],
  'same-archive':['Сохранение корпуса архива','Original archive retained'],industrial:['Промышленность','Industry']
 };
 const finding=v=>explanation[v]?t(...explanation[v]):v;
 function outcome(r){
  if(!failed(r))return tag(t('Проверки пройдены','Checks passed'),'direct');
  return [['decoded','В разборе','Interpretation'],['missing','Не появилось','Missing'],['extra','Лишнее','Extra'],
   ['violations','Нарушен запрет','Forbidden effect'],['conflicts','Конфликт','Conflict']].filter(([k])=>r[k].length)
   .map(([key,ru,en])=>line(t(ru,en),key==='conflicts'?esc(t('Путь перекрыт','Blocked route')):chips(r[key].map(finding)))).join('');
 }
 function storyDetails(s){
   const r=data.results,a=s.agent.observed;
   const roles={place:'Место',activity:'Занятие',practice:'Обычай',skill:'Умение',access:'Право входа',
       service:'Служба',change:'Изменение',memory:'Память',belief:'Вера',rule:'Порядок'};
   const confidence={stated:'Из рассказа',denied:'Исключено',inferred:'Допущение',tradition:'Предание'};
   const read=f=>'<p>«'+esc(f.quote)+'»</p>'+chips([t(roles[f.role],f.role),t(confidence[f.stance],f.stance),f.actor,f.mode,f.access,f.purpose].filter(Boolean))+
        '<div class="detail">'+esc(f.tags.map(w=>t(data.concepts[w],w)).join(' · '))+'</div>';
   return tag(t('Проверка рассказа','Story check'),'direct')+' <code>'+esc(s.language.toUpperCase())+'</code><h2>'+esc(letter(s))+'</h2>'+
     note(s.story)+hd(t('Критерий до запуска','Frozen criterion'))+note(s.expected)+
     hd(t('Первый прогон с разбором ИИ','First run with the assistant'))+outcome(s.first.agent)+
     hd(t('После исправлений','After fixes'))+outcome(s.agent)+
     line(t('Периодов','Periods'),a.periods)+line(t('Выбранные постройки','Built forms'),a.sites.map(one).join(' · '))+
     line(t('Применено из библиотеки','Direct evidence'),inline(a.applied))+
     line(t('Объекты в 3D','3D objects'),chips(a.items.map(x=>data.markers[x]?.[english?'en':'ru']||x)))+
     line(t('Замены построек','Replaced buildings'),s.agent.changes.length)+
     '<details><summary>'+esc(t('Факты и исходные фразы','Facts and passages'))+' · '+s.agent.facts.length+'</summary>'+s.agent.facts.map(read).join('')+'</details>'+
     '<details><summary>'+esc(t('Проба без ИИ','Unassisted sketch'))+'</summary>'+note(t('Локальные подсказки без ответов автора. Сначала на всей серии прошли '+r.first.offline.clean+' из 12, после доработки '+r.current.offline.clean+' из 12.','Heuristic suggestions without author responses. Across this set '+r.first.offline.clean+' of 12 passed initially, '+r.current.offline.clean+' of 12 after changes.'))+
       hd(t('Первая попытка','First attempt'))+outcome(s.first.offline)+hd(t('Повтор','Replay'))+outcome(s.offline)+'</details>'+
     hd(t('Что именно проверено','Scope of the test'))+note(t('В зачёт идут проверяемые свойства и доступные объекты. Успех на повторе не прогнозирует точность для нового рассказа. ИИ повторно не запускался.','Checks use observable properties and reachable objects. Replay uses the saved extraction. It does not predict how a new story will fare.'))+
     line(t('Верный разбор на первой пробе','Initial extractions'),r.first.agent.extraction+' / '+r.first.agent.stories)+
     line(t('Ошибки после правок','Errors after fixes'),esc(t('Пропуски ','Misses ')+s.agent.missing.length+' · '+t('Лишнее ','Extra ')+s.agent.extra.length+' · '+t('Запреты ','Forbidden ')+s.agent.violations.length+' · '+t('Конфликты ','Conflicts ')+s.agent.conflicts.length));
 }
 function selectionDetails(c){
  const s=c.sig;
  let info=hd(t('Подбор по признакам','Selection by traits'))+
    note(t('Для этой пробы из каталога взяли признаки места. Программа сама выбрала подходящую запись.','Input constructed from catalogue traits. The expected record ID is withheld.'))+
    line(t('Наборы признаков','Trait sets'),c.conditions22.map(a=>chips(a.map(term=>t(data.concepts[term],term)))).join('<br>'))+
    line(t('В проверочных рассказах','In test stories'),inline(c.tests,'stories'))+
    line(t('В 2.1','2.1 demos'),esc(c.formerlyOutside?t('За пределами 16 примеров','Outside 16 demos'):t('Входило в примеры','Used or cited')))+
    line(t('Итог отдельной проверки','Individual result'),esc(status(s.effect))+' · '+esc(data.markers[s.mark]?.[english?'en':'ru']||s.mark))+
    line(t('Объект','Entity'),'<code>'+esc(s.object)+'</code>');
  if(c.architecture)info+=line(t('Победитель без признаков','Without traits'),one(s.before))+
     line(t('С признаками','With traits'),one(s.id))+
     line(t('Баллы того же здания','Score for this building'),s.neutral+' → '+s.score)+
     line(t('При запрете автора','After refusal'),s.instead?one(s.instead):esc(t('Совместимого варианта нет','No eligible alternative')));
  else info+=line(t('При свободном выборе здания','Freely chosen host'),one(s.freeHost))+
     line(t('При снятии условия','Without the cause'),esc(t('Объект исчез или изменился','Different scene')))+
     line(t('При запрете автора','After refusal'),esc(t('Исключено','Excluded')));
  return info;
 }
 function describe(c){
   const x=c.trial;
   let content=tag(status(c.role),c.role)+' <code>'+esc(c.id)+'</code><h2>'+esc(letter(c))+'</h2>'+
    note(c.context)+line(t('Миры с прямым вкладом','Used in demos'),inline(c.demos,'worlds'))+
    (c.indirect.length?line(t('В основе решения','Informed by'),inline(c.indirect,'worlds')):'');
   content+=selectionDetails(c);
   if(c.architecture){
    const h=c.programme;
    content+=hd(t('Построено с закреплённым типом','Built with a fixed type'))+graph(c)+
     line(t('Семейство','Family'),esc(c.form||x.family)+' <code>'+esc(x.family)+'</code>')+
     line(t('Назначения','Activities'),chips(english?c.jobKeys:c.jobs))+
     line(t('Программа','Programme'),esc(t(c.operation,c.english)))+
     line(t('Габарит в H','Extent in H'),esc(x.extent.join(' × ')))+
     line(t('Комнаты · двери · связи','Rooms · doors · links'),esc([x.rooms,x.doors,x.edges].join(' · ')))+
     line(t('Отметки в H','Level heights in H'),esc(x.levels.join(' / ')||'—'))+
     line(t('Связность','Graph'),'<code>'+esc(x.topology.slice(0,12))+'</code>')+
     line(t('Признак','Marker'),esc(x.mark+' · '+status(x.placement)))+
     line(t('Место и масштаб','Anchor & scale'),esc(x.requested+' → '+x.slot+' × '+x.factor))+
     line(t('Край участка · вход','Street · entry'),esc(h.street+' · '+h.entrance))+
     line(t('Роли','Roles'),chips(h.functions.map(v=>letter(v))))+
     (x.rooms?note(h.adjacency.why):note(t('Открытый участок. Эти роли могут выполнять точки обслуживания, площадки и связи.','Open site. Stations, landings and connections can carry the roles.')))+
     (c.conditions?line(t('Проверено проходом','Walked'),chips(Object.keys(c.conditions).filter(k=>k!=='id').map(k=>k+' · '+c.conditions[k].physical))):'');
    for(const [d,name] of [[c.blind,t('Подбор без указания типа','No type supplied')],[c.informed,t('Подбор с занятиями из каталога','Catalogue activity probe')]]){
     content+=hd(name)+line(t('Выбран вариант','Selected'),one(d.winner))+
      line(t('Совпадение · на первом месте','Same type · joint leaders'),esc((d.same?t('Да','Yes'):t('Нет','No'))+' · '+d.ties))+
      line(t('Допущено · отклонено','Eligible · excluded'),d.contenders+' · '+d.excluded)+
      chips(d.selectionScore.map(k=>k.reason+' '+(k.weight>0?'+':'')+k.weight))+
      (d.runnersUp.length?line(t('Альтернативы','Next candidates'),d.runnersUp.map(k=>one(k.id)+' '+k.score).join(' · ')):'')+
      (d.exclusion?line(t('Пример отказа','Exclusion'),one(d.exclusion.id))+note(d.exclusion.blocked.join(' ')):'');
    }
   }else{
    content+=hd(t('Как работает перенос','Transfer operation'))+note(t(c.operation,c.english))+
     line(t('Проверено на примере','Test host'),one(x.host))+
     line(t('Применённые свойства','Effective properties'),kv(x.applied)||'—')+line(t('Получатели','Recipients'),kv(c.receivers)||'—')+
     line(t('Признак и место','Marker and anchor'),esc(x.mark+' · '+x.slot))+
     line(t('Размещение','Placement'),esc(status(x.mode)))+hd(t('Когда пропустить','Exclusion'))+note(x.excluded);
   }
   content+=hd(t('Историческое наблюдение','Historical observation'))+note(c.observation)+hd(t('Подсказка для автора','Design inference'))+note(c.effect)+
     hd(t('Граница применимости','Limits'))+note(c.limit)+note(c.exception)+
     hd(t('Источники','Sources'))+c.citations.map(z=>/^https?:\/\//.test(z.url)?'<p><a target="_blank" rel="noopener noreferrer" href="'+esc(z.url)+'">'+esc([z.publisher,z.title].filter(Boolean).join(' · '))+'</a></p>':note(z.title)).join('');
   return content;
 }

 function details(x){
  if(tab==='stories')return storyDetails(x);
  if(tab==='cards')return describe(x);
  if(tab==='rules')return '<code>'+esc(x.id)+'</code><h2>'+esc(x.reason)+'</h2>'+line(t('Получатель','Target'),esc(x.target))+
    hd(t('Условие','Condition'))+kv(x.when)+(x.unless?hd(t('Если отсутствует','Unless'))+kv(x.unless):'')+hd(t('Эффект','Effect'))+kv(x.set)+
    hd(t('Исключение','Exclusion'))+note(x.except)+line(t('Проверка','Fixture'),esc(x.test))+
    line(t('Миры','Worlds'),inline(x.worlds,'worlds'))+line(t('Основания','References'),x.source.map(one).join(' '));
  if(tab==='scenarios')return tag(x.loss?status(x.status):t('Прямое решение','Direct match'),x.loss?'indirect':'direct')+
    '<h2>'+esc(title(x))+'</h2>'+line(t('Предложение','Winner'),one(x.type))+
    line(t('Кандидатов · на первом месте','Eligible · joint leaders'),x.eligible+' · '+x.tied)+line(t('Баллы','Score'),x.score)+
    line(t('Размещение признака','Marker placement'),esc(status(x.marker)))+(x.loss?hd(t('Что теряется','Lost function'))+note(x.loss):'');
  return '<code>'+esc(x.id)+'</code><h2>'+esc(x.name)+'</h2>'+
    (x.knowledge?tag(t('Автоматический подбор','Fact-driven'),'direct')+
      line(t('По фактам и контексту','From facts and context'),inline(x.knowledge.automatic))+
      line(t('Уникальных получателей','Unique recipients'),x.knowledge.uniqueRecipients)+
      line(t('Объединено по периодам','Merged across periods'),x.knowledge.merged):'')+
    line(t('Прямой вклад','Direct'),inline(x.observations))+
    line(t('Источники решений','Indirect'),inline(x.indirect))+
    line(t('Правила','Rules'),inline(x.active,'rules'))+
    hd(t('Эффекты по всем датам','Effects across periods'))+kv(x.effects)+
    (x.unplaced.length?'<details><summary>'+esc(t('Свойства без воплощения','Unused properties'))+' · '+x.unplaced.length+'</summary>'+
      x.unplaced.map(u=>line(u.phase+' · '+u.site,esc(u.key))+note(u.reason)).join('')+'</details>':'')+
    (x.replacements.length?hd(t('Замены','Changes'))+x.replacements.map(([grade,site,phase,u,v])=>line(phase+' · '+site,one(u)+' → '+one(v))).join(''):'')+
    hd(t('Состояния и проходы','States and paths'))+x.snapshots.map(k=>line(k.phase,t('Направлений ','Directions ')+k.directions+t(' · проверок ',' · probes ')+k.physicalChecks)+
    x.places.filter(a=>a.phase===k.phase).map(a=>'<p>'+esc(a.site)+' · '+one(a.type)+'</p>'+
     a.marks.map(m=>'<div class="detail">'+esc(m.owner||status(m.status))+' · '+esc(status(m.status))+'</div>').join('')+
     a.omitted.map(([id,s])=>'<p>'+one(id)+' · '+esc(s)+'</p>').join('')).join('')).join('');
 }
 function focus(id){
  const x=matches.find(q=>q.id===id)||matches[0];
  choice=x?.id||'';
  for(const b of document.querySelectorAll('#list button'))b.setAttribute('aria-pressed',String(b.dataset.id===choice));
  $('#side').innerHTML=x?details(x):note(t('Измени фильтр или поисковый запрос.','Change your search or filters.'));
  $('#side').scrollTop=0;
 }
 function page(){
  $('#list').innerHTML=matches.slice(cursor,cursor+50).map(x=>{
    let desc=tab==='stories'?x.language.toUpperCase()+' · '+x.agent.observed.sites.map(k=>catalog[k]?letter(catalog[k]):k).join(' / '):tab==='cards'?label(x.chapter)+' · '+x.id:tab==='rules'?x.reason:tab==='scenarios'?letter(catalog[x.type]||{ru:x.type,en:x.type}):x.id;
    let flag=tab==='stories'?failed(x.first.agent)?'indirect':'direct':tab==='cards'?x.role:tab==='rules'?x.worlds.length?'direct':'sample':tab==='scenarios'?x.status:'';
    let txt=tab==='stories'?failed(x.first.agent)?t('Исправлено','Fixed'):t('С первой попытки','First run'):tab==='worlds'?x.observations.length+' / '+x.snapshots.length:tab==='scenarios'&&x.status==='direct'?t('Прямое','Full'):status(flag);
    return '<button class="row" data-id="'+esc(x.id)+'"><span><b>'+esc(title(x))+'</b><small>'+esc(desc)+'</small></span>'+tag(txt,flag)+'</button>';
  }).join('');
  $('#count').textContent=(matches.length?cursor+1:0)+'–'+Math.min(matches.length,cursor+50)+' / '+matches.length;
  $('#prev').disabled=cursor<50;$('#next').disabled=cursor+50>=matches.length;
  $('#list').scrollTop=0;focus(choice);
 }
 function filter(){
  const state=$('#state').value,chapter=$('#chapter').value,needle=$('#search').value.trim().toLowerCase();
  matches=data[tab].filter(x=>(!chapter||x.chapter===chapter)&&(!state||x.role===state||x.status===state||
    state==='changed'&&x.sig?.changed&&x.architecture||state==='checked'&&x.tests?.length||
    state==='former'&&x.formerlyOutside||state==='outsideDemo'&&x.formerlyOutside&&(x.tests?.length||x.demos?.length)||
    state==='first'&&tab==='stories'&&!failed(x.first.agent)||state==='fixed'&&tab==='stories'&&failed(x.first.agent)||
    state==='tie'&&x.blind?.ties>1||state==='other'&&x.blind&&!x.blind.same||
    state==='match'&&x.blind?.same||state==='used'&&x.worlds?.length||state==='missing'&&!x.worlds?.length)&&
    (!needle||[x.id,x.en,x.ru,x.context,x.name,x.reason,x.title,x.era,x.trial?.family,x.trial?.topology,x.operation,x.english,x.jobs,x.jobKeys,x.type,x.demos,x.story,x.expected,x.tests,
     x.conditions22,x.conditions22?.flat().map(k=>data.concepts[k]),x.agent?.observed.applied,x.agent?.observed.sites].join(' ').toLowerCase().includes(needle)));
  cursor=0;
  const i=matches.findIndex(q=>q.id===choice);
  if(i>=50)cursor=Math.floor(i/50)*50;
  page();
 }
 function show(k,id='',reset=true){
  choice=id;tab=k;stats();document.documentElement.lang=t('ru','en');
  const titles={stories:t('Рассказы','Stories'),cards:t('Наблюдения','Observations'),rules:t('Базовые правила','Core rules'),scenarios:t('Подбор','Selection'),worlds:t('Демонстрации','Worlds')};
  $('#nav').innerHTML=Object.entries(titles).map(([a,b])=>'<button aria-pressed="'+(a===tab)+'" data-switch="'+a+'">'+esc(b)+'<span>'+data[a].length+'</span></button>').join('');
  const prev=$('#state').value,prevChapter=$('#chapter').value;
  $('#chapter').innerHTML=options(Object.keys(dict).map(v=>[v,label(v)]),t('Все разделы','All chapters'));$('#chapter').hidden=k!=='cards';
  const items=k==='stories'?[['fixed',t('Исправлено после пробы','Fixed since first run')],['first',t('Сразу без ошибок','Passed first time')]]:k==='cards'?['direct','indirect','sample'].map(z=>[z,status(z)]).concat([['former',t('Все 710 вне примеров 2.1','All 710 outside 2.1 demos')],
      ['outsideDemo',t('Из 710 в новых мирах','New examples from the 710')],['checked',t('В 12 рассказах','In the 12 stories')],
      ['changed',t('Признаки сменили выбор','Traits changed winner')],['tie',t('Равные оценки','Tied first')],['match',t('Тип совпал','Type matched')],['other',t('Выбран другой тип','Another winner')]]):
    k==='scenarios'?[['direct',t('Без замены','No reduction')],['substituted',status('substituted')]]:k==='rules'?[['used',t('Есть в мирах','Used in demos')],['missing',t('Только в тестах','Fixtures only')]]:[];
  $('#state').innerHTML=options(items,t('Все результаты','All results'));$('#state').hidden=!items.length;
  if(reset)$('#search').value='';else{$('#state').value=prev;$('#chapter').value=prevChapter}
  $('#search').placeholder=k==='stories'?t('Фраза или название','Story or phrase'):t('Имя, код или признак','Name, record or trait');
  $('#search').setAttribute('aria-label',$('#search').placeholder);
  $('#language').textContent=t('EN','RU');
  $('h1').textContent=t('Как работает библиотека','How the library works');
  $('#foot').textContent=t('Проверки выполнены программно. Узнаваемость построек игроками пока не измерялась. Границы и наблюдения приведены на языке исследования.','Automated checks only. Recognition by players has not been measured. Notes and source observations retain their original language.');
  filter();
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.id==='language'){english=!english;show(tab,choice,false)}
  if(b.dataset.same){show('cards',choice);$('#search').value=b.dataset.same.slice(0,12);filter()}
  if(b.dataset.switch)show(b.dataset.switch);
  if(b.dataset.go)show(b.dataset.tab,b.dataset.go);
  if(b.dataset.id)focus(b.dataset.id);
  if(b.id==='next'||b.id==='prev'){cursor+=b.id==='next'?50:-50;choice='';page()}
  if(matchMedia('(max-width:760px)').matches&&(b.dataset.id||b.dataset.go))$('#side').scrollIntoView();
 });
 for(const ctl of ['#state','#chapter','#search'])$(ctl).addEventListener('input',filter);
 $('#version').textContent=data.version;
 show('stories');
}

function render(data){
 const json=JSON.stringify(data).replace(/</g,'\\u003c');
 return `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><title>Strataweft ${data.version} · Библиотека и проверки / Library audit</title>
<style>
:root{font:15px/1.42 'Segoe UI',Arial,sans-serif;color:#232e2d;background:#eeeae0;--ink:#183b36;--paper:#fffcf6;--line:#d8d4c7;--muted:#5b685e;--gold:#ae5a24}
*{box-sizing:border-box}body{margin:auto;max-width:1480px;padding:24px 4vw 12px}button,select,input{font:inherit;color:inherit;border:1px solid var(--line);padding:8px 11px;background:var(--paper);border-radius:6px;cursor:pointer}
button:hover,a:hover{color:var(--gold)}button:disabled{opacity:.4;cursor:default}button:focus-visible,input:focus-visible,select:focus-visible,a:focus-visible{outline:3px solid #d79244;outline-offset:1px}
h1,h2{font:normal clamp(27px,3vw,44px)/1.18 Georgia,serif;letter-spacing:-.02em;color:var(--ink);margin:4px 0 16px}
h2{font-size:28px;margin:14px 0}h3{font-size:16px;color:var(--ink);margin:20px 0 10px}p{margin:8px 0;line-height:1.5}
aside{display:flex;align-items:center;justify-content:space-between;text-transform:uppercase;color:var(--muted);font-weight:600;letter-spacing:.14em;font-size:12px}
aside b{font-weight:600}#version{color:var(--gold)}#language{padding:5px 15px}#stats{background:var(--ink);color:white;display:grid;grid-template-columns:1.25fr 1fr 1fr 1.26fr;border-radius:12px;margin:2px 0 15px}
#stats div{padding:17px 20px;display:flex;flex-direction:column;border-right:1px solid #ffffff27}
#stats div b{font:normal 31px/1.17 Georgia,serif;color:#ffdb99;font-variant-numeric:tabular-nums}#stats i{font:normal 20px Georgia,serif;color:#c8d6ce}
#stats span{margin:4px 0;font-weight:600}#stats small{color:#c7d6cc}small{font-size:12.5px}#nav{display:flex;gap:7px;flex-wrap:wrap}
.figure{display:flex;background:#203d3b;border-radius:7px;justify-content:center;padding:4px;margin:10px 0}
.figure svg{width:50%;display:block}.figure svg:only-child{width:65%;max-height:234px}
#nav button{white-space:nowrap;display:inline-flex;flex:none;align-items:center;min-width:146px;justify-content:center;padding-inline:16px;background:none;border-color:transparent;font-weight:600}#nav button[aria-pressed=true]{color:white;background:var(--ink)}
#nav button:nth-child(2){min-width:174px}#nav span{font-size:.88em;margin-left:9px;opacity:.82;font-weight:400}#method,#foot{font-size:13px;color:var(--muted);margin:10px 0 13px}
section{display:grid;grid-template-columns:44fr 56fr;gap:13px;align-items:stretch}
article,#side{background:var(--paper);border-radius:10px;border:1px solid var(--line);min-width:0;height:clamp(490px,calc(100vh - 394px),900px)}
article{display:flex;flex-direction:column;overflow:hidden}#side{overflow:auto;padding:22px 25px;overflow-wrap:anywhere}
#list{overflow:auto;flex:1}#list button{display:flex;text-align:left;border:0;border-top:1px solid #e8e3d7;justify-content:space-between;gap:12px;padding:12px 16px;align-items:center;width:100%;border-radius:0}
#list button[aria-pressed=true]{background:#e7eee5;box-shadow:inset 4px 0 #327665;color:var(--ink)}#list b{display:block;font-weight:600;overflow-wrap:anywhere}
#list span{min-width:0;overflow-wrap:anywhere}#list span small{color:var(--muted);display:block;padding-top:2px}small[class],em,code{display:inline-block;border-radius:5px;background:#efeae0;color:#5e5f56;padding:4px 7px;font-style:normal;font-size:12.5px}
small[class]{white-space:nowrap}small.direct{color:#195648;background:#d3e7d8}small.indirect,small.substituted{color:#824511;background:#f9e6c3}
.controls{display:flex;gap:7px;padding:11px;flex-wrap:wrap}.controls select{font-size:13px;min-width:0;flex:auto;max-width:100%}
input{cursor:text;width:100%;font-size:14px;padding:8px 11px}footer{display:flex;align-items:center;justify-content:space-between;padding:7px 12px;font-size:13px;border-top:1px solid var(--line)}
footer button{padding:3px 13px}code,em{margin:2px 1px}.go,a{color:#176051;text-decoration:underline;text-underline-offset:3px}
details{padding:10px 0 8px}summary{font-weight:600;color:var(--ink);cursor:pointer}#side details summary:hover{color:var(--gold)}.go{display:inline-block;vertical-align:top;border:0;background:none;padding:0 6px 4px 0;text-align:left;font-size:14px;width:max-content;max-width:100%;overflow-wrap:break-word;white-space:normal}#side .line b{min-width:0}#side code,#side em{max-width:100%;overflow-wrap:anywhere}
.line{display:grid;grid-template-columns:minmax(135px,1fr) minmax(0,2fr);gap:12px;border-top:1px solid #e8e3d7;padding:7px 0;font-size:14px}
.line span,.detail{color:var(--muted)}.line b{font-weight:500}.detail{font-size:.9em}#foot{margin-bottom:0}
@media(max-width:900px){#stats{grid-template-columns:1fr 1fr}#stats div{padding:12px 14px}.line{display:block}.line span{display:block;margin-bottom:4px}}
@media(max-width:760px){section{display:block}article{height:450px}#side{height:auto;margin-top:12px;padding:19px 16px}#nav button,#nav button:nth-child(2){font-size:13px;padding:6px;min-width:0;flex:1 1 47%;white-space:normal}#stats div b{font-size:26px}body{padding:15px}#stats span{font-size:14px}}
</style></head><body>
<aside><b>Strataweft &nbsp; / &nbsp; <span id="version"></span></b><button id="language">EN</button></aside>
<h1>Как работает библиотека</h1><div id="stats"></div><nav id="nav"></nav><p id="method"></p>
<section><article><div class="controls"><input id="search" type="search"><select aria-label="Раздел / Chapter" id="chapter"></select><select id="state" aria-label="Результат / Status"></select></div>
<div id="list"></div><footer><button id="prev" aria-label="Назад / Previous">←</button><span id="count"></span><button id="next" aria-label="Вперёд / Next">→</button></footer></article>
<main id="side" tabindex="0" aria-live="polite"></main></section><p id="foot"></p>
<script id="data" type="application/json">${json}</script><script>(${start.toString()})();</script></body></html>`;
}
if(require.main===module){
 const [from,to]=process.argv.slice(2);
 const data=index(JSON.parse(fs.readFileSync(from,'utf8')));
 fs.writeFileSync(to,render(data),{flag:'wx'});
 console.log('Portable audit · '+[data.cards.length,data.rules.length,data.scenarios.length,data.worlds.length].join(' / '));
}
module.exports={index,render};
