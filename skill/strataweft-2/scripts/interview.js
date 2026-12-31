'use strict';
const {kind,check,clone,isText,own,at}=require('./core');
const {library}=require('./library');
const {suggest}=require('./selection');
const discovery=require('./discovery');
// Discovery aid, not a parser of canon. Every match is a proposal until an author accepts the structured account.
const horizons=[
 ['stone',/кремн|каменн\p{L}* век|stone age|knapping/iu],
 ['stores',/запас\p{L}* зерна|земледел|sedentary|grain farming/iu],
 ['copper',/медн\p{L}* век|добыва\p{L}* медь|copper age/iu],
 ['bronze',/бронз|bronze/i],['iron',/желез|iron age/i],
 ['works',/водовод|римск|акведук|roman|aqueduct/i],
 ['craft',/средневек|цехов|medieval|middle ages|feudal/i],
 ['print',/книгопечат|ренессанс|renaissance|printing press/i],
 ['industry',/паровы|завод|фабрик|машин|machin|industri|прогресс|steam/i],
 ['power',/электри|electric/i],['automatic',/автоматиз|робот|robot|automation/i],
 ['network',/вычисли|дата.центр|компьют|интернет|цифров|data cent|network|comput/i],
 ['orbit',/космос|орбит|orbit/i],['autonomy',/самовоспроизв|self.replicat/i],
 ['miracle',/телепорт|сверхтехн|teleport/i]
];
const uses=[
 ['store',/хранилищ|склад|амбар|storage|storehouse|warehouse|granary/i],['transport',/пристан|причал|port gate|harbou?r|landing pier/i],
 ['council',/совет|площад[ьи]|plaza|council|assembly court/i],['work',/кузниц|мастерск|forge\b|workshop/i],
 ['repair',/ремонт|repair|механизм|замена деталей/i],['science',/дата.центр|data cent|computing|обсерватор|research|лаборатори/i],
 ['burial',/кладбищ|склеп|могил|погост|crypt|grave|burial/i],['worship',/храм|монастыр|святилищ|temple|monaster|abbey|shrine/i],
 ['defence',/крепост|зам(ок|к[аеу])|оборон|осад|fortress|castle|defen/i],
 ['supply',/водосбор|источник|водоканал|aqueduct|reservoir|water supply/i],
 ['industry',/завод|фабрик|производств|factory|foundry|mill\b/i],
 ['trade',/рын(ок|ка)|базар|лавок|market|trading/i],['knowledge',/архив|летопис|школ|school|archive/i],
 ['housing',/жилой|жилищ|посёло|город|деревн|village|housing|dwell|town|city/i]
];
const terrain=[['ridge',/хребет|гребн|ridge/i],['cliff',/обрыв|утёс|cliff/i],['slope',/гора|горы|горе|склон|холм|hill|mountain/i],
 ['marsh',/болот|marsh/i],['bank',/берег|пристань|рек[аиуе]|river|shore/i],['island',/остров|island/i],['valley',/долин|valley/i]];
function propose(text,{language='ru',title,seed=37}={},L=library()){
 check(isText(text),'story','Сначала нужен рассказ / Begin with a story');
 const ru=language!=='en',tr=(a,b)=>ru?a:b;
 const cues=arr=>arr.flatMap(([id,regex])=>{
   const matches=[...text.matchAll(new RegExp(regex.source,regex.flags+'g'))];
   return matches.map(m=>({id,quote:m[0],offset:m.index}));
 }).sort((a,b)=>a.offset-b.offset);
 const findings={horizons:cues(horizons),places:cues(uses),land:cues(terrain),
   cavities:cues([['cave',/пещер|грот(?:а|ы|е|у|ом)?(?!\p{L})|\bcaves?\b|\bgrotto\b/iu]])};
 require('./passages').refine(text,findings);
 const war=/войн|катастроф|падени|разруш|регресс|откат|collapse|war\b|ruin|forgot/i.test(text);
 const focus=findings.places[0]?.id||'council';
 const region=findings.land[0]?.id||'valley';
 const detected=findings.horizons.filter((x,i,a)=>!i||x.id!==a[i-1].id).map(x=>x.id);
 const levels=detected.length?[...detected]:['craft'];
 if(war&&levels.length===1&&levels[0]!=='craft')levels.push('craft');
 const phases=levels.map((horizon,i)=>({id:'age'+(i+1),name:tr('Период ','Period ')+(i+1)+' · '+L.horizons[horizon][language],
   culture:'people',horizon,confidence:'proposal',event:i===levels.length-1&&war?tr('Проверить утрату связей и уцелевшие навыки.','Confirm lost networks and surviving skills.'):
   tr('Проверить распространение возможности.','Confirm regular access.')}));
 const programme=L.programs[focus];
 check(Number.isSafeInteger(seed),'seed','Нужно целое исходное значение / Use an integer seed');
 const source={schema:kind('story'),title:title||tr('Новый мир','New world'),language,seed,story:text,
   accounts:[{id:'story',kind:'proposal',text}],cultures:[{id:'people',name:tr('Местное сообщество','Local community'),
   motive:tr('Сохранять значимые места и доступ к ним.','Preserve meaningful places and access.')}],phases,
   sites:[{id:'origin',name:programme[language],region:tr('Первый край','First region'),height:0,terrain:region,
     purpose:tr('Показать, что сохранилось и кому доступно.','Reveal what survives and who has access.'),
     history:[{from:phases.at(-1).id,change:'found',purpose:focus,name:programme[language],confidence:'proposal'}]}],
   player:{start:'origin',jumps:1,dashes:0},rejected:[]};
 const kinds=[...new Set(findings.places.map(p=>p.id))];
 for(const [i,use] of kinds.entries()){
   const id=i===0?'origin':'place.'+use;
   const hint=findings.places.find(x=>x.id===use),land=findings.land.slice().sort((a,b)=>Math.abs(hint.offset-a.offset)-Math.abs(hint.offset-b.offset))[0];
   const p=L.programs[use],site={...clone(source.sites[0]),id,name:p[language],terrain:land?.id||region,
     purpose:tr(p.impact,'Make the function of '+p.en+' legible.'),history:[{name:p[language],from:phases.at(-1).id,change:'found',purpose:use,confidence:'proposal'}]};
   // A location introduced during a named period belongs there until the
   // author confirms a later change. Do not give an early site a later craft.
   if(!war&&findings.horizons.length){
     const seen=findings.horizons.filter(q=>q.offset<=hint.offset);
     const count=seen.filter((q,k)=>!k||q.id!==seen[k-1].id).length;
     if(count)site.history[0].from=phases[count-1].id;
   }
   site.height=({cliff:5,ridge:4,slope:3,island:0,bank:0,valley:1})[site.terrain]||0;
   source.sites[i]=site;
 }
 for(const cavity of findings.cavities){
   const nearest=findings.places.slice().sort((a,b)=>Math.abs(a.offset-cavity.offset)-Math.abs(b.offset-cavity.offset))[0];
   source.sites[Math.max(0,kinds.indexOf(nearest?.id))].cave=true;
 }
 if(war&&phases.length>1&&findings.horizons.length){
   const first=source.sites[0];
   const survivor={...first.history[0],change:'reuse',reason:tr('Предположение о сохранении основания после перелома.','Provisional survival of the foundations.')};
   first.history[0].from=phases[0].id;
   first.history.push(survivor);
 }
 discovery.interpret(source,findings,L);
 require('./reader').interpret(source,findings,L);
 return {schema:kind('draft'),source,findings,war,answers:{},note:tr('Ключевые слова дали гипотезы. Проверьте порядок и заполните source по ответам.','Keyword cues only. Review order and update source with the author.')};
}
function brief(s,draft=null,L=library(),answers={}){
 const ru=s.language!=='en',tr=(a,b)=>ru?a:b,issues=[],offers=[],open=!!draft&&!['agent','author'].includes(s.meaning?.readBy),topics=discovery.lensIndex(L);
 const ask=(id,lenses,message,why,options=[])=>{
   const response=draft?.answers?.[id]??answers[id];
   if(!isText(response)&&!(isText(response?.answer)&&isText(response?.applied))){
     const subset=topics.filter(t=>t.question===id);
     lenses=[...new Set([...lenses,...subset.map(t=>t.id)])];
     issues.push({id,lenses,message,why,options,aspects:[...new Set(subset.map(x=>x.aspect))],
       refs:[...new Set(lenses.flatMap(k=>L.lenses[k-1].evidence))]});
   }
 };
 require('./decisions').ask(s,ask);
 const acts=s.sites.flatMap(z=>z.history);
 const topic=/боже|бог[ау ]|свят|дар\b|религ|чудо|чудес|магич|worship|miracle|god\b|sacred/i.test(s.story);
 const unknownBelief=!acts.some(a=>a.belief);
 const myth=(s.accounts||[]).some(a=>a.kind==='legend');
 if(open&&!(s.accounts||[]).some(a=>a.kind==='fact'||a.kind==='decision')){
   ask('truth',[37,38,40,48],tr('Что произошло на самом деле, что считают правдой жители и что оставить неизвестным?',
     'What is true, believed locally or unknown?'),tr('Отделяет причины от знаков, которые игрок истолкует сам.','Separates causes from visible clues.'));
 }
 if(open&&s.phases.some(p=>p.confidence==='proposal')){
   ask('periods',[2,3,5,6],tr('В каком порядке менялись возможности и кто ими владеет теперь?','Which capabilities changed, in what order, and for whom?'),
    tr('Периоды могут вернуться к прежним навыкам. Даты допустимо не знать.','A later society can reuse an earlier profile without invented dates.'),
    s.phases.map(p=>L.horizons[p.horizon][s.language]));
 }
 if(open&&draft?.war&&!acts.some(h=>h.change!=='found'&&h.confidence!=='proposal'))ask('strata',[9,17,79,80,81,84],
    tr('Что осталось на том же месте после перелома?','What survives on the same site after the rupture?'),
    tr('Меняет число доступных ярусов и места следов.','Changes surviving levels and their access.'),
    ru?['Старый фундамент','Засыпанный объём','Расчищено до скалы','Действующая часть старой системы']:['Footing','Infill','Cleared rock','Working relic']);
 if(unknownBelief){
   const alt=topic||myth?[
    ['myth.forgotten-makers','rite.holy-week',tr('Общий путь памяти','Collective remembrance'),tr('Нужны носители обряда и причина вести людей между местами.','Needs participants and stops.')],
    ['myth.wet-witnesses','rite.unattended',tr('Бытовой рассказ и разные свидетельства','Local story with disputed evidence'),tr('Оставить след, без обязательного публичного святилища.','Keep evidence without requiring a sanctuary.')]]:
    [['myth.divided-year','rite.thanks',tr('Сезонная благодарность','Seasonal thanksgiving'),tr('Только если урожай или сезон важен для рассказа.','Only when a seasonal cycle matters.')]];
   alt.push(['soc.community-copies','rite.affirmation',tr('Гражданская память без культа','Civic memory without worship'),tr('Знак общего дела и место сверки.','A shared mark and a place to check it.')]);
   offers.push({kind:'belief',candidates:alt.map(([story,rite,name,limit])=>({story,rite,name,limit}))});
   if(open&&(topic||myth||acts.some(a=>a.purpose==='worship')))ask('belief',[43,45,46,48],tr('Кто хранит память и нужен ли общий обряд?','Who keeps the memory, and is a shared ritual needed?'),
     tr('Легенда не устанавливает веру автоматически.','A tale alone does not establish worship.'),alt.map(x=>x[2]));
 }
 if(open&&!s.machine&&!s.knowledge?.length&&(acts.some(h=>h.purpose==='repair')||draft.war&&(topic||draft.findings?.horizons?.some(x=>['industry','network','automatic','power','autonomy','miracle'].includes(x.id)))))
   ask('skills',[9,10,19,20,22,23],tr('Кто может войти, включить, объяснить, чинить, изготовить и передать знание? Кто это разрешает?',
     'Who may enter, operate, explain, repair, manufacture and teach? Who authorizes it?'),
     tr('Отделяет живой аппарат от права пользоваться им.','Separates a working device from rights.'));
 if(open&&acts.some(a=>!a.patron&&a.confidence==='proposal'))
   ask('patron',[25,29,31,35,72],tr('Кому принадлежит место и ради чего его содержат?','Who maintains the place and why?'),
     tr('Влияет на масштаб, доступ и причину сохранности.','Determines investment, access and upkeep.'));
 if(open&&!s.journey&&(s.sites.length===1||draft.source.links===undefined))ask('journey',[55,57,61,66,70],tr('Какое место видит герой первым, куда нужно попасть и по каким препятствиям он узнаёт местность?',
    'Where does the journey start, where does it lead and which obstacle matters?'),tr('Можно оставить один участок или выбрать связанные зоны.','Choose a single site or linked districts.'));
 if(open&&!s.exploration?.abilities)ask('movement',[55,57,66],
    tr('Что герой умеет сразу, чему может научиться и какие умения нужны для завершения?',
      'Which moves are available at the start, learnable later, or required for completion?'),
    tr('Для новых умений можно закрепить место получения. Остальное предложит генератор.',
      'You may pin acquisition sites. The planner proposes the rest.'),
    [tr('Обычные движения','Basic movement'),...require('./route-planner').skills.map(id=>L.topology.traits['skill.'+id][s.language])]);
 if(open&&!s.exploration?.facts)ask('passages',[55,61,66,70],
   tr('Какие рубежи нельзя обойти по сюжету, какие проходы могут исчезнуть и что позволяет вернуться?',
      'Which boundaries are essential to the plot, which passages can be lost, and what permits the return?'),
   tr('Проверьте права доступа, уцелевшие опоры и действующие механизмы. Две эпохи сами по себе не дают перехода во времени.',
      'Confirm rights, surviving supports and working mechanisms. Two periods alone do not imply time travel.'));
 if(open)discovery.follow(s,draft,L,ask);
 for(const p of s.phases){
   const h=L.horizons[p.horizon];
   check(h,p.id,'Профиль не найден / Unknown horizon');
   offers.push({kind:'horizon',for:p.id,id:h.id,why:h.requires,limit:h.limit,impact:h.effect,evidence:h.evidence});
 }
 if(s.meaning&&s.sites.some(z=>z.history.some(h=>!h.reading)))s=require('./intent').complete(s,L).source;
 const {stateAt,checkStory}=require('./contract'),db=checkStory(s,L);
 for(const z of s.sites)for(const h of z.history){
   const era=db.phases[h.from];
   let candidates,excluded=[],ties=[];
   try{
     const r=stateAt(s,db,z,db.order[h.from],L),q=r.selection;
     candidates=[q.selected,...q.alternatives];excluded=q.rejected.slice(0,3);ties=q.ties;
   }catch(e){
     if(!(e instanceof require('./core').Conflict))throw e;
     const rows=suggest(z,{...h,seed:s.seed,previous:h!==z.history[0],horizon:h.horizon||era?.horizon},L);
     candidates=rows.filter(x=>!x.blocked.length).slice(0,4);excluded=rows.filter(x=>x.blocked.length).slice(0,3);
   }
   offers.push({kind:'places',for:z.id,from:h.from,candidates,excluded,ties});
   if(open&&h.confidence==='proposal'&&!h.type&&!h.prefer&&(ties.length>1||candidates[0]?.reduction||!candidates.length)){
     const possible=[...new Set(candidates.flatMap(a=>a.jobs))].filter(k=>!(h.activities||[]).includes(k));
     const options=possible.map(k=>tr(L.jobs[k],k));
     const reduction=candidates[0]?.reduction;
     const prompt=tr('Что здесь делают в первую очередь?','What happens here most often?');
     if(reduction)options.unshift(reduction[s.language]);
     options.push(tr('Оставить выбор по сохранённому зерну','Use the saved seed'));
     const id='use.'+z.id+'.'+h.from;
     ask(id,[13,18,61,62,63,64,66],z.name+' · '+era.name+' — '+prompt,
       reduction?tr('Запрос доступен только с потерей части функции.','Only a reduced function is available.'):
        tr('Разные занятия меняют устройство и связи помещений.','Different activities change how the rooms connect.'),options);
     const question=issues.find(q=>q.id===id);
     if(question)question.choices=possible.map(k=>({activity:k,label:tr(L.jobs[k],k),candidates:candidates.filter(a=>a.jobs.includes(k)).map(a=>a.id)}));
   }
   if(open)offers.push({kind:'practices',for:z.id,from:h.from,activities:(h.activities||[]).map(key=>({key,name:tr(L.jobs[key],key)})),
     candidates:discovery.related(s,z,h,L),decisions:h.influences||[]});
 }
 return {questions:issues,offers,assumptions:(s.accounts||[]).filter(a=>['unknown','proposal','reconstruction'].includes(a.kind)),
   rejected:s.rejected||[],manual:s.overrides||{}};
}
module.exports={propose,brief};
