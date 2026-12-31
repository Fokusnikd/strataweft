const Inspector=(()=>{
'use strict';
const {$,esc,icon,btn,human,actionIcon}=UI;
const names={relic:'Реликвия',key:'Ключ',stair:'Лестница',sector:'Часть помещения',inside:'Помещение',outdoor:'Под открытым небом',approachType:'Устройство подхода',job:'Занятие',factor:'Доля размера',by:'Инициатор',size:'Размер',world:'Мир',region:'Регион',zone:'Зона',terrain:'Рельеф',cave:'Пещера',waterline:'Уровень воды',grove:'Растительность',street:'Улица',court:'Двор',building:'Здание',
  exterior:'Экстерьер',interior:'Интерьер',level:'Ярус',room:'Помещение',crossing:'Переход',portal:'Вход',marker:'Знак',variant:'Вариант',
  item:'Предмет',gate:'Преграда',facade:'Фасад',finish:'Оформление',machine:'Механизм',landmark:'Ориентир',poi:'Точка интереса',door:'Проём',
  outbuilding:'Пристройка',overlook:'Обзорная площадка',rest:'Место отдыха',shortcut:'Короткий ход',basin:'Приёмник',ravine:'Ущелье',
  trace:'Улика',secret:'Потайная стена',latch:'Обратный запор',chest:'Ларец',drain:'Осушение',inlet:'Впуск',permit:'Пропуск',
  assembly:'Собрание',institution:'Учреждение',canal:'Лоток',network:'Сеть',district:'Район',flood:'Затопление',fabric:'Сохранившийся слой',
  structure:'Сооружение',station:'Узел',precinct:'Окружение',motif:'Мотив',stairs:'Лестница',chamber:'Камера',block:'Квартал',
  local:'Местная правка',programme:'Планировка',objects:'Предметы',public:'Общий доступ',role:'Роль',supplied:'Снабжение',supply:'Подача',
  patron:'Заказчик',craft:'Ремесло',emblem:'Знак',material:'Материал',opening:'Проём',status:'Состояние',form:'Форма',office:'Учреждение',
  era:'Период',horizon:'Возможности',culture:'Культура',origin:'Создание',repair:'Ремонт',height:'Высота',width:'Ширина',depth:'Глубина',
  scale:'Масштаб',footprint:'Пятно здания',floors:'Площадь ярусов',bounds:'Границы',rise:'Подъём',clearHeight:'Высота в свету',
  climate:'Климат',light:'Освещение',lining:'Отделка',wall:'Стена',roof:'Кровля',streetWidth:'Ширина улицы',pitch:'Уклон',bay:'Шаг опор',
  approach:'Подход',clearAxis:'Свободная ось',threshold:'Порог',levels:'Ярусы',support:'Опора',service:'Обслуживание',alignment:'Направление',
  significance:'Детализация',silhouette:'Силуэт',overhang:'Свес',skills:'Умения',access:'Доступ',operate:'Пуск',produce:'Изготовление',
  understand:'Понимание',teach:'Обучение',right:'Право',group:'Группа',head:'Напор',slide:'Шов',function:'Назначение',periods:'Характерные периоды',
  creator:'Создатель',scope:'Масштаб типа',source:'Исток',intake:'Приём',outlet:'Выпуск',from:'С периода',investment:'Вложение',
  previous:'Предшественник',remnant:'Сохранность',relation:'Связь',former:'Раньше',changed:'Изменение',enterable:'Можно войти',contact:'Стык',
  condition:'Состояние',components:'Возможности',container:'Вместимость',slots:'Ячейки',lock:'Запор',initial:'Изначально',admission:'Допуск',
  sample:'Образец',tool:'Инструмент',start:'Начало',end:'Конец',length:'Длина',edge:'Кромка',screen:'Экран',spire:'Шпиль',type:'Тип',
  fact:'Факт',legend:'Предание',unknown:'Пробел',proposal:'Предложение',decision:'Решение автора',reconstruction:'Реконструкция',
  gatehouse:'Надвратный корпус',arch:'Арка',fort:'Укрепление',radius:'Радиус',bays:'Пролёты',outer:'Снаружи',ring:'Кольцо',
  measure:'Мера',counter:'Стойка',point:'Точка',slope:'Склон',plain:'Равнина',ridge:'Гребень',bank:'Берег',valley:'Долина',
  hill:'Холм',island:'Остров',cliff:'Обрыв',terrace:'Терраса',marsh:'Заболоченный берег',wing:'Крыло',curtain:'Ограда',keep:'Донжон'};
const values={yes:'Да',no:'Нет',open:'Свободный',token:'По пропуску',closed:'Закрыт',intact:'Целый',damaged:'Повреждён',worn:'Изношен',locked:'Закрыт',
  school:'Обучение',full:'Полностью',parts:'Замена деталей',none:'Нет',partial:'Частично',bronze:'Бронза',oak:'Дуб',timber:'Дерево',
  slate:'Сланец',stone:'Камень',tile:'Черепица',iron:'Железо',copper:'Медь',zinc:'Листовой металл',brick:'Кирпич',plaster:'Штукатурка',
  bowl:'Чаша',paired:'Парный',stamp:'Клеймо',rosette:'Розетка',arch:'Сводчатый',vault:'Свод',cross:'С поперечным залом',
  hall:'Центральный зал',workshop:'Мастерская с крылом',tower:'Башня',gallery:'Анфилада',court:'Внутренний двор',nave:'Продольный зал',
  master:'Мастер',community:'Община',order:'Орден',patrons:'Покровители',guild:'Цех',works:'Предприятие',
  lower:'Нижний',side:'Боковой',running:'Есть поток',dry:'Сухо',under:'Старый ход внизу',joins:'Повторное использование',
  braced:'Раскрыт и укреплён',filled:'Засыпан',rock:'Снято до скалы',medieval:'Средневековые',traditional:'Местные',regional:'Региональные',
  contour:'Вдоль склона',retaining:'Подпорная стена',quay:'Причал',porch:'Портик',lancet:'Высокий проём',brace:'Распорки',steeple:'Шпиль',
  chamber:'Палата',basalt:'Базальт',cabinet:'Шкаф',statue:'Статуя',gauge:'Эталон',underlay:'Под поздней облицовкой',road:'Дорога',
  church:'Храм',bridge:'Мост',channel:'Русло',repair:'Ремонт',assembly:'Собрание',entry:'Вход',heart:'Основной зал',service:'Обслуживание',inner:'Внутреннее помещение'};
const asNum=n=>Number(n.toFixed(2)).toLocaleString('ru-RU');
const p=s=>s?'<p>'+esc(s)+'</p>':'';
const note=(v,label='',cls='')=>'<div class="note '+cls+'">'+(label?'<div class="eyebrow">'+esc(label)+'</div>':'')+esc(v)+'</div>';
const title=(t,v='')=>'<div class="lineTitle"><h2>'+esc(t)+'</h2><small>'+esc(v)+'</small></div>';
const pair=(t,v)=>'<div class="pair"><span>'+esc(t)+'</span><b>'+esc(v)+'</b></div>';
const crumb=(id,t)=>'<button data-take="'+esc(id)+'">'+esc(t)+'</button>';
const section=(t,c,n='')=>'<section class="split">'+title(t,n)+c+'</section>';
const details=(t,v,open=false)=>'<details'+(open?' open':'')+'><summary>'+esc(t)+'</summary>'+v+'</details>';
const badge=t=>'<span class="pill">'+esc(t)+'</span>';
const link=(id,t,bottom='',symbol='marker',num='')=>'<button class="row" data-take="'+esc(id)+'">'+(num?'<span class="index">'+esc(num)+'</span>':icon(symbol))+'<span class="desc">'+esc(t)+(bottom?'<small>'+esc(bottom)+'</small>':'')+'</span>'+icon('next','end')+'</button>';
function describe(u){
 const {s,w,t,flags}=u,phase=s.phase;
 const word=(id,dict=names)=>u.lang==='ru'?(dict[id]||names[id]||human(id)):human(id);
 const period=id=>w.phases.find(a=>a.id===id);
 const culture=id=>w.cultures.find(a=>a.id===id);
 const periodName=id=>{const a=period(id);return a?(a.year!=null?a.year+' · ':'')+a.name:word(id)};
 const format=v=>typeof v==='boolean'?v?t('Да','Yes'):t('Нет','No'):typeof v==='number'?asNum(v):
    Array.isArray(v)?v.map(format).join(' · '):culture(v)?.name||period(v)?.name||word(v,values);
 const fields=o=>Object.entries(o||{}).map(([k,v])=>{
   if(v===undefined||v===null)return pair(word(k),t('Не задано','Unspecified'));
   if(typeof v==='object'&&!Array.isArray(v))return details(word(k),fields(v));
   return pair(word(k),format(v)+(['width','depth','height','length','clearHeight','streetWidth','rise','bay','overhang'].includes(k)?' H':''));
 }).join('');
 const actionRow=a=>link(a.owner,a.name,flags.has(a.id)?t('Выполнено','Done'):word(a.kind),actionIcon(a.kind));
 const itemRow=e=>link(e.id,e.name,word(e.kind),e.action?actionIcon(s.actions[e.action].kind):e.kind==='zone'?'map':e.kind==='crossing'?'route':'marker');
 const top=(eyebrow,name)=>'<div class="eyebrow">'+esc(eyebrow)+'</div><h1>'+esc(name)+'</h1>';
 const nav=e=>{
    const path=[];let current=e.parent;
    while(current&&path.length<24){const n=s.entities[current];if(!n)break;
      if(n.id==='world'||n.kind==='building'||n.kind==='zone'||n.id===e.parent)path.unshift(crumb(n.id,n.id==='world'?t('Мир','World'):n.name));current=n.parent;
    }
    return '<div class="breadcrumb">'+path.join(' › ')+'</div>';
 };
 function stateControls(){
   if(u.i!==w.snapshots.length-1)return '';
   const unlocked=Object.values(s.actions).filter(a=>a.toggle||a.permanent||a.kind==='inlet'||a.kind==='permit');
   if(!unlocked.length)return '';
   return section(t('Состояние','State'),unlocked.map(a=>{
     const allowed=a.requires.every(r=>flags.has(r));
     return btn('toggle:'+a.id,a.name,flags.has(a.id)?'ok':actionIcon(a.kind),'soft '+(flags.has(a.id)?'on':''),true,(!allowed?'disabled ':'')+'aria-pressed="'+flags.has(a.id)+'"');
   }).join('')+p(t('Предпросмотр запоров и воды. Проверки пути выполняются отдельно.','Preview access and water. Path checks run separately.'))+btn('reset',t('Сбросить прохождение','Reset walkthrough'),'undo','inline'));
 }
 const label=(key,dict={})=>u.lang==='ru'?dict[key]||names[key]||values[key]||human(key):human(key);
 const locale=o=>o?.[u.lang]||o?.ru||o?.en;
 const grades={substituted:'Замена',exact:'Совпадение',adapted:'Адаптация',conflict:'Конфликт',direct:'Прямое решение'};
 const accessNames={inner:'Внутренняя лестница',outer:'Наружный марш',slope:'Подход со склона',key:'Выдача ключа',public:'Общий вход',permit:'По пропуску',ground:'Вход с земли'};
 const requirements={inside:'Вход внутрь',roofEntry:'Вход с кровли',archive:'Хранение',locked:'Запор',secret:'Потайной проход',
    relic:'Реликвия',service:'Обслуживание',outdoor:'Открытое место',procession:'Путь шествия',view:'Обзор'};
 const originTitle=ref=>locale(w.citations?.[ref])||label(ref);
 const vocab={sanctuary:'святилище',ritual:'обряд',storage:'хранение',water:'вода',craft:'ремесло',trade:'торговля',civic:'общественные дела',
  industrial:'промышленность',interwar:'межвоенный период',earlymodern:'раннее Новое время',postwar:'послевоенный период',ancient:'древность',
  contemporary:'современные',early:'ранние',demonstrator:'опытный образец',housing:'жильё',burial:'погребение',knowledge:'хранение знаний',
  medieval:'средневековые',traditional:'традиционные',regional:'местные',transport:'транспорт',defence:'оборона',industry:'производство',work:'ремесло',
  science:'исследование',energy:'энергетика',education:'обучение',stronghold:'укрепление',leisure:'отдых',lordship:'резиденция правителя'};
 const explain=v=>String(v||'').split(' · ').map(q=>/^[a-z]+$/.test(q)?label(q,vocab):q).join(' · ');
 const display=(d,value)=>d?.chosen?.id===value?(u.lang==='ru'?d.chosen.name:d.chosen.en):
   label(value,accessNames);
 const criterion=k=>label(k,{technology:'Техника',institution:'Обычай',intervention:'Переделка',scale:'Размер',terrain:'Рельеф',function:'Назначение'});
 function references(refs){
   return [...new Set(refs)].map(ref=>{
      const a=w.citations?.[ref];if(!a)return '';
      return details(locale(a),p(locale(a.operation))+p(a.limit)+p(a.except)+
        (a.sources||[]).map(r=>p([r.publisher,r.title].filter(Boolean).join(' · '))+(typeof r.url==='string'&&/^https?:\/\/[^\s]+$/i.test(r.url)?
         '<a class="sourceLink" target="_blank" rel="noopener noreferrer" href="'+esc(r.url)+'">'+esc(t('Открыть источник','Open source'))+'</a>':'')).join('')+
         pair(t('Карточка','Reference'),ref));
   }).join('');
 }
 function warning(){
   if(!w.preview)return '';
   return note(w.conflicts?.length?t('Показана доступная часть. Конфликтные места или пути исключены только из осмотра.','Partial view. Conflicting sites or paths are absent from this inspection.'):
     t('Утверждение и сборка выполняются отдельно.','Approval and build are separate steps.'),t('Предпросмотр','Preview'),w.conflicts?.length?'alert':'gold')+
     (w.conflicts||[]).map(r=>details(t('Конфликт','Conflict')+' · '+r.site,p(r.why)+(r.corrections||[]).map(p).join(''),true)).join('');
 }
 function revisions(d){
   return (d.replacements||[]).filter(a=>a.status!=='exact').map(a=>{
     const caption=a.constraint==='roofEntry'?t('Вход сверху сохранён','Roof entrance retained'):
       a.constraint==='function'?t('Часть функции потеряна','Reduced function'):t('Корпус изменён','Building adapted');
     const title=(a.requestedName?locale(a.requestedName):display(null,a.requested))+' → '+display(d,a.actual);
     const costs=Object.entries(a.cost||{}).map(([k,v])=>pair(criterion(k),asNum(v))).join('');
     return '<div class="changeCard"><div class="eyebrow">'+esc(caption)+'</div><b>'+esc(title)+'</b>'+p(a.why)+
       (a.verified?.physical?badge(t('Проход проверен','Access checked')):'')+
       (costs?details(t('Цена переделки в баллах','Intervention cost in points'),costs):'')+'</div>';
   }).join('');
 }
 const reasons={
    operating:['Работает','Working'],idle:['В покое','Idle'],broken:['Сломано','Broken'],operable:['Можно включить','Operable'],unverified:['Неизвестно','Unknown'],
    stated:['Из рассказа','Story'],inferred:['Допущение','Assumption'],tradition:['Предание','Tradition'],
    denied:['Запрет или утрата','Prohibition or loss'],unknown:['Неизвестно','Unknown'],question:['Вопрос','Open question'],
    activity:['Занятие','Activity'],place:['Среда','Setting'],practice:['Обычай','Practice'],access:['Вход','Entry'],memory:['Память','Memory'],
    skill:['Умение','Skill'],rule:['Распорядитель','Authority'],change:['Событие','Change'],belief:['Верование','Belief'],service:['Служба','Service'],
    scope:['Область','Scope'],outside:['Другое назначение','Different use'],missing:['Нет основания','Missing evidence'],
    introduced:['Появилось','Added'],retained:['Сохранилось','Preserved'],changed:['Изменилось','Changed'],manual:['Правка автора','Manual'],
    continued:['Продолжает действовать','Continuing'],annex:['Пристройка','Annex'],room:['Помещение','Room'],shared:['Есть место','Existing host'],
    linked:['Связанный участок','Linked site'],represented:['Отражено','Represented'],context:['Контекст','Context'],prohibition:['Ограничение','Constraint']
 };
 const langIdx=Number(u.lang==='en');
 const say=k=>reasons[k]?.[langIdx]||word(k,values);
 const actor=k=>culture(k)?.name||k||t('Не указан','Unspecified');
 const locate=(id,hint='')=>s.entities[id]?link(id,s.entities[id].name,hint||word(s.entities[id].kind)):'';
 const ground=id=>w.meaning?.facts.find(x=>x.id===id);
 const factCard=(id,report=null)=>{
   const f=ground(id);
   if(!f)return '';
   const mark=[say(f.stance),say(f.role),f.actor&&actor(f.actor)].filter(Boolean).join(' · ');
   const term=f.tags.map(k=>w.lexicon.concepts[k]||k).join(' · ');
   return '<div class="passage">'+note('«'+f.quote+'»',mark,f.stance==='stated'?'':'gold')+
     (term?p(term):'')+(f.why?p(f.why):'')+
     (report?details(say(report.status)+' · '+periodName(f.from),
       pair(t('Область','Scope'),f.site==='*'?t('Весь мир','Whole world'):s.entities['zone:'+f.site]?.name||actor(f.region||f.culture))+
       (f.until?pair(t('До','Until'),periodName(f.until)):'')+
       (f.mode?pair(t('Навык','Capability'),say(f.mode)):'')+(f.access?pair(t('Вход','Access'),say(f.access)):'')+
       report.entities.filter(e=>e!==u.selected).map(k=>locate(k)).join('')+references(report.refs)+pair('ID',f.id)):'')+'</div>';
 };
 function basisCard(site,id,show=true){
   const q=Basis.describe(w,s,site,id,u.lang);if(!q)return '';
   const triggers=q.matched?.length?q.matched.join(' · '):null;
   const block=q.missing?.length?q.missing.filter(a=>a.length).map(a=>a.join(' + ')).join(t(' или ',' or ')):'';
   const more=q.detail?(Array.isArray(q.detail)?q.detail:[q.detail]).map(p).join(''):'';
   const target=q.mark||q.entity;
   return details(q.title+' · '+q.status,
     p(q.explanation)+(triggers?pair(t('Совпало','Matched'),triggers):'')+
     (block?pair(t('Не хватает','Missing'),block):'')+more+
     (q.sharedWith.length?p(t('Общий предмет с ','Shared object with ')+q.sharedWith.join(' · ')):'')+
     (q.score!==undefined?pair(t('Оценка','Score'),q.score):'')+
     (show?q.basis.map(f=>factCard(f.id)).join(''):'')+
     (target&&target!==u.selected?locate(target,t('Результат в этом месте','Result here')):'')+
     (q.affected||[]).map(a=>locate(a.entity,word(a.property))).join('')+
     (w.citations[id]?references([id]):pair(t('Ключ','Record'),id)));
 }
 function causal(e){
   if(!w.meaning||!w.lexicon||!e.site)return '';
   const zone=s.entities['zone:'+e.site],a=zone?.evidence;
   if(!a)return '';
   const place=e.kind==='zone'||e.kind==='building';
   const own=a.facts.filter(q=>e.causes?.includes(q.fact)||q.entities.includes(e.id));
   const sources=place?a.facts:own;
   let line='';
   if(place){
     const by=zone.authority;
     line+=pair(t('Главная функция','Primary use'),label(a.primary,vocab))+
       pair(t('Распоряжается','Custodian'),actor(by.custodian))+pair(t('Право входа','Entry'),say(by.access));
     const keys=Object.keys(a.receipts).filter(k=>a.receipts[k].entity);
     line+=details(t('Решения и источники','Decisions & sources')+' · '+keys.length,keys.map(id=>basisCard(e.site,id)).join(''));
     const branches=s.sites.flatMap(q=>(s.entities[q.owner].services||[])).filter(v=>v.parents.includes(e.site)||v.receiver===e.site);
     if(branches.length)line+=details(t('Где размещены службы','Service locations')+' · '+branches.length,branches.map(v=>
       locate(v.entity,say(v.kind))+p(v.why)+(v.shore?locate(s.nodes[v.shore]?.owner):'')).join(''));
     const items=Object.entries(zone.lineage||{}).map(([key,q])=>{
       const rule=w.lexicon.inheritance[key]||w.lexicon.inheritance.extension;
       return details(word(key)+' · '+say(q.mode),pair(t('Значение','Value'),format(zone.properties[key]))+
         pair(t('Действует с','Since'),periodName(q.from))+(q.prior?pair(t('Раньше','Previously'),format(q.prior.value)):'')+
         pair(t('Носитель','Holder'),actor(q.by))+p(u.lang==='en'?rule.en:rule.ru)+references(q.sources||[]));
     }).join('');
     line+=details(t('Что унаследовано','Inherited properties'),items);
   }else{
     if(e.furnishing)line+=locate(e.furnishing,t('Оснащение','Equipment'));
     if(e.custody){
       const q=e.custody;
       line+=details(t('Происхождение и права','Origin & rights'),pair(t('Создал','Maker'),actor(q.creator))+
         pair(t('Пользуется','Used by'),actor(q.users))+pair(t('Распоряжается','Custodian'),actor(q.custodian))+
         pair(t('Доступ','Access'),say(q.access))+Object.entries(q.parts).map(([k,v])=>pair(word(k),format(v.value)+' · '+periodName(v.from))).join(''));
     }
     if(e.device&&e.kind==='machine'){
       const q=e.properties,checks=[['operate','Умеют включать','Can operate'],['repair','Умеют чинить','Can repair'],
         ['produce','Умеют изготовить','Can reproduce'],['understand','Понимают устройство','Can explain'],['teach','Умеют обучать','Can teach']];
       line+=pair(t('Состояние','Condition'),say(q.state))+pair(t('Право использования','Authorized'),q.right==null?t('Не установлено','Unknown'):format(q.right))+
         checks.map(([k,ru,en])=>pair(t(ru,en),q[k]?t('Да','Yes'):t('Не подтверждено','Unconfirmed'))).join('');
       line+=q.denials.map(id=>factCard(id)).join('');
     }
     line+=(e.evidenceRefs||[]).map(id=>basisCard(e.site,id,false)).join('');
   }
   if(sources.length)line+=details(t('Фразы и следствия','Passages & outcomes')+' · '+sources.length,
      sources.map(q=>factCard(q.fact,q)).join(''),!place&&sources.length<3);
   return line?'<section class="ground">'+title(t('Из рассказа','From the story'))+line+'</section>':'';
 }
 function searchEvidence(site,query='',filter='',page=0){
   const record=s.entities['zone:'+site]?.evidence;
   if(!record)return '';
   const list=Object.entries(w.lexicon.records),q=query.trim().toLowerCase();
   const hits=[];
   for(const [id,card]of list){
     const rec=record.receipts[id],mode=rec?.mode||(card.signs?'outside':'missing');
     if(filter&&mode!==filter)continue;
     const words=card.signs||card.when.flat();
     if(q&&![id,card.title,...words,...words.map(k=>w.lexicon.concepts[k]),...(rec?.causes||[]).map(k=>ground(k)?.quote)]
           .join(' ').toLowerCase().includes(q))continue;
     hits.push({id,priority:rec?.entity?0:rec?1:2});
   }
   hits.sort((a,b)=>a.priority-b.priority);
   const stride=12,at=page*stride;
   const next=n=>'<button class="sourceLink" data-turn="'+n+'">'+(n<page?t('Назад','Previous'):t('Далее','More'))+'</button>';
   return pair(t('Найдено','Matches'),hits.length+' / '+list.length)+
    hits.slice(at,at+stride).map(r=>basisCard(site,r.id)).join('')+
    (hits.length>stride?'<div class="flex">'+(page?next(page-1):'')+
      badge((at+1)+'–'+Math.min(at+stride,hits.length))+(hits.length>at+stride?next(page+1):'')+'</div>':'');
 }
 function lookup(){
   if(!w.meaning||!w.lexicon||!s.sites.length)return '';
   const first=s.sites.find(z=>z.id===s.entities[u.selected]?.site)||s.sites[0];
   const opt=(k,v,on=false)=>'<option value="'+esc(k)+'"'+(on?' selected':'')+'>'+esc(v)+'</option>';
   return section(t('Судьба каждой записи','Every library decision'),
     '<div class="lookup"><select id="whySite" aria-label="'+t('Место','Site')+'">'+s.sites.map(z=>opt(z.id,s.entities[z.owner].name,z===first)).join('')+
     '</select><select id="whyMode" aria-label="'+t('Результат','Status')+'">'+opt('',t('Все решения','All decisions'))+
       Object.entries(Basis.labels).map(([k,l])=>opt(k,l[langIdx])).join('')+'</select></div>'+
     '<input id="whyText" type="search" placeholder="'+t('Фраза, название, признак или ключ','Phrase, name, trait or key')+'">'+
     '<div id="whyResults">'+searchEvidence(first.id)+'</div>',Object.keys(w.lexicon.records).length);
 }
 function intentCard(e){
   if(!e.site)return '';
   const b=s.entities['building:'+e.site],d=w.decisions?.find(x=>x.phase===phase.id&&x.site===e.site);
   if(!b||!d?.selection)return '';
   const place=['zone','building'].includes(e.kind);
   const own=(d.placements||[]).filter(q=>q.entity===e.id);
   const rule=(d.effects||[]).filter(q=>q.entity===e.id&&!q.key.startsWith('mark.'));
   if(!place){
     return own.map(a=>note(a.why,t('Зачем здесь','Purpose')+' · '+label(a.status,grades))+
        p(a.reason)+references(a.refs)).join('')+
       (rule.length?details(t('Что определило этот объект','What shaped this object'),rule.map(v=>p(v.explanation)+
          pair(t('Основание','Source'),label(v.source))).join('')):'')+
       (b.id!==e.id?link(b.id,b.name,t('Перейти к замыслу места','Open site rationale'),'target'):'');
   }
   const n=b.realized,ways=d.chosen;
   const sponsor=w.charters?.find(q=>q.id===d.mandate);
   const claim=s.accounts.find(q=>q.id===(sponsor?.claim||d.account));
   const why=(ways.axes||[]).filter(a=>a.weight>0&&a.weight<65&&!a.reason.startsWith('Занятие')).map(a=>explain(a.reason));
   const summary=(u.lang==='ru'?b.plan?.why:null)||locale(d.brief)||why.slice(0,2).join(' · ');
   const desc=locale(d.profile),title=u.lang==='ru'?ways.name:ways.en;
   let html='<div class="rationale"><div class="eyebrow">'+esc(t('Прототип','Precedent')+' · '+(desc||periodName(d.phase)))+'</div><strong>'+esc(title)+'</strong>'+
      p(summary)+'<div class="flex">'+(d.activities||[]).map(a=>badge(locale(a))).join('')+'</div></div>';
   html+=revisions(d);
   if(e.kind==='zone')html+=link(b.id,b.name,t('Осмотреть постройку','Inspect building'),'target');
   if(sponsor||claim||d.capability){
     let story=(claim?note(claim.text,word(claim.kind),claim.kind==='legend'?'gold':''):'');
     if(sponsor)story+=pair(t('Содержит место','Maintained by'),culture(sponsor.sponsor)?.name||sponsor.sponsor)+
       p(sponsor.why)+pair(t('Допуск','Access'),label(sponsor.access,accessNames))+p(sponsor.teaches);
     if(d.capability)story+=fields(d.capability);
     html+=details(t('Предание, власть и доступ','Belief, authority and access'),story);
   }
   if(n){
     const access=n.requirements.map(r=>link(r.entity,label(r.label,requirements),s.entities[r.entity]?.name,'target')).join('');
     html+=details(t('Что построено','Realized programme')+' · '+n.rooms+' '+t('пом.','spaces'),p(b.plan?.why)+
        pair(t('Двери и пороги','Doors and thresholds'),n.doors)+(b.access?pair(t('Вход','Access'),label(b.access.actual,accessNames)):'')+
        (n.section.length?pair(t('Отметки полов','Floor elevations'),[...new Set(n.section.map(c=>asNum(c.z)))].join(' / ')+' H'):'')+access+
        (b.access?[b.access.ascent,b.access.via,b.access.descent].map(id=>itemRow(s.entities[id])).join(''):'')+
        (b.foundation?pair(t('Основание','Foundation'),periodName(b.foundation.origin)):''));
   }
   const placements=(d.placements||[]).map(a=>{
     const f=s.entities[a.entity];return (f?link(f.id,f.name,label(a.status,grades),'marker'):note(a.reason,label(a.status,grades),'alert'));
   }).join('');
   if(placements)html+=details(t('Носители истории','Evidence in the scene')+' · '+d.placements.length,placements);
   const axes=ways.axes.map(x=>pair(explain(x.reason),(x.weight>0?'+':'')+asNum(x.weight))).join('');
   const rejected=(d.selection?.excluded||[]).map(r=>details(originTitle(r.id),p(r.blocked.join(' ')))).join('');
   return html+details(t('Почему выбрана эта форма','How this form was chosen'),pair(t('Подошло','Eligible'),d.selection?.eligible+' / '+d.selection?.candidates)+
     pair(t('Оценка','Score'),ways.score)+axes+(d.ties.length>1?note(t('При равных оценках использован сохранённый вариант мира.','The saved seed decided between equal scores.'),
        t('Равных вариантов','Equal candidates')+' · '+d.ties.length,'gold'):'')+
     (d.alternatives||[]).map(a=>pair(u.lang==='ru'?a.name:a.en,a.score)).join('')+
     (rejected?details(t('Причины отказов','Exclusions'),rejected):'')+references([d.type]));
 }

 function root(){
   const current=u.i===w.phases.length-1;
   let html=top(t('Мир','World')+'  /  '+(phase.year??t('Период ','Phase ')+(u.i+1)),w.title);
   html+=warning();
   html+='<div class="flex">'+badge(phase.name)+badge(culture(phase.culture)?.name)+'</div>';
   html+=p(current?w.story:phase.event);
   if(w.meaning&&w.lexicon){
     const records=s.sites.map(z=>s.entities[z.owner].evidence).filter(Boolean),receipts=records.flatMap(z=>Object.entries(z.receipts));
     const hits=receipts.filter(([id,q])=>q.entity&&['facts','selection'].includes(q.reason));
     const facts=new Set(records.flatMap(a=>a.facts.map(q=>q.fact)));
     html+='<div class="reading-strip">'+[[facts.size,t('факты','facts')],[new Set(hits.map(([k])=>k)).size,t('автовыбор','automatic')],
        [receipts.filter(([k,q])=>q.mode==='merged').length,t('объединено','merged')]].map(([a,b])=>'<div><b>'+a+'</b><small>'+esc(b)+'</small></div>').join('')+'</div>';
     html+=btn('tab:check',t('Проверить решения','Review decisions'),'examine','soft');
   }
   if(current&&w.mission)html+=note(flags.has(w.mission.goal)?s.actions[w.mission.goal]?.reward:w.mission.reason,flags.has(w.mission.goal)?t('Цель достигнута','Complete'):t('Задача пути','Journey'));
   const regions=s.sites.map(z=>link(z.owner,s.entities[z.owner].name,word(z.terrain)+' · '+z.entry[2]+' H  /  '+s.entities['building:'+z.id]?.name,'map',String(s.entities[z.owner].number).padStart(2,'0'))).join('');
   html+=section(t('Зоны','Zones'),regions||p(t('Участки этого периода неизвестны.','Sites in this period are unknown.')),s.sites.length);
   if(s.links.length)html+=section(t('Переходы','Passages'),s.links.map(l=>link(l.owner,l.name,asNum(l.length)+' H','route')).join(''),s.links.length);
   html+=section(t('История','History'),(current?p(phase.event):'')+s.accounts.map(a=>note(a.text,word(a.kind),['legend','proposal'].includes(a.kind)?'gold':'')).join(''));
   if(current)html+=stateControls();
   return html+details(t('О мире и масштабе','About and scale'),pair(t('Высота героя','Character height'),'1 H')+pair(t('Вариант','Seed'),w.seed)+pair(t('Библиотека','Library'),w.version)+pair(t('Геометрия','Parts'),s.parts.length));
 }
 function lineage(e){
   if(!e.history||!Array.isArray(e.history))return '';
   return section(t('История места и вещи','History'),e.history.map(h=>'<h3>'+esc(periodName(h.from))+'</h3>'+p(h.name||h.reason)+p(h.name?h.reason:'')).join(''));
 }
 function decisions(e){
   const zone=s.entities['zone:'+e.site],d=w.decisions?.find(v=>v.site===e.site&&v.phase===phase.id);
   if(!zone)return '';
   const applied=zone.decisions.filter(v=>!v.omitted),skipped=zone.decisions.filter(v=>v.omitted);
   const why=applied.map(r=>details(word(r.target)+' · '+word(r.rule),p(r.reason)+fields(r.applied)+
     Object.entries(r.overridden).map(([k,m])=>pair(t('Заменено','Replaced')+' · '+word(k),format(m.value)+' → '+word(m.by))).join('')+
     '<small>'+esc(r.source?.join(' · '))+'</small>')).join('');
   const alt=d?.alternatives?.map(a=>details(u.lang==='ru'?a.name:a.en,p(a.requires)+p(a.blocked.concat(a.contra).join(' ')))).join('')||'';
   const evidence=s.entities['building:'+e.site]?.hypothesis;
   const head=(d?p(d.chosen.effect)+p(d.chosen.legacy):'')+(evidence?details(t('Что известно о форме','Form and limits'),
     p(evidence.plan)+p(evidence.section)+note(evidence.inference,t('Реконструкция','Inference'),'gold')+p(evidence.limit)+
     evidence.sources.map(v=>p(v.title)).join('')):'');
   const effects=zone.effects?.map(f=>{
     const ref=s.entities[f.entity];
     const name=f.key.startsWith('mark.')?originTitle(f.key.slice(5)):label(f.key,requirements);
     return '<h3>'+esc(name)+(zone.properties[f.key]!==undefined?' · '+esc(format(zone.properties[f.key])):'')+'</h3>'+
      p(f.explanation)+(ref?link(ref.id,ref.name,word(f.source),'target'):badge(t('Не применено','Not used')));
   }).join('');
   return section(t('Почему здесь','Why here'),head+(effects?details(t('Где это видно','Where to look'),effects):'')+details(t('Применённые правила','Applied rules')+' · '+applied.length,why)+
    (alt?details(t('Другие варианты','Alternatives'),alt):'')+
    (skipped.length?details(t('Когда правило не сработало','Excluded rules'),skipped.map(x=>p(x.omitted)).join('')):''));
 }
 function object(e){
   if(!e||e.id==='world')return root();
   const z=s.sites.find(a=>a.id===e.site),a=s.actions[e.action],viewPhase=e.origin?period(e.origin):null;
   let h=nav(e)+top((z?t('Зона ','Zone ')+String(s.entities[z.owner].number).padStart(2,'0')+' / ':'')+word(a?.kind||e.kind),e.name);
   h+='<div class="flex">'+badge(word(e.confidence))+(e.role?badge(e.evidenceRefs&&e.role==='shelf'?t('Хранение','Storage'):word(e.role,values)):'')+'</div>';
   h+=p(e.why);
   h+='<div class="flex">'+btn('focus',t('Показать в 3D','Frame in 3D'),'target','primary')+'</div>';
   h+=causal(e);
   h+=intentCard(e);
   if(viewPhase)h+=pair(a&&e.carrier?t('Появление предмета','Carrier recorded'):t('Появление','Origin'),periodName(e.origin));
   else if(a)h+=pair(t('Дата изготовления','Made'),t('Неизвестна','Unknown'));
   if(!a&&e.firstSeen&&e.origin&&e.origin!==e.firstSeen)h+=pair(t('Первый показ','First visible'),periodName(e.firstSeen));
   if(a?.availableFrom)h+=pair(t('Действие с периода','Interaction from'),periodName(a.availableFrom));
   if(e.site&&e.kind!=='zone'&&s.entities['zone:'+e.site]?.origin)h+=pair(t('Место известно с','Site recorded'),periodName(s.entities['zone:'+e.site].origin));
   if(e.creator)h+=pair(t('Создатели','Maker'),actor(e.creator));
   else if(viewPhase&&!a)h+=pair(t('Культура периода','Period culture'),culture(viewPhase.culture)?.name);
   if(e.users)h+=pair(t('Пользователи','Users'),actor(e.users));
   h+=pair('X · Y · Z',e.at.map(asNum).join(' / ')+' H');
   if(a){
     const req=a.requires.map(k=>s.actions[k].name).join(' · ');
     h+=note(a.hint,t('Подсказка','Clue'),'gold')+pair(t('Условие','Requires'),req||t('Достаточно подойти','Approach'))+
       p(a.reward)+pair(t('Сейчас','Now'),flags.has(a.id)?t('Выполнено','Done'):a.requires.every(k=>flags.has(k))?t('Нужен осмотр вблизи','Inspect up close'):t('Недоступно','Locked'));
     if(a.permanent||a.toggle||a.kind==='inlet'||a.kind==='permit')h+=stateControls();
   }
   if(e.sample){
     const twins=Object.values(s.entities).filter(o=>o.variant===e.variant&&o.id!==e.id);
     h+=section(t('Общий образец','Shared design'),p(s.samples[e.variant].name)+pair(t('Образец','Reference'),e.sample)+
       fields({material:e.properties.material,condition:e.condition})+twins.map(itemRow).join(''));
   }
   if(e.area)h+=section(t('Размеры','Dimensions'),pair(t('Корпус','Envelope'),e.area.width+' × '+e.area.depth+' H')+
     pair(t('Площадь участка','Plot area'),z.siteArea+' H²')+pair(t('Пятно','Footprint'),asNum(e.area.footprint)+' H²')+
     pair(t('Площадь ярусов','Floor area'),asNum(e.area.floors)+' H²')+(e.area.network?pair(t('Длина сети','Network length'),asNum(e.area.network)+' H'):''));
   if(e.kind==='zone'){
     h+=section(t('Связи','Links'),s.links.filter(l=>l.a===e.site||l.b===e.site).map(l=>link(l.owner,l.name,s.entities['zone:'+(l.a===e.site?l.b:l.a)].name,'route')).join('')||p(t('Внешних связей нет','No external links')));
     const actions=Object.values(s.actions).filter(a=>s.entities[a.owner].site===e.site);
     h+=details(t('Точки интереса','Discoveries')+' · '+actions.length,actions.map(actionRow).join(''));
   }
   if(e.connects)h+=e.connects.map(id=>s.entities[id]||s.entities['zone:'+id]).filter(Boolean).map(itemRow).join('');
   if(e.children.length)h+=section(t('Внутри','Contains'),e.children.map(id=>itemRow(s.entities[id])).join(''),e.children.length);
   h+=lineage(e);
   if(e.omissions?.length)h+=section(t('Что оставили свободным','Clear space'),e.omissions.map(v=>note(v.why,v.name,'gold')).join(''));
   if(e.properties)h+=details(t('Свойства','Properties'),fields(e.properties),!['zone','building'].includes(e.kind));
   if(e.site)h+=decisions(e);
   const dirs=s.decisions.filter(v=>v.entity===e.id);
   h+=dirs.map(m=>details(word(m.rule),p(m.reason)+p(m.except)+p(m.source.join(' · ')))).join('');
   return h+details(t('Привязки','References'),pair('ID',e.id)+[e.type,e.family,e.variant,w.bindings?.[e.id],w.bindings?.[e.sample]].filter(Boolean).map(p).join(''));
 }

 function directory(){
   const q=u.query.toLocaleLowerCase();
   const all=Object.values(s.entities),matches=all.filter(e=>[e.id,e.name,e.why,e.kind,word(e.kind),e.role,word(e.role||''),e.sample,e.type,e.brief?.ru,e.brief?.en,e.evidenceRefs?.map(originTitle)].join(' ').toLocaleLowerCase().includes(q));
   const list=q?matches.map(itemRow).join(''):
     section(t('Объекты и зоны','Places and objects'),s.sites.map(z=>itemRow(s.entities[z.owner])+itemRow(s.entities['building:'+z.id])).join(''))+
     section(t('Точки интереса','Discoveries'),Object.values(s.actions).map(actionRow).join('')||p(t('Нет элементов','Empty')),Object.keys(s.actions).length)+
     details(t('Все объекты','All entities')+' · '+all.length,all.map(itemRow).join(''));
   return top(t('Указатель','Directory'),t('Места и вещи','Places & objects'))+
   '<input type="search" id="search" value="'+esc(u.query)+'" placeholder="'+t('Название, свойство или ID','Name, property or ID')+'">'+(q?pair(t('Совпадения','Matches'),matches.length):'')+list;
 }
 function audit(){
   let h=top(t('Данные мира','World data'),u.compare?t('Сравнение периодов','Period comparison'):t('Проверка','Review'));
   h+=warning();
   if(u.compare){
     const left=w.phases[u.past];
     h+=note(left.event,(left.year??u.past+1)+'  /  '+left.name,'gold')+note(phase.event,(phase.year??u.i+1)+'  /  '+phase.name);
     h+=p(t('Сдвиньте разделитель. Слева выберите другую дату, справа останется выбранный период.','Drag the divider. Select another date on the left. The right side keeps the timeline selection.'));
   }else if(u.i===w.snapshots.length-1){
     if(w.exploration)h+=section(t('Проверенные пути','Verified paths'),btn('mode:routes',t('Открыть анализ прохождения','Open traversal analysis'),'route','soft')+
       p(t('Изменяйте условия и проверяйте обе ветви на готовой геометрии.','Change conditions and replay both approaches on the built model.')));
     else if(w.walks?.length)h+=section(t('Проверенные пути','Verified walks'),w.walks.map((q,i)=>btn('replay:'+i,q.name+'  ·  '+asNum(q.length)+' H','play','soft')+
        (q.closed?pair(t('Перекрыто','Closed'),s.links.find(l=>l.id===q.closed)?.name):'')).join('')+
       p(t('Запись программной проверки движения по поверхности.','Recorded verification using the movement controller.')));
     h+=stateControls();
     if(s.links.length>1)h+=section(t('Перекрыть переход','Block a passage'),s.links.map(l=>btn('block:'+l.gate,l.name,flags.has(l.gate)?'latch':'route','soft '+(flags.has(l.gate)?'on':''))).join(''));
   }else h+=note(t('Просмотр прошлого сохраняет положение и действия героя в настоящем.','The present walk is preserved during historical review.'));
   if(!u.compare){
     h+=lookup();
     const list=(w.decisions||[]).filter(d=>d.phase===phase.id);
     const replacements=list.filter(d=>d.replacements?.some(a=>a.status==='substituted'));
     const adoptions=list.flatMap(d=>d.applications||[]),used=adoptions.filter(a=>!a.omit);
     const usage=w.contribution?.periods.find(x=>x.id===phase.id);
     const coverage=usage?pair(t('Воплощено записей','Direct evidence'),usage.direct.length+' / '+usage.total)+
       pair(t('Источники правил и эпох','Supporting sources'),usage.source.length)+
       pair(t('Сработавшие правила','Effective rules'),usage.rules.length)+
       (usage.unplaced?.length?details(t('Свойства без воплощения','Unrealized properties')+' · '+usage.unplaced.length,
        usage.unplaced.map(x=>pair(s.entities['zone:'+x.site]?.name||x.site,word(x.key))+p(x.reason)).join('')):'')+
       (usage.direct.length?details(t('Что появилось в мире','From catalogue to world'),references(usage.direct)):'')+
       (usage.source.length?details(t('На чём основан выбор','Supporting evidence'),references(usage.source)):''):'';
     if(list.length)h+=section(t('Из библиотеки','Library use'),coverage+
      pair(t('Объекты с заменой','Adapted buildings'),replacements.length+' / '+list.length)+
      pair(t('Принятые приёмы','Adopted practices'),used.length)+pair(t('Пропущенные','Excluded'),adoptions.length-used.length)+
      replacements.map(d=>itemRow(s.entities['building:'+d.site])+revisions(d)).join('')+
      (adoptions.length?details(t('Откуда взяты приёмы','Evidence for these choices'),references(adoptions.map(a=>a.ref))):''));
   }
   if(!u.compare)h+=section(t('Сравнение периодов','Period comparison'),p(t('Включите сравнение и сдвигайте границу. Выбор слева задаёт исходное состояние.','Move the split and select an earlier state on the left.'))+
     btn('compare',t('Сравнить','Compare'),'compare','soft '+(u.compare?'on':''),true,w.snapshots.length<2?'disabled':''));
   if(u.diff){
     h+=btn('tint',t('Выделить изменения','Highlight differences'),'layers','soft '+(u.tint?'on':''))+
       p(t('Бирюзовый — новое, охра — изменённое, коралловый — утраченное слева.','Teal marks additions, amber changes, coral losses on the left.'));
     const groups=[['added',t('Добавлено','New')],['removed',t('Утрачено','Lost')],['changed',t('Изменено','Changed')],['kept',t('Сохранилось','Preserved')]];
     for(const [key,label] of groups){
       const items=u.diff[key];
       h+=details(label+' · '+items.length,items.map(e=>s.entities[e.id]?itemRow(e):p(e.name)).join(''));
     }
     h+=btn('compare',t('Завершить сравнение','End comparison'),'compare','soft');
   }
   h+=section(t('Объём среза','Snapshot'),pair(t('Объекты','Objects'),Object.keys(s.entities).length)+
     pair(t('Связи','Links'),s.edges.length)+pair(t('Части','Parts'),s.parts.length)+pair(t('Узлы','Anchors'),Object.keys(s.nodes).length));
   const warnings=[...s.issues.map(v=>v.reason),...u.unknown.map(x=>t('Не показано точно · ','Unsupported · ')+x)];
   h+=warnings.length?warnings.map(x=>note(x,t('Ограничение','Limit'),'alert')).join(''):p(t('Для показанных частей есть условное изображение. Форма и масштаб рассчитаны для игры.','Proxy drawing available for each part. Forms and scale are design assumptions.'));
   return h+details(t('Решения по пути','Navigation rules'),s.decisions.map(x=>p(x.reason)).join(''))+
     details(t('Версии','Versions'),pair(t('Генератор','Generator'),w.version)+pair(t('Библиотека','Library'),w.lock.library.slice(0,12)));
 }
 return {searchEvidence,html:()=>u.tab==='places'?directory():u.tab==='check'?audit():object(s.entities[u.selected]),word};
}
return {describe};
})();
