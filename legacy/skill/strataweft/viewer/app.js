(()=>{
'use strict';
const $=id=>document.getElementById(id),all=q=>Array.from(document.querySelectorAll(q));
const demos=Object.fromEntries(Object.entries(JSON.parse($('sources').textContent)).map(([k,d])=>[k,JSON.parse(d)]));
let lang='ru';
const t=(ru,en)=>lang==='ru'?ru:en;
const esc=x=>String(x??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const icons={
 folder:'M2 19V5h8l2 3h10v3M2 19h17l3-8H5Z',cube:'M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5M12 12v10M8 5l9 5',
 down:'m6 9 6 6 6-6',next:'m9 6 6 6-6 6',back:'m15 6-6 6 6 6',help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2M12 17h.01',
 download:'M12 2v13m-5-5 5 5 5-5M4 15v5h16v-5',home:'m2 11 10-9 10 9M5 9v12h5v-7h4v7h5V9',
 layers:'m2 7 10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5',pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
 target:'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM12 1v5m0 12v5M1 12h5m12 0h5M12 12h.1',plus:'M4 12h16M12 4v16',minus:'M4 12h16',
 fit:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',panel:'M2 4h20v16H2ZM14 4v16',x:'M5 5l14 14M19 5 5 19',
 map:'M2 5 9 2l6 3 7-3v17l-7 3-6-3-7 3ZM9 2v17M15 5v17',plane:'M2 11 22 2l-9 20-3-9ZM10 13 22 2',
 person:'M15 4a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM5 13l2-4 5-1 3 4 4 1M12 8l-2 7 5 2 1 5M10 15l-2 4-4 3',
 sliders:'M3 6h3m4 0h11M3 12h12m4 0h2M3 18h5m4 0h9M6 4h4v4H6ZM15 10h4v4h-4ZM8 16h4v4H8Z',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 route:'M3 6h13q7 0 5 5-1 2-5 2H8q-5 0-5 4t6 3h12M18 17l3 3-3 3',
 room:'M4 21V4h16v17M7 21V1l10 3v17ZM13 12h.1',water:'M2 8q3-4 7 0t7 0q4-4 6 0M2 14q3-4 7 0t7 0q4-4 6 0M2 20q3-4 7 0t7 0q4-4 6 0'};
const ico=(id,n=17)=>`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[id]||icons.cube}"/></svg>`;
const dict={world:['Мир','World'],open:['Открыть','Open'],export:['Экспорт','Export'],roof:['Без крыш','Cutaway'],orbit:['Обзор','Overview'],fly:['Полёт','Fly'],walk:['Прогулка','Walk'],info:['Объекты','Explore'],state:['Состояния','States'],look:['Облик','Style'],
 home:['Весь мир','World'],tags:['Названия зон','Zone labels'],points:['Игровые точки','Markers'],fit:['Показать выбор','Fit selection'],plus:['Приблизить','Zoom in'],minus:['Отдалить','Zoom out'],help:['Управление','Controls']};
for(const el of all('[data-icon]'))el.innerHTML=ico(el.dataset.icon,18);
const tr=k=>dict[k]?t(...dict[k]):k;
const fresh=()=>({schema:'strataweft.look/1',light:'warm',eras:{},variants:{},types:{},instances:{}});
let doc,g,r,w,game,mesh,rawSource,profile=fresh(),current='procession',selected='',tab='info',zoneId='',floor='',mode='orbit',cut=false,tags=true,points=false;
let cam={},walker,drag,stamp=0,pending=false,query='',messageTimer,frame=0,profileScope='variants';
const down=new Set(),render=Draw3D.raster($('view')),{clamp,lerp,point}=Spatial;
const $side=$('side'),view=$('view'),stage=$('stage');
const rules=JSON.parse($('rules').textContent);
const keys=(o)=>Object.keys(o).sort(),of=type=>keys(r).filter(k=>k.startsWith(type+':'));
const label=s=>{const p=String(s||'').split(' / ');return lang==='ru'?p.at(-1):p[0]};
const N=x=>Number(x.toFixed(2)),dim=p=>p?.map(N).join(' × ')+' H';
function msg(txt){$('toast').textContent=txt;$('toast').hidden=false;clearTimeout(messageTimer);messageTimer=setTimeout(()=>$('toast').hidden=true,4300)}
function langUI(){
 document.documentElement.lang=lang;$('lang').textContent=t('EN','RU');
 for(const el of all('[data-i]'))el.textContent=tr(el.dataset.i);
 for(const el of all('button[id]'))if(dict[el.id])el.title=tr(el.id);
 $('world').innerHTML=Object.entries(demos).map(([k,d])=>`<option value="${k}">${esc(d.world.title+(k==='procession'?' · 1.5':k==='procession16'?' · 1.6':({institute:t(' · Открытый институт',' · Open'),permit:t(' · По пропуску',' · Restricted'),systems:t(' · Технологии',' · Technology'),cups17:' · 1.7'}[k]||'')))}</option>`).join('')+
  (current==='file'?`<option value="file">${esc(w.title)}</option>`:'');
 $('world').value=current;document.title=w.title+' · Strataweft 3D';
}
const names={
 room:['Комната','Room'],level:['Ярус','Level'],zone:['Зона','Zone'],street:['Улица','Street'],court:['Двор','Court'],instance:['Предмет','Object'],point:['Игровая точка','Point'],connection:['Переход','Link'],structure:['Сооружение','Structure'],action:['Действие','Action'],effect:['Событие','Event'],facade:['Фасад','Facade'],annotation:['Деталь','Detail'],wall:['Стена','Wall'],roof:['Крыша','Roof'],lintel:['Перемычка','Lintel'],approach:['Подход','Approach'],entrance:['Вход','Entrance'],floor:['Пол','Floor'],variant:['Образец','Variant'],type:['Тип','Type']};
const term=k=>names[k]?t(...names[k]):k;
const kind=id=>g.parts[id]?.role&&id.includes('#')?g.parts[id].role:id.split(':')[0];
const owner=id=>g.parts[id]?.owner||id;
function atZone(id){
 const k=owner(id);
 if(id.startsWith('part:'))return atZone(id.slice(5).split('/')[0]);
 if(g.finds?.[id])return g.finds[id].zone;
 if(['rule','story','variant','world','track','region'].includes(kind(id)))return '';
 return r[k]?.zone||g.parts[id]?.zone||g.edges[k]?.zone||g.markers[k]?.zone||r[k]?.parent?.split(':')[1]||'';
}
function title(id){
 if(!id)return w.title;
 const a=r[id],edge=g.edges[id],k=kind(id);
 if(k==='find')return g.finds[id].name;
 if(k==='story'){const v=w.events[id.slice(6)];return v.year+' · '+v.name}
 if(k==='rule')return doc.design.rules[id.slice(5)].label;
 if(k==='part')return word(id.split('/').at(-1))+' · '+title(id.slice(5).split('/')[0]);
 if(k==='level')return term(k)+' · '+a.floorH+' H · '+w.zones[a.zone].name;
 if(k==='land')return w.zones[id.slice(5)]?.name||term('zone');
 if(k==='variant')return label(r[a.typeRef]?.label||r[a.typeRef]?.name||a.typeRef)+' · '+word(a.properties.material||a.sample);
 if(k==='track')return doc.design.crossing.name;
 if(id.includes('#'))return term(k)+' · '+title(owner(id));
 if(k==='point')return w.objects[id.slice(6)].name;
 if(k==='action')return a.rule.verb;
 if(k==='effect')return w.events[a.event].name;
 if(k==='street'||k==='court')return term(k)+' · '+w.zones[a.zone].name;
 if(k==='instance'){
  const v=r[a.variant];
  const extra=a.history?.some(v=>v.part==='door')?t('с новой дверцей','repaired door'):
    a.local.condition==='damaged'?t('повреждение','damaged'):v.sample;
  return label(a.name)+(extra?' · '+extra:'');
 }
 if(edge){
  if(a.source==='route')return w.routes[id.slice(17)]?.name||edge.kind;
  return title(edge.a)+' → '+title(edge.b);
 }
 return label(a?.name||a?.label||id);
}
const el=(s,body)=>`<${s}>${esc(body)}</${s}>`,heading=v=>el('h3',v),para=x=>x?el('p',x):'';
const field=(label,value)=>value!=null&&value!==''?`<div class="pair"><span>${esc(label)}</span><span>${esc(value)}</span></div>`:'';
const json=(text,o)=>`<details><summary>${esc(text)}</summary><pre>${esc(JSON.stringify(o,null,2))}</pre></details>`;
const header=(a,b)=>`<div class="eyebrow">${esc(a)}</div><h1>${esc(b)}</h1>`;
const action=(key,text,icon='target',cls='outline wide')=>`<button class="${cls}" data-act="${esc(key)}">${ico(icon)}${esc(text)}</button>`;
function link(id,note='',text=null){
 const a=g.zones[r[id]?.zone],zone=kind(id)==='zone';
 const icon=({point:'pin',action:'sliders',connection:'route',room:'room',effect:'water',level:'layers'})[kind(id)]||'cube';
 return `<button class="line${zone?' zone':''}" data-id="${esc(id)}">${zone?'<b class="num">'+String(a.order+1).padStart(2,'0')+'</b>':ico(icon)}<span>${esc(text||title(id))}${note?el('small',note):''}</span>${ico('next',14)}</button>`;
}
function menu(k,list,chosen){
 return `<select data-set="${esc(k)}" aria-label="${esc(k)}">${list.map(([v,l])=>`<option value="${esc(v)}"${v===chosen?' selected':''}>${esc(l)}</option>`).join('')}</select>`;
}
const sw=(k,s,on)=>`<button role="switch" aria-checked="${Boolean(on)}" class="toggle ${on?'active':''}" data-change="${esc(k)}"><span>${esc(s)}</span><b></b></button>`;
/*CARDS*/
function infoHome(){
 const count=doc.counts;
 const parent=r[r['zone:'+w.start].parent];
 const summary=[[count.room,t('комнат','rooms')],[count.connection,t('связей','links')],[count.instance,t('предметов','objects')]];
 const zones=Object.entries(g.zones).map(([k,z])=>link(z.id,w.eras[w.sites[w.zones[k].site].era].name+'  ·  '+z.rooms.length+t(' комн.',' rooms'))).join('');
 const picks=[...of('instance').filter(i=>r[i].history.length||r[i].predecessor),...of('connection').filter(i=>r[i].kind==='bridge'),...of('effect'),...of('instance').filter(i=>r[i].authored),...of('point')];
 const report=g.problems.map(v=>link(v.id,v.reason==='unknown-type'?t('Неизвестная форма','Unknown shape')+' · '+v.type:v.reason)).join('')+(doc.notices||[]).map(para).join('');
 return header(t('Регион','Region'),parent.name)+para(w.myth)+
  '<div class="stats">'+summary.map(([n,s])=>'<div>'+el('b',n)+el('small',s)+'</div>').join('')+'</div>'+
  action('review',t('История и проверка мира','History and checks'),'layers')+heading(t('Зоны','Zones')+' · '+count.zone)+zones+heading(t('Осмотреть','Explore'))+
  [...new Set(picks)].slice(0,4).map(k=>link(k,term(kind(k)))).join('')+
  (report?'<hr>'+heading(t('На проверку','Review'))+report:'')+
  '<hr>'+para(w.premise)+json(t('Сведения о мире','World details'),{schema:doc.schema,catalog:doc.catalog,counts:doc.counts,check:doc.checks.planning});
}
function inspect(id){
 const k=owner(id),a=r[k],b=g.items[k]||g.parts[id]||g.spaces[k],type=kind(id),zone=atZone(id),z=w.zones[zone];
 const ref=a?.origin?.site||a?.site||r['structure:'+zone+'.'+a?.place]?.site||z?.site,site=w.sites[ref],origin=w.eras[a?.origin?.era||site?.era],culture=w.cultures[a?.origin?.culture||site?.builder];
 const e=g.edges[k],decision=r[a?.decision],v=r[a?.variant],o=w.objects[id.slice(6)],ef=type==='effect'?w.events[a.event]:null;
 let html=`<button class="back" data-act="root">${ico('back')} ${esc(w.title)}</button>`+
  header(term(type),title(id))+el('code',id)+para(a?.use||a?.purpose||a?.rule?.cue||a?.cue||a?.placement||ef?.cause||o?.hint||a?.evidence?.join?.(', '));
 if(b||e||g.markers[id]||z)html+=action('fit',t('Показать в сцене','Focus in scene'));
 if(type==='room'||type==='zone')html+=action('walk',t('Встать здесь','Stand here'),'person');
 if(type==='instance'){
  const condition=a.local.condition,mat=v.properties.material;
  const localized={intact:'Без повреждений',damaged:'Повреждение',worn:'Потёртости',frozen:'Замёрзший',repaired:'Ремонт',overgrown:'Заросший',flooded:'Затопление'};
  html+=heading(t('Образец','Prototype'))+el('code',a.variant)+field(t('Материал','Material'),t(mnames[mat]||mat,mat))+
   field(t('Состояние','Condition'),t(localized[condition]||condition,condition))+field(t('Форма','Shape'),v.shape)+
   para(a.history.map(c=>c.at+' · '+(c.reason||w.events[c.event]?.name)).join(' · '));
  if(a.local.parts)html+=json(t('Изменённые детали','Modified parts'),a.local.parts);
  const binding={...profile.types[v.typeRef],...profile.variants[a.variant],...profile.instances[id]};
  if(keys(binding).length)html+=field(t('Показано','Display override'),Object.values(binding).join(' · '));
  if(Object.keys(a.components).length)html+=json(t('Возможности','Components'),a.components);
  html+=action('look',t('Настроить облик','Edit appearance'),'sun');
 }
 if(e){
  html+=field(t('Тип','Type'),e.kind)+field(t('Ширина','Width'),e.width+' H')+
   field(t('Отметки','Landings'),e.path.length?N(e.path[0][2])+' → '+N(e.path.at(-1)[2])+' H':'—')+
   field(t('Доступ','Access'),game.open(k)?e.both?'↔':'→':t('Закрыто','Closed'))+
   para(a.cue)+link(e.a,t('Начало','From'))+link(e.b,t('Конец','To'));
  for(const key of ['needs','blocks','requires','unless','sets','clears','moves'])if(a[key].length)
   html+=field(key,a[key].map(f=>w.flags[f]?.name||r['action:'+e.zone+'.'+f]?.rule?.verb||f).join(' · '));
  html+=action('state',t('Проверить условия','Test conditions'),'sliders');
 }
 if(ef||type==='action')html+=para(ef?.effects||a.rule.effect)+action('state',t('Открыть состояния','Show states'),'sliders');
 if(type==='point')html+=para(o.spot)+para(o.action)+para(o.effect)+json(t('Игровая точка','Game point'),o);
 if(type==='zone')html+=para(z.purpose)+para(z.landmark)+para(z.state)+para(z.return_reason);
 html+=heading(t('Происхождение','Origin'))+field(t('Зона','Zone'),z?.name)+field(t('Место создания','Made at'),site?.name)+
  field(t('Эпоха','Era'),origin?.name)+field(t('Культура','Culture'),culture?.name)+field(t('Год','Year'),site?.year)+
  field(t('Размер','Size'),b?.s&&dim(b.s))+field('XYZ',b?.p&&dim(b.p))+field(t('Правило','Rule'),b?.rule||e?.rule||g.markers[k]?.rule||a?.template)+
  field(t('Источник','Source'),id.includes('#')||e||g.markers[k]?.rule==='room-hint'?t('Расчёт Strataweft','Derived by Strataweft'):t('Снимок мира','Saved snapshot'));
 if(type==='zone'){
  html+=heading(t('Внутри зоны','Within zone'));
  html+=[...of('structure').filter(i=>r[i].zone===zone),'street:'+zone,'court:'+zone,...g.zones[zone].rooms].map(x=>link(x)).join('');
 }else if(type==='instance'){
  html+=heading(t('Размещён в','Placed in'))+link(b.owner);
  const same=of('instance').filter(q=>q!==k&&r[q].variant===a.variant);
  if(same.length)html+=heading(t('Тот же образец','Same design'))+same.map(q=>link(q,w.zones[r[q].zone].name)).join('');
 }else if(type==='room'||type==='court'||type==='street'){
 const members=[...keys(g.items).filter(q=>g.items[q].owner===k),...keys(g.markers).filter(q=>g.markers[q].owner===k),...keys(g.edges).filter(q=>[g.edges[q].a,g.edges[q].b].includes(k)),...of('annotation').filter(q=>r[q].parent===k)];
  html+=heading(t('Предметы и связи','Items and links'))+members.map(q=>link(q)).join('');
 }else if(id.includes('#'))html+=link(k);
 for(const problem of g.problems.filter(p=>p.id===id))html+=json(t('Проверить','Check'),problem);
 if(decision)html+=json(t('Почему выбраны свойства','Property sources'),decision);
 if(doc.knowledge?.rules||doc.catalog.rules===demos.procession.catalog.rules){
  const book=doc.knowledge?.rules?{...doc.knowledge.rules,...doc.knowledge.profiles}:rules;
  const ids=new Set([a?.template,...(a?.precedents||[]),'program.'+a?.form]);
  if(v)ids.add(v.typeRef.replace(':','.'));
  for(const [name,choice] of Object.entries(decision?.why||{})){
   ids.add('property.'+name);
   for(const part of String(choice.via).split('/'))if(part.startsWith('preset.'))ids.add(part);
   for(const key of choice.rules||[])ids.add(key);
  }
  const related=[...ids].filter(v=>Object.hasOwn(book,v));
  if(related.length)html+=json(t('Связанные правила','Related rules'),Object.fromEntries(related.map(id=>[id,book[id]])));
 }
 return html+json(t('Данные объекта','Record'),{...a,spatial:b||e||g.markers[id],variantData:v})+
  (site?json(t('История места','Site history'),{...site,events:site.events?.map(k=>w.events[k])}):'');
}
function statePanel(){
 let s=header(t('Проверка','Preview'),t('Состояния мира','World states'))+para(t('Изменения действуют до сброса или открытия другого мира.','Changes last until reset or loading another world.'));
 if(of('action').length)s+=heading(t('Действия','Controls'));
 for(const k of of('action')){
  const a=r[k];
  s+=sw(k,title(k),game.local.has(k))+para(a.rule.effect)+link(a.parent,w.zones[atZone(k)].name);
 }
 if(keys(w.flags).length)s+=heading(t('Условия','Flags'));
 for(const k of keys(w.flags))s+=sw(k,w.flags[k].name,game.flags.has(k));
 s+=action('reset',t('Сбросить состояния','Reset states'),'sliders')+heading(t('Переходы','Connections'));
 for(const e of Object.values(g.edges)){
  const a=r[e.id];
  if(a.source!=='route'&&!(a.requires.length||a.needs.length||a.blocks.length||a.unless.length))continue;
  s+=link(e.id,(game.open(e.id)?t('Открыто','Open'):t('Закрыто','Closed'))+' · '+e.kind);
  if(e.mode==='transfer'||e.mode==='action'||a.sets.length||a.clears.length){
   if(game.open(e.id))s+=action('use:'+e.id,t('Применить','Apply')+' · '+title(e.id),'route');
   if(e.both&&game.open(e.id,true))s+=action('rev:'+e.id,t('Обратно','Reverse')+' · '+title(e.id),'back');
  }
 }
 return s;
}
const mnames={stone:'Камень',iron:'Железо',timber:'Дерево',ceramic:'Керамика',bronze:'Бронза',basalt:'Базальт',limestone:'Известняк',glass:'Стекло',reed:'Тростник',clay:'Глина',brick:'Кирпич'};
function lookPanel(){
 let s=header(t('Визуальный профиль','Visual profile'),t('Облик мира','World style'))+para(t('Настройки сохраняются в отдельном файле.','Save these settings as a separate file.'));
 s+=heading(t('Освещение','Lighting'))+menu('light',[['warm',t('Золотой час','Golden hour')],['sun',t('Полдень','Noon')],['moon',t('Лунный свет','Moonlight')]],profile.light);
 s+=heading(t('Стили эпох','Era styles'));
 for(const k of keys(w.eras))s+=el('small',w.eras[k].name)+menu('era:'+k,[['',t('Из мира','From world')],['medieval',t('Средневековье','Medieval')],['renaissance',t('Ренессанс','Renaissance')],['technological',t('Технологический','Technological')],['ruin',t('Руины','Ruins')]],profile.eras[k]||'');
 const inst=of('instance');
 if(inst.length){
  const i=g.items[selected]?selected:inst[0],v=r[i].variant;
  s+=heading(t('Объекты','Objects'))+menu('item',inst.map(k=>[k,title(k)+' · '+k.slice(9)]),i);
  s+=menu('scope',[['variants',t('Весь образец','Shared variant')],['instances',t('Только этот предмет','This instance')],['types',t('Все предметы типа','All of this type')]],profileScope);
  const id=profileScope==='instances'?i:profileScope==='variants'?v:r[v].typeRef;
  const a=profile[profileScope][id]||{};
  s+=el('code',id)+para(t('Затронуто предметов','Matching items')+' · '+inst.filter(k=>[k,r[k].variant,r[r[k].variant].typeRef].includes(id)).length);
  s+=el('small',t('Материал','Material'))+menu('material',[['',t('Исходный','Original')],...keys(Atelier.materials).map(k=>[k,t(mnames[k],k)])],a.material||'');
  s+=el('small',t('Форма в исходных габаритах','Shape in original bounds'))+menu('shape',[['',t('Исходная','Original')],...of('type').map(k=>[k.slice(5),title(k)])],a.shape||'');
 }
 return s+action('save',t('Сохранить профиль','Save profile'),'download')+action('import',t('Загрузить профиль','Load profile'),'folder')+action('resetStyle',t('Вернуть исходный вид','Reset style'),'back');
}
function panel(keep=false){
 const scroll=keep?$side.scrollTop:0;
 for(const el of all('[data-tab]'))el.classList.toggle('active',tab===el.dataset.tab);
 $('knowledge').textContent=player?t('Автор','Author'):tr('knowledge');
 $('compare').hidden=player||mode==='walk'||!['procession','procession16','institute','permit','systems','cups17'].includes(current);
 if(player){$side.innerHTML='';lastPrompt='';$('health').textContent=tr('knowledge');actionPrompt();return}
 if(tab==='info'){
  const z=zoneId||atZone(selected);
  const levels=of('level').filter(k=>r[k].zone===z);
  $side.innerHTML=`<input type="search" placeholder="${t('Найти объект или ID','Find object or ID')}" id="search" autocomplete="off"><div id="hits"></div><div id="details">${review?filterMenu():''}${!review&&levels.length>1?menu('floor',[['',t('Все ярусы','All floors')],...levels.map(k=>[k,r[k].level+' · '+r[k].floorH+' H'])],floor):''}${review?dossier(selected):selected?inspect(selected):infoHome()}</div>`;
  $('search').oninput=()=>{
   query=$('search').value.trim().toLowerCase();$('details').hidden=!!query;
   if(!query){$('hits').innerHTML='';return}
   const results=[...keys(r),...keys(g.finds||{})].filter(k=>/^(find|variant|level|region|instance|connection|street|room|zone|action|point|structure|court|effect|annotation|facade):/.test(k)&&
     [k,title(k),r[k]?.variant,r[k]?.name,g.finds?.[k]?.hint].join(' ').toLowerCase().includes(query));
   $('hits').innerHTML=results.slice(0,150).map(k=>link(k,k)).join('')||para(t('Совпадений нет','No matches'));
  };
 }else $side.innerHTML=tab==='state'?statePanel():lookPanel();
 $side.scrollTop=scroll;
 $('health').className=comparison.errors.length?'alert':'';
 $('health').textContent=comparison.errors.length?'● '+t('На проверку','Review')+' · '+comparison.errors.length:'● '+t('Локально  /  Зоны','Offline  /  Zones')+' · '+doc.counts.zone;
}
function bounds(ids){
 let a=[Infinity,Infinity],b=[-Infinity,-Infinity];
 for(const key of ids){const x=g.zones[key].extent;for(let i=0;i<2;i++){a[i]=Math.min(a[i],x[i]);b[i]=Math.max(b[i],x[i+2])}}
 return [a,b];
}
function overview(ids=Object.keys(g.zones)){
 const [a,b]=bounds(ids),u=b[0]-a[0],v=b[1]-a[1],asp=stage.clientWidth/Math.max(1,stage.clientHeight);
 const z=ids.reduce((q,k)=>q+g.zones[k].floor,0)/ids.length;
 const pitch=ids.length>1?-.75:-.87;
 const span=Math.max(u*.98+v*.27+16,((u*.25+v)*-Math.sin(pitch)+24)*asp)*1.12;
 return {p:[(a[0]+b[0])/2,(a[1]+b[1])/2,z-.5],span,yaw:.27,pitch,mode:'orbit'};
}
function focus(id){
 if(!id){home();return}
 const k=owner(id),zone=atZone(id),s=g.items[id]||g.parts[id]||g.spaces[id]||g.markers[id]||g.finds?.[id];
 const e=g.edges[id],asp=stage.clientWidth/stage.clientHeight;
 if(kind(id)==='track'){cam={mode:'orbit',p:g.land.under.below.slice(),span:33,yaw:-.55,pitch:-.55};cut=false}
 else if(kind(id)==='part'){focus(id.slice(5).split('/')[0]);return}
 else if(e&&e.path.length){
  const p=e.path.reduce((q,v)=>q.map((x,k)=>x+v[k]/e.path.length),[0,0,0]);
  cam={p,span:Math.max(11,...e.path.map(v=>Spatial.dist(v,p)*2.4))*Math.max(1,asp*.7),yaw:.19,pitch:-.91,mode:'orbit'};cut=true;
 }else if(s){
  const item=g.items[id],room=g.spaces[s.owner]||g.spaces[id];
  if(item&&room?.level){
   const v=s.approach||s.stand;
   const dist=Math.max(1.6,...s.s.map(x=>x*1.55));
   const y=Math.min(room.p[1]+room.s[1]/2-.23,Math.max(v[1],s.p[1]+dist));
   const eye=s.p[2]+Math.max(.68,s.s[2]*.9);
   const x=clamp(v[0]+.4,room.p[0]-room.s[0]/2+.1,room.p[0]+room.s[0]/2-.1);
   cam={mode:'fly',p:[x,y,eye],yaw:Math.atan2(s.p[0]-x,y-s.p[1]),pitch:Math.atan2(s.p[2]+s.s[2]*.47-eye,y-s.p[1]),span:6};
   cut=false;
  }else{
   const p=s.path?s.path[Math.floor(s.path.length*.5)]:s.p;
   const span=s.s?Math.max(5,s.s[0]*1.55,(s.s[1]+2)*asp*1.14):10;
   cam={mode:'orbit',p:p.slice(),span,yaw:.31,pitch:-.99};
   cut=!!room?.level||Boolean(g.markers[id]||g.finds?.[id])||!!g.items[id];
  }
 }else if(kind(id)==='effect'&&r[id].rooms.length){focus(r[id].rooms[0]);return}
 else if(kind(id)==='annotation'&&r[id].parent){focus(r[id].parent);return}
 else cam=overview(g.zones[zone]?[zone]:Object.keys(g.zones));
 mode=cam.mode;zoneId=zone;floor='';walker=null;update();
}
function select(id,go=true){
 if(player)return;
 if(['find','story','part','rule','variant','track','region','level','world','interior'].includes(kind(id)))review=true;
 filters.expanded=false;
 detail='';
 if(review&&kind(id)==='roof'&&!go){
  const room=g.spaces[owner(id)],structure=room&&'structure:'+room.zone+'.'+room.place;
  if(structure&&r[structure]){detail=id;id=structure}
 }
 selected=id;zoneId=atZone(id);tab='info';
 if(go&&!['story','rule','variant','world'].includes(kind(id)))focus(id);
 if(!go&&innerWidth<=790)document.body.classList.add('panel');
 if(go)document.body.classList.remove('panel');
 panel();update();
}
function home(){
 mode='orbit';cut=false;floor='';zoneId='';selected='';walker=null;cam=overview();tab='info';panel();update();
}
function spawn(loc){
 if(!loc){msg(t('Проход недоступен','Inaccessible'));return}
 walker=loc;mode='walk';floor='';cut=false;
 cam={mode,p:point(loc.p,2,.93),yaw:0,pitch:-.1,span:14};
 const b=g.spaces[loc.id];
 const next=b?.ports.find(k=>game.open(g.ports[k].connection)&&g.edges[g.ports[k].connection].a===loc.id&&r[g.ports[k].connection].source==='plan')||b?.ports[0];
 if(next){const p=g.ports[next].p;cam.yaw=Math.atan2(p[0]-loc.p[0],loc.p[1]-p[1])}
 document.body.classList.remove('panel');update();
}
function camera(next){
 if(player)return;
 flight=null;review=next==='review';
 if(review){tab='info';points=true;panel();update();return}
 if(!r[selected]&&!g.parts[selected]&&next!=='walk')selected='';
 if(mode==='walk'&&next==='walk'&&!selected)return;
 panel();
 if(next==='walk'){
  const z=g.zones[atZone(selected)]||g.zones[w.start];
  const host=g.items[selected]?.owner||g.markers[selected]?.owner||g.finds?.[selected]?.owner||owner(selected);
  const id=g.spaces[host]?host:z.entry;
  const marker=allMarkers()[selected];
  const q=g.items[selected]?.approach||marker?.approach||marker?.p;
  if(selected&&game.visited)game.visited.add('preview');
  if(q&&g.spaces[id]&&game.clear(g.spaces[id],q)){
   spawn({id,p:q.slice()});
   const p=(g.items[selected]||marker).p;
   cam.yaw=Math.atan2(p[0]-q[0],q[1]-p[1]);
  }else spawn(game.safe(id));
  return;
 }
 if(next==='orbit'){cam=overview(zoneId?[zoneId]:Object.keys(g.zones));mode='orbit'}
 if(next==='fly'){
  if(mode==='orbit'){
   const s=cam.span*.78*stage.clientHeight/stage.clientWidth;
   cam.p=[cam.p[0]-s*Math.sin(cam.yaw)*Math.cos(cam.pitch),cam.p[1]+s*Math.cos(cam.yaw)*Math.cos(cam.pitch),cam.p[2]-s*Math.sin(cam.pitch)];
  }
  mode='fly';cam.mode=mode;
 }
 walker=null;update();
}
function zoom(dir){
 if(mode==='orbit')cam.span=clamp(cam.span*Math.exp(dir),2.1,3000);
 else move(0,-dir*4,0);
 update();
}
function move(x,y,z){
 if(flight)return;
 const co=Math.cos(cam.yaw),si=Math.sin(cam.yaw),pitch=mode==='fly'?cam.pitch:0;
 const dx=x*co+y*si*Math.cos(pitch),dy=x*si-y*co*Math.cos(pitch);
 if(walker){
  walker=game.move(walker,dx,dy);
  cam.p=point(walker.p,2,.93);
 }else{
  cam.p[0]+=dx;cam.p[1]+=dy;cam.p[2]+=z+y*Math.sin(pitch);
 }
}
function prepareScene(d,key,raw){
 const next=Spatial.compile(d),context=Spatial.context(d,next),appearance=fresh();
 const art=Atelier.build(d,next,context,appearance);
 comparison=Proof.report(d,next,art);
 if(key==='procession'){
  const extra=Proof.compareControl(d,next,demos.procession16);
  comparison.errors.push(...extra);comparison.rows.push(...extra);
 }
 player=false;review=!!d.design;filters={};detail='';flight=null;tags=true;points=!!d.design;
 document.body.classList.remove('player');
 doc=d;g=next;game=context;r=doc.records;w=doc.world;current=key;mesh=art;profile=appearance;
 rawSource=raw||JSON.parse($('sources').textContent)[key];
 $('toast').hidden=true;langUI();home();
 if(g.problems.length)msg(t('Проверьте предупреждения в списке объектов','Check warnings in the inspector'));
}
function rebuild(){
 mesh=Atelier.build(doc,g,game,profile);
 if(current!=='procession')comparison=Proof.report(doc,g,mesh);
 if(walker&&(game.wet(walker.id)||g.edges[walker.id]&&!game.open(walker.id,walker.back))){
  const ends=new Set();
  for(const e of Object.values(g.edges))if([e.id,e.a,e.b].includes(walker.id)){
   ends.add(e.a);ends.add(e.b);
  }
  const nearby=[...ends].map(game.safe).filter(Boolean).sort((a,b)=>Spatial.dist(a.p,walker.p)-Spatial.dist(b.p,walker.p));
  spawn(nearby[0]||game.safe(g.zones[w.start].entry));
 }
 panel(true);update();
}
function draw(){
 pending=false;
 const width=stage.clientWidth,height=stage.clientHeight;
 if(!width||!height)return;
 const active=!!drag||down.size>0;
 const ratio=Math.min(active?.85:Math.max(1,devicePixelRatio||1),Math.sqrt((active?390000:1680000)/(width*height)));
 const W=Math.round(width*ratio),H=Math.round(height*ratio);
 const visible=m=>!(cut&&(m.layer==='roof'||m.layer==='wall'))&&(!floor||!m.level||m.level===floor);
 render.draw(cam,mesh,{w:W,h:H,light:profile.light,show:visible,selected});
 view.dataset.mode=review?'review':mode;actionPrompt();$('compare').hidden=player||mode==='walk'||!['procession','procession16','institute','permit','systems','cups17'].includes(current);
 const a=$('labels'),labels=[],placed=[];
 const add=(p,txt,id,cls='',lift=0)=>{
  const [x,y,z]=render.project(...p),u=x/W*width;
  let v=y/H*height-lift;
  if(cls.includes('dot')&&mode==='orbit'){
   for(let i=0;i<5&&placed.some(q=>Math.abs(q[0]-u)<26&&Math.abs(q[1]-v)<25);i++)v+=27;
   placed.push([u,v]);
  }
  if((mode==='orbit'||z>.1)&&u>20&&u<width-20&&v>20&&v<height-16)
    labels.push(`<button class="label ${cls}" data-id="${esc(id)}" title="${esc(title(id))}" style="left:${N(u)}px;top:${N(v)}px">${txt}</button>`);
 };
 if(tags&&mode==='orbit'&&cam.span>35)for(const [k,z] of Object.entries(g.zones)){
  const ex=z.extent;
  add([(ex[0]+ex[2])*.5,ex[1]+(ex[3]-ex[1])*.07,z.floor+6],el('b',String(z.order+1).padStart(2,'0'))+esc(w.zones[k].name),z.id,'',38);
 }
 if(!player)for(const [id,m] of Object.entries(allMarkers())){
  if((points&&mode==='orbit'||id===selected&&mode!=='walk')&&matches(id)&&(!floor||g.spaces[m.owner].level===floor)&&
    (mode==='orbit'||Spatial.dist(m.p,cam.p)<12))add(point(m.p,2,1.24),ico(marking(id)==='chests'?'cube':id.startsWith('action:')?'sliders':'pin',15),id,'dot '+(id.startsWith('find:')?'discovery':''),marking(id)==='secret_walls'?24:0);
 }
 if(!player)for(const it of Object.values(g.items))if(it.fallback||r[it.variant].typeRef==='type:marker')add(point(it.p,2,it.s[2]),esc(title(it.id)),it.id);
 a.innerHTML=labels.join('');
 $('compass').querySelector('svg').style.transform='rotate('+(-cam.yaw)+'rad)';
 const instructions=mode==='orbit'?t('ЛКМ · вращение     ПКМ · сдвиг     Колесо · масштаб','Drag · rotate     Right drag · pan     Wheel · zoom'):
  t('WASD · движение     Мышь · осмотр     Shift · быстрее','WASD · move     Drag · look     Shift · faster')+(mode==='fly'?'     Q/E ↕':'');
 $('status').textContent=(game.visited?.has('preview')?t('ОСМОТР   /   ','PREVIEW   /   '):'')+(walker?title(walker.id)+'   /   ':'')+instructions;
}
function update(){
 $('cross').hidden=mode==='orbit';
 for(const b of all('[data-mode]'))b.classList.toggle('active',b.dataset.mode===(review?'review':mode));
 for(const [name,on] of Object.entries({roof:cut,points,tags}))$(name).classList.toggle('active',on);
 if(!pending){pending=true;requestAnimationFrame(draw)}
}
function tick(time){
 const dt=Math.min(.08,(time-stamp)/1000)||.016;stamp=time;frame=0;
 if(!down.size)return;
 const has=k=>+down.has(k);
 const x=has('KeyD')-has('KeyA'),y=has('KeyW')-has('KeyS'),z=has('KeyE')-has('KeyQ');
 const speed=(mode==='orbit'?cam.span*.48:mode==='fly'?9:3.9)*dt*(has('ShiftLeft')||has('ShiftRight')?2.4:1);
 cam.yaw+=(has('ArrowRight')-has('ArrowLeft'))*dt*1.7;
 cam.pitch=clamp(cam.pitch+(has('ArrowUp')-has('ArrowDown'))*dt*1.7,-1.56,mode==='orbit'?-.13:1.42);
 move(x*speed,y*speed,mode==='fly'?z*speed:0);
 update();frame=requestAnimationFrame(tick);
}
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'){$('shade').hidden=true;document.body.classList.remove('panel');down.clear();update();return}
 if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||!$('shade').hidden||e.ctrlKey||e.altKey||e.metaKey)return;
 const key=e.code;
 if(walker&&!e.repeat&&key==='KeyE'){interact();return}
 if(walker&&['Space','KeyC','KeyV','KeyG','KeyB','KeyX'].includes(key)&&game.leap){
  e.preventDefault();if(!e.repeat)impulse(({Space:['jump'],KeyC:['jump','jump'],KeyV:['jump','jump','jump'],KeyG:['jump','ledge'],KeyB:['fall'],KeyX:['dash','jump','jump','dash']})[key]);return;
 }
 if(['Digit1','Digit2','Digit3','Digit4'].includes(key))camera(['orbit','fly','walk','review'][+key.slice(-1)-1]);
 if(!player&&key==='KeyF')focus(selected);
 if(!player&&key==='KeyR'){cut=!cut;update()}
 if(!/^(Key[WASDEQ]|Shift(Left|Right)|Arrow(Up|Down|Right|Left))$/.test(key))return;
 e.preventDefault();down.add(key);if(!frame){stamp=performance.now();frame=requestAnimationFrame(tick)}
});
window.addEventListener('keyup',e=>{down.delete(e.code);update()});
window.addEventListener('blur',()=>{down.clear();drag=null;update()});
view.oncontextmenu=e=>e.preventDefault();
view.onpointerdown=e=>{
 view.focus();view.setPointerCapture?.(e.pointerId);
 drag={x:e.clientX,y:e.clientY,start:[e.clientX,e.clientY],pan:e.button!==0||e.shiftKey};
};
view.onpointermove=e=>{
 if(!drag)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(!drag.moved&&Math.hypot(e.clientX-drag.start[0],e.clientY-drag.start[1])<4)return;
 drag.moved=true;drag.x=e.clientX;drag.y=e.clientY;
 if(mode==='orbit'&&drag.pan){
  const f=cam.span/stage.clientWidth;
  move(-dx*f,dy*f/Math.max(.3,-Math.sin(cam.pitch)),0);
 }else{
  cam.yaw+=dx*(mode==='orbit'?-.006:.005);
  cam.pitch=clamp(cam.pitch-dy*.005,-1.56,mode==='orbit'?-.08:1.48);
 }
 update();
};
view.onpointerup=e=>{
 if(!drag)return;
 if(!drag.moved&&!drag.pan){
  const rect=view.getBoundingClientRect();
  const id=render.pick((e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height);
  if(id)select(id,false);
 }
 drag=null;update();
};
view.onpointercancel=()=>{drag=null;update()};
view.onwheel=e=>{e.preventDefault();zoom(clamp(e.deltaY*.0014,-.42,.42))};
window.addEventListener('resize',()=>{if(g)update()});
function download(obj,file){
 const blob=new Blob([typeof obj==='string'?obj:JSON.stringify(obj,null,2)],{type:'application/json'});
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=file;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),15000);
}
function modal(content){$('modalbody').innerHTML=content;$('shade').hidden=false;down.clear()}
function use(id,reverse){
 if(game.visited)game.visited.add('preview');
 const e=g.edges[id];
 if(game.apply(id,reverse)){
  if(e.mode!=='action'){
   const dest=reverse?e.a:e.b;
   selected=dest;zoneId=g.spaces[dest].zone;
   if(mode==='walk')spawn(game.safe(dest));else focus(dest);
  }
  rebuild();
 }
}
function run(act){
 if(act==='review')camera('review');
 if(act==='report')download(comparison,'field-report.json');
 if(act==='fields'){
  modal(header(w.title,t('Поля снимка','Snapshot fields'))+menu('byStatus',[['',t('Все','All')],...keys(comparison.counts).map(k=>[k,statusText(k)])],'')+'<input type="search" id="fieldQuery"><div id="facts"></div>');
  const show=()=>{
   const v=$('fieldQuery').value.toLowerCase(),s=document.querySelector('[data-set=byStatus]').value;
   const list=comparison.facts.filter(q=>(!s||q.status===s)&&q.path.toLowerCase().includes(v));
   $('facts').innerHTML=para(list.length+' · '+t('Первые 100 совпадений','First 100 matches'))+each(list.slice(0,100),q=>field(q.path,statusText(q.status)+' · '+q.consumer+' · '+JSON.stringify(q.observed)));
  };
  $('fieldQuery').oninput=show;document.querySelector('[data-set=byStatus]').onchange=show;show();return;
 }
 if(act?.startsWith('case-')&&studyCases.includes(act.slice(5))){const k=act.slice(5);prepareScene(demos[k],k);return}
 if(act==='root'){selected='';zoneId='';floor='';panel();update()}
 if(act==='walk')camera('walk');
 if(act==='fit'){focus(selected);document.body.classList.remove('panel')}
 if(act==='look'||act==='state'){tab=act;panel()}
 if(act==='reset'){game.reset();if(walker)spawn(game.safe(g.zones[w.start].entry));rebuild()}
 if(act==='resetStyle'){profile=fresh();rebuild()}
 if(act==='import')$('file').click();
 if(act==='save')download({...profile,scene:doc.integrity},'visual-profile.json');
 if(act==='spatial')download(g,'spatial.json');
 if(act==='snapshot')download(rawSource,'scene.json');
 if(act.startsWith('use:')||act.startsWith('rev:'))use(act.slice(4),act.startsWith('rev:'));
 $('shade').hidden=true;
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(!b){if(e.target===$('shade'))$('shade').hidden=true;return}
 const data=b.dataset;
 if(b.id==='knowledge'){knowledge();return}
 if(b.id==='interact'){interact();return}
 if(player&&!['lang','drawer','close','open'].includes(b.id))return;
 if(data.mode)camera(data.mode);
 if(data.tab){tab=data.tab;panel()}
 if(data.id)select(data.id);
 if(data.change==='labels'){points=!points;filters.expanded=true;panel(true);update();return}
 if(data.change){if(!(game.preview||game.toggle)(data.change))msg(t('Не выполнены условия действия','Missing prerequisite'));rebuild()}
 if(data.act)run(data.act);
 switch(b.id){
  case 'home':home();break;
  case 'compare':swapVersion();break;
  case 'lang':lang=lang==='ru'?'en':'ru';langUI();panel();update();break;
  case 'world':break;
  case 'help':modal(header('Strataweft 3D',t('Управление','Controls'))+
    para(t('Перетащите scene.json в окно. Выберите объект в сцене или найдите его по имени и ID.','Drop scene.json onto the view. Pick an object or search by name or ID.'))+
    field('4',tr('review'))+field('E',t('Осмотреть или применить вблизи','Inspect or use nearby'))+field('1 / 2 / 3',t('Обзор · Полёт · Прогулка','Overview · Fly · Walk'))+field('WASD / Shift',t('Движение / ускорение','Move / speed'))+
    field(t('Мышь','Mouse'),t('Тяните для вращения, ПКМ для сдвига в обзоре','Drag to look, right drag to pan in overview'))+
    field('Q / E',t('Высота полёта','Fly altitude'))+field('F / R',t('Фокус / разрез','Focus / cutaway'))+
    para(t('Во вкладке «Состояния» можно переключить условия без прохождения игры. В «Облике» выберите предмет и область замены.','Use States to preview conditions. Pick an object and replacement scope in Style.'))+
    para(t('Нажмите «Экспорт» для сохранения пространственных данных или настроек.','Export spatial data or style settings.')));break;
  case 'export':modal(header('Strataweft',tr('export'))+
    action('spatial',t('Рассчитанная геометрия','Spatial geometry'),'download')+
    action('save',t('Визуальный профиль','Visual profile'),'sun')+
    action('snapshot',t('Исходный снимок','Original snapshot'),'cube')+
    para(t('Для повторной загрузки сначала откройте исходный scene.json. Затем выберите spatial.json или профиль.','Open the source scene.json first, then load spatial.json or your profile.')));break;
  case 'drawer':document.body.classList.toggle('panel');break;
  case 'close':$('shade').hidden=true;break;
  case 'compass':cam.yaw=0;update();break;
  case 'plus':zoom(-.21);break;
  case 'minus':zoom(.21);break;
  case 'fit':focus(selected);break;
  case 'open':$('file').click();break;
  case 'tags':tags=!tags;update();break;
  case 'roof':cut=!cut;update();break;
  case 'points':points=!points;update();break;
 }
});
$('world').onchange=e=>{const key=e.target.value;if(demos[key])prepareScene(demos[key],key)};
$side.onchange=e=>{
 const key=e.target.dataset.set,value=e.target.value;
 if(!key||key==='byStatus')return;
 if(['category','quest','era','condition','storey'].includes(key)){
  if(key==='storey')floor=value;else filters[key]=value;
  filters.expanded=true;points=true;panel(true);update();return;
 }
 if(key==='floor'){floor=value;cut=true;update();return}
 if(key==='item'){selected=value;focus(value);panel(true);return}
 if(key==='scope'){profileScope=value;panel(true);return}
 if(key==='light')profile.light=value;
 if(key.startsWith('era:'))profile.eras[key.slice(4)]=value;
 if(key==='material'||key==='shape'){
  const i=g.items[selected]?selected:of('instance')[0],v=r[i].variant;
  const target=profileScope==='instances'?i:profileScope==='variants'?v:r[v].typeRef;
  const group=profile[profileScope],row=group[target]||{};
  if(value)row[key]=value;else delete row[key];
  if(Object.keys(row).length)group[target]=row;else delete group[target];
 }
 rebuild();
};
function applyProfile(p){
 const next=fresh(),stale=[];
 if(!['moon','sun','warm'].includes(p.light))throw Error('light');
 next.light=p.light;
 for(const name of ['instances','variants','types','eras']){
  for(const [k,v] of Object.entries(p[name]||{})){
   if(name==='eras'){
    if(!Object.hasOwn(w.eras,k)){stale.push(k);continue}
    if(v&&!Object.hasOwn(Atelier.styles,v))throw Error('era');
   }else{
    if(!k.startsWith(name.slice(0,-1)+':')||!r[k]){stale.push(k);continue}
    if((v.material&&!Object.hasOwn(Atelier.materials,v.material))||(v.shape&&!r['type:'+v.shape]))throw Error('style');
   }
   next[name][k]=v;
  }
 }
 profile=next;rebuild();
 msg(stale.length?t('Устаревшие ссылки · ','Stale references · ')+stale.join(', '):
  p.scene!==doc.integrity?t('Профиль из другого снимка. Сверьте ID.','Profile from another snapshot. Check IDs.'):t('Профиль применён','Style loaded'));
}
async function load(file){
 try{
  if(!file||file.size>64*1024*1024)throw Error('JSON · 64 MB');
  const text=await new Promise((ok,fail)=>{const reader=new FileReader();reader.onerror=fail;reader.onload=()=>ok(reader.result);reader.readAsText(file)});
  const value=JSON.parse(text.replace(/^\uFEFF/,''));
  if(value.schema==='strataweft.look/1'){applyProfile(value);return}
  if([Spatial.SCHEMA,'strataweft.spatial/2'].includes(value.schema)){
   if(value.version!==g.version||value.scene!==doc.integrity||JSON.stringify(g)!==JSON.stringify(value))
    throw Error(t('Снимок или версия геометрии не совпадает. Откройте исходный scene.json для пересчёта.','Mismatched scene or version. Reopen the source scene.json to recalculate.'));
   if(player)knowledge();g=value;game=Spatial.context(doc,g);rebuild();home();msg(t('Геометрия совпадает','Geometry matches'));return;
  }
  prepareScene(value,'file',text);if(!g.problems.length)msg(file.name);
 }catch(err){msg(t('Не удалось открыть · ','Cannot open · ')+String(err.message||err).slice(0,175))}
}
$('file').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)load(f)};
window.addEventListener('dragover',e=>{e.preventDefault();$('drop').hidden=false});
window.addEventListener('dragleave',e=>{if(!e.relatedTarget)$('drop').hidden=true});
window.addEventListener('drop',e=>{e.preventDefault();$('drop').hidden=true;load(e.dataTransfer.files[0])});
try{prepareScene(demos.institute,'institute')}catch(e){msg(e.message);throw e}
})();
