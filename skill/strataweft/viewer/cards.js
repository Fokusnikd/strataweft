// Shares the inspector's escaping and selection functions. Technical data is opt-in.
let review=false,player=false,comparison,detail='',filters={},lastPrompt='',flight=null;
Object.assign(dict,{review:['Проверка мира','World review'],knowledge:['Игрок','Player'],compare:['Сравнить','Compare']});
Object.assign(names,{find:['Находка','Discovery'],region:['Регион','Region'],interior:['Интерьер','Interior'],world:['Мир','World'],rule:['Правило','Rule'],outside:['Боковой вход','Side entrance'],track:['Нижний путь','Lower path'],part:['Деталь','Part'],story:['История','History']});
const category={rest_points:'Места отдыха',quests:'Задания',chests:'Сундуки',secret_walls:'Тайные стены',secret_passages:'Скрытые ходы',devices:'Устройства',lore:'Свидетельства',action:'Механизмы',rest:'Отдых',collectibles:'Коллекции',crates:'Ящики',charms:'Обереги',keys:'Ключи',switches:'Переключатели',doors:'Двери',abilities:'Способности',hazards:'Опасности',encounters:'Встречи',quest_points:'Этапы заданий',characters:'Люди'};
const each=(list,fn)=>list.map(fn).join('');
const allMarkers=()=>({...g.markers,...g.finds});
const marking=id=>g.finds?.[id]?.kind||w.objects[id.slice(6)]?.kind||kind(id);
const timeOf=id=>r[id]?.origin?.era||w.sites[w.zones[atZone(id)]?.site]?.era;
const stages=id=>Object.values(w.quests||{}).filter(q=>q.stages.some(v=>'point:'+v.object===id));
const propertyNames={material:'Материал',structure:'Конструкция',roof:'Кровля',route:'Путь',condition:'Состояние',craft:'Производство',surface:'Покрытие',symbol:'Эмблема',finish:'Отделка',access:'Назначение'};
const words={viaduct:'Виадук',cooperative:'Работа общин',industry:'Мастерские',treasury:'Казна',compute:'Вычислительный центр',channel:'Канал',door:'Дверца',hand:'Ручное',masonry:'Кладка',pitched:'Скатная',intact:'Сохранено',loop:'Кольцо',shared:'Общее',procession:'Шествие',service:'Служебное',axis:'Ось',bend:'Изгиб',direct:'Напрямую',knot:'Узел',plain:'Гладкая',modular:'Сборное'};
Object.assign(propertyNames,{lighting:'Освещение',grid:'Сеть улиц',ground:'Рельеф',streetWidth:'Ширина улицы',court:'Двор',openings:'Проёмы',bayWidth:'Шаг пролёта',display:'Памятный знак',ritual:'Обряд',storage:'Хранение',seating:'Сиденья',clearance:'Свободное место',density:'Плотность',climate:'Климат',obstacle:'Препятствие',access:'Доступ'});
Object.assign(words,{guarded:'По пропуску',fork:'Развилка',colonnade:'Колоннада',shell:'Оболочка',ribbed:'Ребристая',vaulted:'Сводчатая',flat:'Плоская',turned:'Токарная работа',cast:'Литьё',inlay:'Инкрустация',lantern:'Фонарь',oil:'Масло',electric:'Электрическое',daylight:'Дневной свет',standard:'Обычная',reading:'Чтение',seal:'Печать',sparse:'Свободная',abundant:'Плотная',rise:'Другой ярус',ring:'Кольцо',bench:'Скамья',carved:'Резное',sun:'Солнце',wave:'Волна',none:'Нет',radial:'Радиальная',orthogonal:'Регулярная',woven:'Извилистая',level:'Ровная',contour:'По горизонталям',slabs:'Плиты',temperate:'Умеренный'});
const word=k=>t(mnames[k]||words[k]||category[k]||k,k);
const statNames={contract:'Заданные проверки',authored:'Исходные данные',provenance:'Происхождение',missing:'Пропуск',unverified:'Нет независимого измерения',pass:'Проверено',defect:'Расхождение',review:'Проверить связь',derived:'Вычислено',text:'Для чтения',proposal:'Предложение',empty:'Пусто',applied:'Применено',catalog:'Справка','not-needed':'Не требуется',unsupported:'Не поддерживается',intentional:'Пропущено автором'};
const checkNames={provenance:'Происхождение и образец',appearance:'Материал и состояние',repair:'Замена дверцы',buriedTread:'Засыпанные участки ступеней',landing:'Высоты входов',unplannedOpening:'Лишний проход',missing:'Отсутствует проверка',terrace:'Высота яруса, H',sampleStreet:'Перепад улицы, H',widthH:'Ширина, H',portal:'Проём, H',support:'Опора и положение',measureLandmark:'Силуэт заказчика',courtSight:'Ориентиры со двора',carrierAndGate:'Носитель и доступ',reachObject:'Позиция осмотра',twoRoutes:'Просвет под мостом, H',physicalGate:'Створки запора',goal:'Условие победы',silhouette:'Объём в сцене',treadCount:'Ступени',generation:'Сборка'};
const statusText=k=>t(statNames[k]||k,k);
const pointsFor=()=>keys(allMarkers()).filter(matches);
function matches(id){
 const m=allMarkers()[id];
 return (!filters.category||filters.category===marking(id))&&(!floor||g.spaces[m.owner]?.level===floor)&&
  (!filters.era||timeOf(m.carrier||id)===filters.era)&&(!filters.quest||stages(id).some(q=>q.name===filters.quest))&&
  (!filters.condition||(filters.condition==='issue'?comparison.errors.some(e=>e.id===id):
   filters.condition==='found'?game.has?.(id):filters.condition==='now'?(game.available?.(id)??true):!game.available?.(id)));
}
function filterMenu(){
 const any=t('Все','All'),p=pointsFor();
 return '<details class="filters" '+(filters.expanded?'open':'')+'><summary>'+esc(t('Точки и фильтры','Points and filters')+' · '+p.length)+'</summary>'+
 sw('labels',t('Метки на карте','Map markers'),points)+
 menu('category',[['',any+t(' категории',' categories')],...Array.from(new Set(keys(allMarkers()).map(marking))).map(k=>[k,word(k)])],filters.category)+
 menu('era',[['',t('Все эпохи','All eras')],...keys(w.eras).map(k=>[k,w.eras[k].name])],filters.era)+
 menu('storey',[['',t('Все ярусы','All floors')],...of('level').map(k=>[k,title(k)])],floor)+
 menu('condition',[['',t('Все состояния','All states')],['now',t('Доступны','Available')],['locked',t('Закрыты','Locked')],['found',t('Открыты','Found')],['issue',t('С ошибками','Problems')]],filters.condition)+
 menu('quest',[['',t('Все задания','All quests')],...Object.values(w.quests||{}).map(q=>[q.name,q.name])],filters.quest)+
 each(p,q=>link(q,title(allMarkers()[q].owner)))+'</details>';
}
function verifyPanel(id){
 const obs=comparison.rows.filter(row=>row.id===id),ob=doc.design?.obligations?.filter(row=>row.target===id)||[];
 const str=x=>Array.isArray(x)?x.map(str).join(' · '):typeof x==='string'&&r[x]?title(x):typeof x==='string'?word(x):typeof x==='object'?JSON.stringify(x):x;
 return heading(t('Сверка','Comparison'))+
  each(ob,o=>link('rule:'+o.rule,t('Требуется · ','Expected · ')+str(o.expected)))+
  (obs.length?each(obs,o=>'<div class="measure '+o.status+'">'+el('strong',t(checkNames[o.check]||o.check,o.check))+
   field(t('Ожидалось','Expected'),str(o.want))+field(t('Получено','Measured'),str(o.observed))+
   el('small',statusText(o.status)+' · '+str(o.source))+'</div>'):para(statusText('unverified')))+
  '<details><summary>'+esc(t('Поля и потребители','Fields and consumers'))+'</summary>'+
  each(comparison.facts.filter(v=>v.id===id&&v.id!=='world:root'),q=>field(q.path.replace('records.'+id+'.',''),statusText(q.status)+' · '+q.consumer))+
  action('report',t('Выгрузить всю сверку','Export all checks'),'download')+'</details>';
}
const studyCases=['institute','permit','systems'];
function periodProfile(key){
 const meta=doc.knowledge,bindings=meta?.bindings?.['eras.'+key]||[];
 return bindings.map(k=>label(meta.profiles[k]?.label)).filter(Boolean).join(' + ');
}
function periodName(key){
 const local=w.eras[key]?.name,profile=periodProfile(key);
 return profile&&profile!==local?local+' · '+profile:local;
}
function variants(){
 if(!studyCases.includes(current))return '';
 const names=[t('Публичный','Public'),t('Пропуск','Permit'),t('Техника','Systems')];
 const desc=[t('Любой посетитель может войти в коллекционный кабинет.','Visitors may enter the specimen room.'),
  t('Изменён только доступ. Получите пропуск у входа в институт.','Only access changes. Collect the pass at the institute entrance.'),
  t('Допуск сохранён. Изменены эпоха, оборудование и организация пути.','The pass remains. The period, equipment and route have changed.')];
 return '<section class="variants"><div>'+each(studyCases,(key)=>'<button data-act="case-'+key+'" aria-pressed="'+(key===current)+'">'+
  esc(names[studyCases.indexOf(key)])+'</button>')+'</div>'+el('strong',t('Профиль эпохи · ','Period profile · ')+periodProfile(timeOf('zone:school')))+para(desc[studyCases.indexOf(current)])+
  link('structure:school.institute',t('Происхождение материалов и помещений','Material and room origins'))+
  link('room:school.spur',t('Проверить доступ','Check entry'))+link('instance:author.old',t('Две эпохи в одном предмете','Two eras in one object'))+'</section>';
}
function accessNote(id,z,a){
 if(!doc.knowledge||!z||!a)return '';
 const isSpur=a.slot==='spur',isBuilding=kind(id)==='structure';
 if(!isSpur&&!isBuilding&&kind(id)!=='zone')return '';
 const key='action:'+z+'.permit',permit=r[key];
 if(permit){
  const side=r['room:'+z+'.spur'];
  if(isBuilding&&side?.place!==a.place)return '';
  return field(t('Доступ','Access'),isSpur?t('По пропуску','Permit required'):t('Боковое крыло по пропуску','Side wing by permit'))+
    para(permit.rule.cue)+link(key,t('Получить у входа','Collect at the entrance'));
 }
 const use=doc.design?.zones[z]?.access;
 if(use==='guarded')return field(t('Доступ','Access'),t('Охраняется. Отдельная дверь не задана.','Guarded. No separate gate specified.'));
 return field(t('Доступ','Access'),{shared:t('Свободный вход','Open to visitors'),service:t('Служебный проход','Service passage'),
  procession:t('Общий путь для шествия','Common procession route')}[use]||word(use));
}
function knowledgePanel(id,z){
 const meta=doc.knowledge;
 if(!meta)return '';
 const root=id==='world:root',showZone=id.startsWith('zone:'),origin=meta.trace[id]||{};
 const direct=meta.profiles[r[id]?.template]?r[id].template:null;
 const keysUsed=showZone?meta.zones[z]||[]:root?keys(meta.profiles):[...new Set([...Object.values(origin),direct].filter(Boolean))];
 const titleOf=key=>{
  const p=meta.profiles[key]||{};
  return label(p.label||(Array.isArray(p.name)?p.name.join(' / '):p.name)||p.trace||p.cue||key);
 };
 const explanation=each(keysUsed,key=>{
  const p=meta.profiles[key],practice=p?.practice;
  if(!p)return '';
  const used=Object.keys(origin).filter(k=>origin[k]===key);
  const labelKey=k=>t(propertyNames[k]||k,k);
  const stats=meta.coverage[key]||{},props=used.length?used:Object.keys(stats.applied||{});
  const examples=[...new Set([...(meta.objects?.[key]||[]),...Object.values(meta.used[key]||{}).map(items=>items[0])])];
  const sourceOf=via=>{const src=via.split('/preset.')[1];return src?titleOf(src):via==='constraint'?t('Жёсткое условие','Constraint'):t('Местное решение','Local choice')};
  const overrides=Object.entries(stats.displaced||{}).flatMap(([prop,choices])=>Object.entries(choices).map(([via,v])=>[prop,via,v]));
  return '<details class="profile"><summary>'+esc(titleOf(key))+'</summary>'+
   para(label(p.trace||(p.reading||[]).join(' / ')||p.cue||''))+
   (props.length?field(t('Определяет','Governs'),props.map(labelKey).join(' · ')):'')+
   (practice?field(t('Кто отвечает','Steward'),label(practice.institution))+field(t('Место','Focus'),label(practice.focus))+field(t('Ограничение','Limit'),label(practice.taboo)):'')+
   (root&&stats.notApplicable?.length?field(t('Нет подходящих объектов','No applicable targets'),stats.notApplicable.map(labelKey).join(' · ')):'')+
   (root&&examples.length?heading(t('Примеры','Examples'))+each(examples.slice(0,3),q=>link(q)):'')+
   (root&&overrides.length?'<details><summary>'+esc(t('Почему часть свойств изменилась','Overrides and conflicts'))+'</summary>'+
    each(overrides,([k,via,v])=>link(v.example,sourceOf(via)+' · '+v.count,labelKey(k)))+'</details>':'')+
   (p.version?el('small',t('Версия','Version')+' · '+p.version):'')+
   each(p.sources||[],s=>{const q=meta.sources[s];return q?el('small',q.title||q.where)+para(label(q.note))+el('code',q.url):''})+'</details>';
 });
 const f=meta.foundation,reasons=meta.selection[z]?.candidates||{};
 let log='';
 const stored=meta.rules?.[r[id]?.template],instance=r[id]?.variant&&r[r[id].variant];
 const category=instance&&meta.rules?.[instance.typeRef.replace(':','.')];
 if(stored?.rule)log+=field(t('Задача места','Spatial intent'),label(stored.rule.join(' / ')));
 if(category)log+=field(t('Тип предмета','Object type'),label(category.label));
 if(showZone&&meta.selection[z]?.find?.id)log+=link(meta.selection[z].find.id,t('След истории этого места','A trace of the site’s history'));
 if(showZone){
  const omitted=Object.entries(reasons).filter(([k,v])=>v.skip.length);
  const names={function:t('Другое назначение','Different purpose'),author:t('Исключено автором','Author exclusion'),
    'rank-or-author':t('Выбран другой вариант','Another fit selected'),power:t('Нет питания','No power'),automation:t('Нет автоматики','No automation')};
  if(omitted.length)log='<details><summary>'+esc(t('Почему другие места пропущены','Why alternatives were skipped'))+'</summary>'+
    each(omitted,([k,v])=>field(label(v.label||k),v.skip.map(s=>names[s]||s).join(' · ')))+'</details>';
 }
 if(root&&f){
  const captions={truth:t('Факты','Truth'),era:t('Эпоха','Era'),culture:t('Общины','Communities'),belief:t('Верования','Beliefs'),
   myth:t('Предание','Tradition'),event:t('События','Events'),land:t('Местность','Terrain'),place:t('Места','Places'),
   access:t('Доступ','Access'),movement:t('Движение','Traversal'),goal:t('Цель','Goal')};
  const answerName=k=>f.profiles[k]?.label||f.sites[k.includes('@')?k.split('@')[1]:k.split('.')[1]]?.name||
   (k.startsWith('event.')?label(meta.profiles['effect.'+k.slice(6)]?.cue):'')||word(k);
  log+='<details><summary>'+esc(t('Решения автора и предложения','Interview decisions'))+'</summary>'+
   each(Object.entries(f.answers),([k,v])=>field(captions[k]||k,v.values.map(answerName).join(' · ')+
   ' — '+({author:t('автор','author'),story:t('рассказ','story'),delegated:t('поручено навыку','delegated')})[v.by]))+
   each(Object.entries(f.rejected||{}),([key,why])=>field(t('Отклонено','Rejected'),answerName(key)+' · '+why))+each(f.assumptions||[],para)+'</details>';
 }
 return (explanation?heading(t('Почему мир такой','What shaped this place'))+explanation:'')+log;
}
function worldCard(){
 const c=doc.design,st=c?.story;
 return header(t('Мир','World')+'  /  '+(doc.knowledge?'1.7':c?'1.6':'1.5'),w.title)+para(w.premise)+variants()+
 (c?.goal?'<div class="measure">'+el('strong',game.won()?t('Вода возвращена','Flow restored'):t('Цель пути','Journey goal'))+para(c.goal.reason)+link(c.goal.control)+'</div>':'')+
 (current==='procession'?'<div class="measure defect">'+el('strong',t('Контроль 1.5 · расхождения с 1.6','Control 1.5 · gaps against 1.6'))+
   each(comparison.errors,e=>link(e.id,t(checkNames[e.check],e.check)+' · '+(r[e.observed]?title(e.observed):e.observed)+' → '+(r[e.want]?title(e.want):e.want)))+'</div>':'')+
 heading(t('Карта и эпоха','Map and era'))+each(Object.values(g.zones),z=>link(z.id,periodName(timeOf(z.id))+' · '+w.zones[z.id.slice(5)].state))+
 heading(t('Версия жителей','Local belief'))+para(st?.belief||w.myth)+
 (st?heading(t('Что известно','Evidence'))+para(st.truth||t('Ещё не установлено','Unconfirmed')):'')+
 heading(t('Области и связи','Regions and routes'))+each(of('region'),i=>link(i))+
 (g.land?.under?link('track:lower',c.crossing.reason)+link(c.crossing.over):'')+
 heading(t('Хронология','Timeline'))+each(keys(w.eras),k=>field(periodName(k),w.eras[k].start+' — '+w.eras[k].end))+
 each(keys(w.events).sort((a,b)=>w.events[a].year-w.events[b].year),k=>link('story:'+k,w.events[k].cause))+
 heading(t('Общины','Societies'))+each(Object.values(w.cultures),v=>field(v.name,v.motive))+
 (st?heading(t('Принятые мотивы','Approved motifs'))+each(st.approved,k=>link('rule:'+k))+each(st.proposals,k=>para(t('Кандидат · ','Candidate · ')+k)):'')+
 knowledgePanel('world:root')+heading(t('Проверка данных','Verification'))+each(comparison.errors,e=>link(e.id,t(checkNames[e.check]||e.check,e.check)))+
 field(statusText('pass'),comparison.rows.filter(a=>a.status==='pass').length)+field(statusText('defect'),comparison.errors.length)+
 heading(t('Поля снимка','Snapshot fields'))+each(Object.entries(comparison.counts),([k,n])=>field(statusText(k),n))+
 each(comparison.facts.filter(q=>q.status==='unsupported').slice(0,10),q=>para(q.path))+
 action('report',t('Все поля и измерения','All fields and measurements'),'download')+
 action('fields',t('Просмотреть поля','Browse fields'),'cube');
}
function dossier(id){
 if(!id||id==='world:root')return worldCard();
 const a=r[id],z=atZone(id),zone=w.zones[z],c=doc.design,b=c?.zones[z],m=allMarkers()[id],s=g.spaces[id],it=g.items[id],e=g.edges[id],k=kind(id);
 const site=w.sites[a?.origin?.site||a?.site||zone?.site],H=zone?.infrastructure?.places?.find(v=>v.id===a?.place);
 const refs=new Set(),add=q=>{if(q&&q!==id&&q!=='world:root')refs.add(q)};
 const fact=w.events[id.slice(6)];
 let out=action('root',w.title,'back')+header((z&&zone?String(g.zones[z].order+1).padStart(2,'0')+'  /  ':'')+term(k),title(id));
 if(k==='story')return out+field(t('Год','Year'),fact.year)+para(fact.cause)+para(fact.effects)+each(keys(w.zones).filter(q=>w.sites[w.zones[q].site].events.includes(id.slice(6))||of('effect').some(e=>atZone(e)===q&&r[e].event===id.slice(6))),q=>link('zone:'+q));
 if(k==='rule'){
  const key=id.slice(5),rule=c.rules[key];
  return out+field(t('Когда','When'),rule.when)+field(t('Результат','Effect'),rule.effect)+field(t('Исключение','Exception'),rule.reject)+heading(t('Источники','Sources'))+each(rule.sources,key=>{
   const ref=c.sources?.[key];if(!ref)return para(key);
   return '<details><summary>'+esc(ref.where)+'</summary>'+para(ref.note)+el('code',ref.url)+'</details>';
  })+heading(t('Где применено','Used by'))+each(c.obligations.filter(o=>o.rule===key),o=>link(o.target,o.source));
 }
 if(k==='track')return out+para(c.crossing.reason)+link(g.land.under.source)+link(c.crossing.entry)+link(c.crossing.over)+field(t('Под мостом','Below bridge'),dim(g.land.under.below))+field(t('Поверху','Above'),dim(g.land.under.over))+action('fit',t('Показать русло','Show channel'));
 if(k==='part'){
  const [item,name]=id.slice(5).split('/');
  return out+link(item)+each(r[item].history.filter(v=>v.part===name),v=>field(v.at,v.reason))+each(Object.entries(r[item].local.parts[name]),([a,v])=>field(t(propertyNames[a]||a,a),word(v)))+
   each(keys(g.markers).filter(q=>g.markers[q].carrier===item&&g.markers[q].part===name),q=>link(q));
 }
 if(k==='region')return out+each(of('zone').filter(q=>r[q].parent===id),q=>link(q));
 if(k==='variant')return out+each(Object.entries(a.properties),([n,v])=>field(t(propertyNames[n]||n,n),word(v)))+each(of('instance').filter(q=>r[q].variant===id),q=>link(q,title(g.items[q].owner)));
 if(id.includes('#'))return out+link(owner(id))+field('XYZ',dim(g.parts[id].p))+field(t('Размер','Size'),dim(g.parts[id].s))+el('code',id);
 if(zone&&k!=='zone')out+=link('zone:'+z);
 if(s||it||m||e||k==='zone'||g.parts[id])out+=action('fit',t('Показать в сцене','Focus in scene'));
 if(k==='zone'||s||m||it)out+=action('walk',t('Подойти для осмотра','Preview on foot'),'person');
 out+=accessNote(id,z,a);
 if(site)out+=field(t('Эпоха','Era'),w.eras[timeOf(id)||site.era]?.name)+field(t('Профиль эпохи','Period profile'),periodProfile(timeOf(id)||site.era))+ field(t('Построено','Built'),(a?.origin?.year||site.year)+' · '+site.name)+field(t('Создатель','Maker'),w.cultures[a?.origin?.culture||site.builder]?.name);
 if(k==='zone'||k==='structure'||s){
  out+=para(H?.reason||s&&a.use||zone.purpose)+field(t('Заказчик','Patron'),b?.patron||H?.sponsor)+para(b?.cause)+para(b?.work)+para(H?.survival)+para(site.trace);
  for(const event of site.events)add('story:'+event);
 }
 if(k==='zone'){
  out+=field(t('Сейчас','Now'),zone.state)+field(t('Местность','Terrain'),w.places[site.place].terrain)+field('XYZ',dim(g.zones[z].sourceOrigin))+para(zone.layout)+para(zone.return_reason);
  for(const q of of('structure').filter(i=>atZone(i)===z))add(q);
  add('street:'+z);add('court:'+z);
  out+=heading(t('Другие зоны и входы','Neighbours and entrances'));
  for(const v of Object.values(g.edges)){
   const sides=[atZone(v.a),atZone(v.b)];
   if(sides.includes(z)&&sides[0]!==sides[1])out+=link(v.id,title('zone:'+sides.find(q=>q!==z)));
   if(sides.includes(z)&&v.id.includes('.__entrance'))out+=link(v.id);
  }
  if(g.land?.under&&[g.land.under.from,g.land.under.to].includes(z))out+=link('track:lower');
  out+=heading(t('Содержимое','Contents'))+each(keys(allMarkers()).filter(q=>atZone(q)===z),q=>link(q,word(marking(q))))+
   '<details><summary>'+esc(t('Включая пустые категории','Include empty categories'))+'</summary>'+
   each(keys(zone.contents||{}),n=>field(word(n),zone.review.empty[n]||[...zone.contents[n],...keys(g.finds||{}).filter(q=>marking(q)===n&&atZone(q)===z)].length||t('Пока не выбрано','Open choice')))+'</details>';
  add(a.parent);
 }
 if(k==='structure'){
  if(detail&&owner(detail)&&g.spaces[owner(detail)]?.place===a.place){out+=link(detail,t('Выбранная деталь','Picked part'));add(owner(detail))}
  out+=para(H?.trace)+field(t('План','Programme'),a.form);
  for(const q of g.parts[id]?.rooms||[])add(q);
  for(const q of of('facade').filter(q=>r[q].parent===id))add(q);
 }
 if(it){
  if(a.history.length)out+=each(a.history,v=>para(v.at+' · '+(v.reason||w.events[v.event]?.name)));
  out+=link(it.owner)+link(a.variant,t('Образец и все копии','Prototype and instances'))+

   field(t('Материал','Material'),word(r[it.variant].properties.material));
  for(const n of keys(a.local.parts||{}))add('part:'+id+'/'+n);
  const carriers=keys(allMarkers()).filter(q=>allMarkers()[q].carrier===id);
  for(const q of carriers)add(q);
  if(!carriers.length)out+=para(t('Без связанного действия','No linked action'));
 }
 if(s){
  add(s.level);if(s.place)add('structure:'+s.zone+'.'+s.place);
  for(const q of [...Object.values(g.items),...Object.values(allMarkers())])if(q.owner===id)add(q.id);
  for(const q of Object.values(g.edges))if(q.a===id||q.b===id)add(q.id);
  if([g.land?.under?.destination,g.land?.under?.source].includes(id))add('track:lower');
  out+=field(t('Доступ','Access'),game.wet(id)?t('Под водой','Flooded'):t('Сухо','Dry'));
 }
 if(k==='level'||k==='interior'||k==='facade'){add(a.parent);for(const q of keys(r))if(r[q].parent===id)add(q)}
 if(k==='effect'){add('story:'+a.event);for(const q of [...a.rooms,...a.controls])add(q)}
 if(m){
  const f=g.finds?.[id]||w.objects[id.slice(6)]||a.rule;
  add(m.owner);add(m.carrier);
  if(m.part)add('part:'+m.carrier+'/'+m.part);
  out+=para(f.why)+field(t('Подсказка','Clue'),f.hint||f.cue)+para(f.action)+para(f.effect)+field(t('Награда','Reward'),f.reward)+
   field(t('Доступ','Access'),game.has?.(id)?t('Выполнено','Done'):game.available?.(id)===false?t('Закрыто','Locked'):t('Осмотреть рядом','Inspect nearby'));
  for(const q of m.requires||[])add(q);
  for(const q of stages(id))out+=heading(q.name)+each(q.stages,v=>link('point:'+v.object,v.task))+para(q.reward)+para(q.effect);
  for(const q of keys(allMarkers()))if(allMarkers()[q].requires?.includes(id))add(q);
  for(const q of keys(g.barriers||{}))if(g.barriers[q].controls.includes(id))add(q);
 }
 if(e){
  out+=link(e.a)+link(e.b)+para(a.cue)+field(t('Длина','Length'),N(e.length)+' H')+field(t('Проход','Access'),game.open(id)?t('Открыт','Open'):t('Закрыт','Closed'))+
  field(t('Движение','Movement'),e.moves.join(' → ')||t('Обычное','Basic'))+field(t('Форма','Shape'),word(e.form||e.kind));
  if(e.variants?.length>1)out+=field(t('Варианты по стоимости','Ranked costs'),e.variants.map(v=>word(v.form)+' '+N(v.score)).join(' · '));
  for(const q of e.requires)add('action:'+e.zone+'.'+q);
  if(id===c?.crossing?.over)add('track:lower');
  for(const q of e.needs)out+=para(w.flags[q]?.name||q);
 }
 const v=r[a?.decision],geom=s||it||m||g.parts[id];
 out+=knowledgePanel(id,z);
 if(v)out+=heading(t('Решения','Design choices'))+each(Object.entries(v.values),([key,x])=>field(t(propertyNames[key]||key,key),word(x)));
 if(geom?.p)out+=field('XYZ',dim(geom.p));
 if(geom?.approach)out+=field(t('Подход','Approach'),dim(geom.approach));
 if(geom?.s)out+=field(t('Габариты','Size'),dim(geom.s));
 return out+(refs.size?heading(t('Связи','Related'))+each([...refs],q=>link(q,term(kind(q)))):'')+
  verifyPanel(id)+el('code',id)+json(t('Исходная запись','Source record'),a||m);
}
function actionPrompt(){
 const options=game.choices?.(walker)||[],id=options[0],entry=g.finds?.[id]||w.objects[id?.slice(6)];
 const hint=id?(entry?.kind==='secret_walls'?entry.hint:title(id)):'';
 const msg=hint?'E · '+hint:'';
 $('interact').hidden=!msg;$('interact').textContent=msg;
 if(player&&lastPrompt!==walker?.id+'|'+msg){
  lastPrompt=walker?.id+'|'+msg;
  $side.innerHTML=header(t('Путь','Journey'),w.title)+para(w.premise)+heading(title(walker.id))+
   para(game.won?.()?t('Вода возвращена','Water restored'):entry?.hint||r[id]?.rule?.cue)+
   each([...(game.opened||[])],q=>field(title(q),g.finds?.[q]?.reward||w.objects[q.slice(6)]?.reward))+
   each(Object.values(w.quests||{}).filter(q=>q.stages.every(v=>game.has?.('point:'+v.object))),q=>field(q.name,q.reward))+
   para(t('WASD — движение. E — действие рядом. Пробел — прыжок на местности.','WASD to move. E to interact. Space to jump outdoors.'));
 }
}
function interact(){
 if(!walker||flight)return;
 const k=game.choices?.(walker)[0];
 if(k&&game.use(walker,k)){
  const o=g.finds?.[k]||w.objects[k.slice(6)];
  msg(o?.reward||r[k]?.rule?.effect||title(k));lastPrompt='';rebuild();
 }
}
function knowledge(){
 player=!player;review=false;flight=null;lastPrompt='';floor='';selected='';zoneId='';tab='info';tags=!player;points=false;
 document.body.classList.toggle('player',player);$('shade').hidden=true;$('toast').hidden=true;
 game.reset();mesh=Atelier.build(doc,g,game,profile);
 if(player){spawn(game.safe(g.zones[w.start].entry));panel()}else home();
}
function impulse(moves){
 if(!walker||!game.leap||flight)return;
 const a=doc.design.motion.abilities||{jump:1,fall:1,ledge:1},dir=[Math.sin(cam.yaw),-Math.cos(cam.yaw)];
 const p=game.leap(walker,dir,moves,a);
 if(!p){msg(t('Нет безопасной опоры','No safe landing'));return}
 const start=performance.now(),from=walker.p,token=flight={};
 function animate(now){
  if(token!==flight||!walker)return;
  const f=clamp((now-start)/Math.max(380,Spatial.dist(from,p.dst.p)*153),0,1);
  cam.p=point(lerp(from,p.dst.p,f),2,.93+4*f*(1-f)*p.peak);
  if(f===1){walker=p.dst;flight=null}else requestAnimationFrame(animate);
  update();
 }
 requestAnimationFrame(animate);
}
function swapVersion(){
 const k=studyCases.includes(current)?studyCases[(studyCases.indexOf(current)+1)%3]:
   current==='procession'?'procession16':current==='cups17'?'procession16':'procession';
 const old={...cam,p:cam.p.slice()},prev=selected,roof=cut;
 prepareScene(demos[k],k);
 selected=r[prev]||g.parts[prev]?prev:'';cam=old;mode=cam.mode;cut=roof;review=true;tab='info';points=false;panel();update();
}
