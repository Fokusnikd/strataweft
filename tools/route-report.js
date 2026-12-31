'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {library}=require('../skill/strataweft-2/scripts/library');
function bundle(artifact){
 const {version,corpus,cases,safety,conditions,traits}=artifact.topology||artifact;
 const L=library();
 assert.equal(corpus.library,L.lock.topology);assert.equal(cases.library,corpus.library);
 assert.equal(corpus.cards.length,132);assert.equal(cases.automatic,132);assert.equal(cases.negative,132);
 const pairs=new Map(cases.pairs.map(row=>[row.id,row]));
 const originals=new Map(L.topology.patterns.map(row=>[row.id,row]));
 const cards=corpus.cards.map(c=>{
   const r=originals.get(c.id),p=pairs.get(c.id);
   assert.ok(p&&r&&p.refusal.length&&p.before.geometry!==p.after.geometry);
   return {...c,pair:p,apply:r.apply,avoid:r.avoid,check:r.check,observations:r.observations};
 });
 return {version,groups:corpus.groups,terms:L.topology.vocabulary,concepts:L.topology.traits,conditions,traits,
   cards,safety,commands:cases.commands,snapshots:corpus.snapshots,families:cases.families,digest:cases.library,
   worlds:corpus.worlds.map(({id,label,group,summary,scenes,records,examples,legacy})=>({id,label,group,summary,
     scenes:scenes.map(({id,name,unsafe})=>({id,name,unsafe})),records,examples,legacy}))};
}
function ui(data){
 const $=id=>document.getElementById(id),txt=(id,v)=>{$(id).textContent=v},set=(id,v)=>{$(id).innerHTML=v};
 const esc=v=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
 const badge=s=>'<span class="chip">'+esc(s)+'</span>',tag=(el,s)=>'<'+el+'>'+esc(s)+'</'+el+'>';
 const fmt=(items,code)=>items.map(x=>code?tag('code',x):esc(x)).join(' · ');
 let group='all',language='ru',current='hub',state='all',family='all';
 const t=(ru,en)=>language==='ru'?ru:en;
 const tr=x=>x?.[language]||x?.ru||x?.en||'';
 const labels={network:['Связность','Topology'],return:['Возврат','Return'],fabric:['Сквозные пути','Built fabric'],
  vertical:['Ярусы','Verticality'],descent:['Спуски','Descent'],traversal:['Перемещение','Traversal'],sight:['Ориентиры','Wayfinding'],
  hidden:['Секреты','Secrets'],works:['Механизмы','Machinery'],alteration:['Изменение среды','Environment'],
  timing:['Время','Timing'],social:['Социальный доступ','Social access'],proof:['Свидетельства','Credentials'],
  tasks:['Задачи','Tasks'],worlds:['Слои мира','World layers']};
 const familyName=f=>t(...labels[f]);
 const term=k=>tr(data.concepts[k])||tr(data.terms[k])||k;
 const index=Object.fromEntries(data.worlds.map(w=>[w.group+'/'+w.id,w]));
 const groups=()=>({all:t('Все истории','All stories'),original:t('Исходные миры','Original worlds'),
     readings:t('Независимые','Independent'),showcase:t('Новые примеры','New examples')});
 const filters=()=>({all:t('Все приёмы','All techniques'),used:t('Проверены в мире','Verified in a world'),
    option:t('Подошли без выбора','Eligible only'),unseen:t('Только в испытаниях','Fixtures only')});
 const titles=()=>[t('Подошёл','Eligible'),t('Выбран','Selected'),t('Построен','Built'),t('Проверен','Verified')];
 const steps=['applicable','selected','built','verified'];
 const visible=key=>group==='all'||index[key].group===group;
 const n=(r,key)=>r[key].filter(visible).length;
 function choices(id,options,v){
   set(id,Object.entries(options).map(([k,x])=>'<option value="'+esc(k)+'">'+esc(x)+'</option>').join(''));
   $(id).value=v;
 }
 function compare(){
   const w=index['original/cups'],ref=w.legacy.trials;
   txt('compare',t('Дорога двух чаш · сравнить с версией 2.2','The road of two bowls · compare with 2.2'));
   set('before','<div class="scroll"><table><thead><tr>'+[t('При закрытии другого пути','With the other route closed'),'2.2',data.version,t('Новый способ','New method')].map(x=>tag('th',x)).join('')+'</tr></thead><tbody>'+
    ref.map(r=>{
      const now=w.examples.find(c=>c.id===r.via),high=r.via==='bridge';
      return '<tr>'+[high?t('Верхняя переправа','Upper bridge'):t('Старое русло','Old channel'),r.distance.toFixed(2)+' H',now.distance.toFixed(2)+' H',
       high?t('Получить допуск','Obtain a pass'):t('Пройти служебный двор и опустить настил','Cross the service yard and lower the deck')].map(s=>tag('td',s)).join('')+'</tr>';
    }).join('')+'</tbody></table></div>'+tag('p',t(
    'В обоих случаях цель и возврат одинаковы. В 2.2 пересчитан первый путь к цели без необязательных находок. В обеих версиях нужно отвести воду. H равен росту героя.',
    'The same objective and return are required. The 2.2 route is recomputed without optional collections. Both versions require redirecting the water. H is one hero height.'))+
    tag('p',t('Сверены исходные история, объекты и геометрия всех '+data.snapshots+' срезов в 18 мирах. Новые проходы относятся к игровому настоящему.',
       'Compared the original story, objects and geometry of '+data.snapshots+' snapshots in 18 worlds. New passages belong to the playable present.')));
 }
 function detail(list){
   const c=list.find(x=>x.id===current);
   if(!c){set('detail',tag('p',t('Нет совпадений. Измените фильтр.','No matches. Change a filter.')));return}
   const p=c.pair;
   const fact=k=>badge(term(k));
   const count=titles().map((name,i)=>esc(name+' · '+n(c,steps[i]))).join(' &nbsp; ');
   const head='<div class="kicker">'+esc(familyName(c.family))+'　/　'+esc(c.id)+'</div>'+tag('h2',tr(c.title))+tag('p',tr(c.apply))+'<small>'+count+'</small>';
   const active=c.applicable.filter(visible).map(key=>{
     const w=index[key],parts=w.records.filter(a=>a.id===c.id);
     const items=parts.map(part=>{
       const site=w.scenes.find(s=>s.id===part.site)?.name||part.site;
       const text=part.proof?t('проверен','verified'):part.status==='fit'?t('отклонён при размещении','failed fit'):t('другой вариант','alternative');
       return '<div>'+badge(site)+esc(' '+text)+(part.proof?'<small>'+fmt([part.object,part.proof],true)+'</small>':'')+'</div>';
     }).join('');
     return '<div class="box"><strong>'+esc(w.label)+'</strong>'+items+'</div>';
   }).join('');
   let out=head+tag('h3',t('Где применим','Where it fits'))+(active||tag('p',t('В этой группе нет совместимой истории.','No compatible story in this group.')));
   const pos=p.before,neg=p.after;
   out+=tag('h3',t('Отдельное испытание','Targeted test'))+'<div class="box">'+tag('small',t('Исходные факты','Input facts'))+
      tag('p',p.story)+p.traits.map(fact).join('')+
      tag('p',t('Переходов ','Crossings ')+pos.crossings+' · '+t('действий ','actions ')+pos.uses+' · '+t('опор и преград ','physical parts ')+pos.solids)+
      tag('small',t('Воспроизведено команд ','Replayed commands ')+p.commands+' · '+t('состояний ','states ')+p.states)+'</div>';
   if(p.sight){
     const v=p.sight;
     out+='<div class="box">'+tag('small',t('Кадры без разметки','Unmarked views')+' · '+v.width+' × '+v.height)+
       tag('p',t('Точек наблюдения ','Viewpoints ')+v.samples.length+' · '+t('видимых сигналов ','visible indicators ')+v.samples.filter(s=>s.visible).length)+
       tag('small',t('Пиксели знака в центре кадра','Indicator pixels near screen centre')+' · '+v.samples.map(s=>(s.before==null?'':s.before+' → ')+s.pixels).join(' / '))+
       (v.sound?tag('p',t('Расчётная слышимость на подходе и за стеной','Modelled audibility on approach and behind the wall')+' · '+v.sound.volume+' → '+v.sound.behind):'')+'</div>';
   }
   const replacement=p.replacement?tr(data.cards.find(o=>o.id===p.replacement)?.title)||p.replacement:t('без замены','none');
   out+='<div class="box amber">'+tag('small',t('Изменено одно условие','Single changed condition'))+
     tag('p',t('Исключено · ','Removed · ')+term(p.removed))+tag('p',t('Не хватает · ','Missing · ')+p.refusal.map(term).join(' · '))+
     tag('p',t('Замена · ','Replacement · ')+replacement)+tag('small',t('Переходов ','Crossings ')+neg.crossings+' · '+t('действий ','actions ')+neg.uses+' · '+
       t('опор и преград ','physical parts ')+neg.solids)+'</div>';
   out+=tag('h3',t('Критерий проверки','Acceptance test'))+tag('p',tr(c.check))+tag('p',tr(c.avoid))+
     '<details><summary>'+esc(t('Сверить измерения','Inspect evidence'))+'</summary>'+
     tag('p',t('Идентификаторы исходных наблюдений','Source observation IDs'))+fmt(c.observations,true)+tag('p',t('Движения и действия','Movements and actions'))+fmt(p.modes,true)+
     tag('p',t('Отпечатки двух геометрий и доступных действий','Two digests of spatial and logical effects'))+
     tag('code',pos.geometry)+tag('p','↓')+tag('code',neg.geometry)+'</details>';
   set('detail',out);$('detail').scrollTop=0;
 }
 function draw(){
   const source=data.groups[group],query=$('query').value.toLocaleLowerCase().trim();
   const rows=data.cards.filter(c=>(family==='all'||family===c.family)&&
    (state==='all'||state==='used'&&n(c,'verified')||state==='option'&&n(c,'applicable')&&!n(c,'verified')||
       state==='unseen'&&!n(c,'applicable'))&&
    (!query||[c.id,c.family,c.title.ru,c.title.en,c.pair.story,c.pair.removed,...c.pair.traits.map(term),
       ...c.applicable.filter(visible).map(k=>index[k].label)].join(' ').toLocaleLowerCase().includes(query)));
   if(!rows.some(c=>c.id===current))current=rows[0]?.id;
   set('groups',Object.entries(groups()).map(([k,v])=>'<button data-group="'+k+'" aria-pressed="'+(group===k)+'">'+esc(v+' · '+data.groups[k].stories)+'</button>').join(''));
   const stat=(n,s)=>'<div>'+tag('b',n)+tag('span',s)+'</div>';
   set('stats',stat(source.verified+' / '+data.cards.length,t('разных приёмов в группе','distinct techniques in this group'))+
     stat(source.areas,t('участков с двумя подходами','areas with two approaches'))+
     stat(source.applications,t('применений на участках','applications across sites'))+
     stat(data.casesCount||data.cards.length,t('отдельных пар испытаний','separate paired tests')));
   txt('count',t('Показано ','Showing ')+rows.length+' · '+t('Числа в столбцах показывают количество историй.','Columns count stories, once per technique.'));
   set('head','<tr>'+[t('Приём','Technique'),...titles()].map(x=>tag('th',x)).join('')+'</tr>');
   set('list',rows.map(c=>'<tr data-id="'+esc(c.id)+'" class="'+(current===c.id?'on':'')+'"><td><button type="button" class="pick" aria-pressed="'+(current===c.id)+'">'+esc(tr(c.title))+'</button>'+
        tag('small',familyName(c.family))+'</td>'+steps.map(k=>'<td>'+(n(c,k)||'<em>–</em>')+'</td>').join('')+'</tr>').join(''));
   detail(rows);
 }
 function translate(){
   document.documentElement.lang=language;txt('lang',t('EN','RU'));txt('version',data.version);
   const title=t('Приёмы в действии','Techniques in use');txt('title',title);document.title='Strataweft · '+title;
   txt('intro',t('Выберите историю или приём. Сравните решение генератора с результатом после удаления одного факта.',
     'Find a story or technique. Compare the generated solution with one fact removed.'));
   $('query').placeholder=t('Приём, факт или мир','Technique, fact or world');
   $('query').setAttribute('aria-label',$('query').placeholder);
   $('family').setAttribute('aria-label',t('Семейство','Family'));$('state').setAttribute('aria-label',t('Результат','Result'));
   choices('family',{all:t('Все семейства','All families'),...Object.fromEntries(Object.keys(labels).map(k=>[k,familyName(k)]))},family);
   choices('state',filters(),state);
   compare();
   set('limits',tag('p',t('Границы проверки. В общем списке собраны исходные проекты, сохранённые разборы независимых историй и четыре новые демонстрации. Контрольные пары проверяют каждую карточку отдельно и не входят в число историй.',
     'Scope. The corpus combines the original projects, frozen readings of independent prompts and four new demonstrations. Per-card paired tests are counted separately.'))+
     tag('p',t('Зачтено '+data.commands+' команд в положительных испытаниях. Физику проверяли на конечном наборе траекторий. Видимость проверяли лучами без подписей. Частоту применения в новых историях эти испытания не предсказывают.',
       data.commands+' commands replayed in positive tests. Physics uses finite trajectories. Visibility uses sightlines without labels. These tests do not estimate frequency in new stories.'))+
     tag('p',t('Семейств ','Families ')+data.families+' · '+t('условий ','conditions ')+data.conditions+' · '+t('признаков ','traits ')+data.traits)+tag('code',data.digest));
   draw();
 }
 $('groups').onclick=e=>{const b=e.target.closest('button');if(b){group=b.dataset.group;$('table').scrollTop=0;draw()}};
 $('lang').onclick=()=>{language=language==='ru'?'en':'ru';translate()};
 $('query').oninput=()=>{$('table').scrollTop=0;draw()};
 $('family').onchange=e=>{family=e.target.value;$('table').scrollTop=0;draw()};
 $('state').onchange=e=>{state=e.target.value;$('table').scrollTop=0;draw()};
 $('list').onclick=e=>{
   const r=e.target.closest('tr');if(!r)return;
   current=r.dataset.id;
   for(const row of $('list').children){
     const on=row.dataset.id===current;row.classList.toggle('on',on);
     row.querySelector('button').setAttribute('aria-pressed',String(on));
   }
   detail(data.cards);
   if(window.innerWidth<836)$('detail').scrollIntoView({block:'start'});
 };
 translate();
}
function html(artifact){
 const safe=JSON.stringify(bundle(artifact)).replace(/</g,'\\u003c');
 return fs.readFileSync(path.join(__dirname,'route-report.html'),'utf8').replace('/*DATA*/',()=>`(${ui.toString()})(${safe});`);
}
if(require.main===module){
 const [source,target]=process.argv.slice(2);
 if(!source||!target)throw Error('node tools/route-report.js AUDIT.json NEW.html');
 fs.writeFileSync(target,html(JSON.parse(fs.readFileSync(source,'utf8'))),{flag:'wx'});
 console.log(path.resolve(target));
}
module.exports={bundle,html};
