/* Presentation and experiments are transient. The compiled world remains
 * unchanged, including the author's progression and the original scene. */
const AtlasRoutes=(()=>{
'use strict';
const {$,esc:h,icon,option,human}=UI,Lab=RouteLab,S=RouteSearch,M=RouteMotion;
const num=n=>Number.isFinite(n)?String(+n.toFixed(2)):'–';
const button=(id,name,symbol='',extra='',disabled=false)=>'<button data-exp="'+h(id)+'" class="'+extra+'" title="'+h(name)+'" aria-label="'+h(name)+'" '+(disabled?'disabled':'')+'>'+(symbol?icon(symbol):'')+(extra.includes('only')?'':'<span>'+h(name)+'</span>')+'</button>';
const label=(name,body)=>'<label class="rt-field"><small>'+h(name)+'</small>'+body+'</label>';
const select=(id,body)=>'<select id="'+id+'" data-field="'+id+'">'+body+'</select>';
const check=(k,txt,checked)=>'<label class="rt-check"><input type="checkbox" data-toggle="'+h(k)+'" '+(checked?'checked':'')+'><span>'+h(txt)+'</span></label>';
const note=txt=>'<p class="rt-note">'+h(txt)+'</p>';
const span=(label,value)=>'<div><small>'+h(label)+'</small><strong>'+h(value)+'</strong></div>';
function create(api){
 const {t,refresh,frame,invalidate}=api;
 let world,x,g,request,study,track,position,clock=0,running=false,rate=3;
 let overlay=true,follow=false,choice='',open=new Set(),onlyPath=false,current=null,gaze=null,audio=null;
 const active=()=>api.active()&&!!x;
 const language=o=>o?.[t('ru','en')]||'';
 const name=key=>x.names?.[key]?.[t('ru','en')]||human(key.replace(/^skill\./,''));
 const model=id=>Lab.models(x).find(k=>k.id===id)||g;
 const action=(g,id)=>g.edges.find(e=>e.id===id);
 const names=(g,id)=>g.labels[id]||(
   {street:t('Площадь','Square'),near:t('Ближний край','Near side'),far:t('Дальний край','Far side'),
    side:t('Боковой ход','Side passage'),desk:t('Пост','Post'),in:t('Развилка','Fork'),out:t('Цель','Destination')}[id]||
   g.edges.find(e=>e.from===id&&e.label)?.label||g.elements[g.edges.find(e=>e.to===id)?.owner]?.name||human(id));
 function method(e,m=g){
   if(!e)return t('Условие перехода','Passage condition');
   if(e.label)return e.label;
   const kinds={jump:t('Прыжок','Jump'),drop:t('Спуск','Drop'),visit:t('Обход','Circuit'),ride:t('На платформе','Ride'),
     fly:t('Полёт','Fly'),climb:t('Подъём','Climb'),grapple:t('Зацеп','Catch'),shrink:t('Узкий лаз','Squeeze through'),
     slide:t('Скольжение','Slide'),swim:t('Вплавь','Swim'),hover:t('Парение','Hover'),transfer:t('Переход','Transfer')};
   return (kinds[e.kind]?kinds[e.kind]+' · ':'')+names(m,e.to);
 }
 function flagName(key,m=g){
   if(!key)return '';
   if(key==='closed')return t('Перекрыто в опыте','Closed for this test');
   if(key==='expired')return t('Время вышло','Time expired');
   if(key==='already')return t('Уже выполнено','Already done');
   if(key[0]==='!')return t('Отменить · ','Reverse · ')+flagName(key.slice(1),m);
   if(key.startsWith('skill.'))return name(key);
   const e=m.edges.find(z=>z.set?.includes(key)||z.flip?.includes(key));
   return e?.label||human(key.split('/').at(-1));
 }
 const status=code=>({pass:t('Путь найден','Path found'),blocked:t('Нет прохода','Blocked'),trap:t('Ловушка','Trap'),
    unknown:t('Не проверено','Unverified'),invalid:t('Нет опоры','Invalid movement')})[code]||code;
 function reset(w){
   world=w;x=w.exploration;study=track=current=position=null;request={};clock=0;
   running=false;open.clear();overlay=true;onlyPath=false;choice='';follow=false;gaze=null;
 }
 function render(){
   if(!study)return;
   const r=study.primary;
   track=Lab.sequence(x,g,r);running=false;clock=0;position=track.at(0);
   current=r.id;gaze=null;
 }
 function compute(fit=false){
   study=Lab.examine(world,request);g=study.g;render();if(fit)fitScene();
 }
 function enter(){
   if(!study)compute(true);else fitScene();
   document.querySelector('main').classList.remove('full');
 }
 function fitScene(){
   if(!g)return;
   follow=false;
   const points=Object.entries(g.nodes).filter(([k])=>k!=='street').map(([,p])=>p);
   if(g===x.main)for(const d of x.districts)if(d.nodes)points.push(...Object.values(d.nodes));
   for(const row of study.rows)for(const r of row.steps)if(r.action.frames)points.push(...r.action.trace);
   frame(points);
 }
 function focus(p,size=18){running=false;follow=false;frame([p],size);invalidate()}
 function sight(index){
   const sample=g.audit.signals[index];if(!sample)return;
   const delta=sample.point.map((v,k)=>v-sample.eye[k]);
   const [dx,dy,dz]=delta;
   const flags=new Set(position?.flags||[]);
   let pair;
   if(sample.when&&sample.path){
     const opt={...study.primary.opt,start:g.start,ban:new Set(request.ban)};
     const trial=M.replay(Lab.base(world.snapshots.at(-1),x,g),g,sample.path,opt);
     if(trial.ok)pair=[new Set(trial.frames.at(-2)?.flags||opt.flags),trial.state.flags];
   }
   running=follow=false;
   gaze={target:sample.eye.slice(),yaw:Math.atan2(dx,-dy),pitch:Math.atan2(dz,Math.hypot(dx,dy)),
     span:0,flags,pair,lit:0,sample};
   bar();invalidate();
 }
 // An optional short impact for comparing attenuation. No background
 // audio or autoplay. The second cue remains usable with sound disabled.
 async function listen(amount){
   try{
     if(!Number.isFinite(amount))return;
     audio??=new AudioContext();
     if(audio.state!=='running')await audio.resume();
     const buffer=audio.createBuffer(1,Math.ceil(.22*audio.sampleRate),audio.sampleRate);
     const samples=buffer.getChannelData(0);
     let state=517;
     for(let i=0;i<samples.length;i++){
       const t=i/audio.sampleRate;
       state=(state*16807)%2147483647;
       samples[i]=Math.min(1,Math.max(0,amount))*.16*(state/1073741824-1)*Math.min(1,t*450)*Math.exp(-30*t);
     }
     const source=audio.createBufferSource();source.buffer=buffer;
     source.connect(audio.destination);source.start();
   }catch{UI.notify(t('Звук недоступен. Осмотрите второй знак.','Audio unavailable. Look for the second cue.'))}
 }
 function selected(id){
   if(!x)return false;
   const m=x.districts.find(q=>q.elements?.[id]);
   if(!m)return false;
   if(!study||g!==m){request={model:m.id};compute(true)}
   choice=id;return true;
 }
 function details(key,title,body){
   return '<details data-rt-open="'+key+'" '+(open.has(key)?'open':'')+'><summary>'+h(title)+'</summary><div>'+body+'</div></details>';
 }
 function routeName(row){
   if(row.label)return row.label;
   if(row.side!=null)return g.labels[row.side?'c':'a'];
   if(row.id==='custom')return request.goal?names(g,request.goal):t('Отсюда до цели','From here to the objective');
   return row.id==='main'?t('Свободный выбор','Any approach'):t('Цель и возврат','Round trip');
 }
 function methods(row){
   const z=row.steps.map(o=>action(g,o.id)).filter(e=>e&&!g.audit.shared?.includes(e.id)&&(!g.goal||e.action!==g.goal));
   const moves=z.filter(a=>a.label||a.kind!=='walk');
   const along=z.filter(e=>g.elements[e.owner]?.pattern).map(e=>g.elements[e.owner].name);
   return moves.length?moves.map(e=>method(e)).filter((k,i,a)=>a.indexOf(k)===i).slice(0,3).join(' · '):
     along.find(n=>!g.audit.approaches?.every(b=>b.path?.some(id=>g.elements[action(g,id)?.owner]?.name===n)))||
     along[0]||t('Свободный проход','Open passage');
 }
 function interruption({id,reason}){
   const missing=flagName(reason);
   if(reason?.startsWith('skill.')){
     const pad=g.discovery?.registered.some(d=>d.after===reason&&(d.route||[d.id]).includes(id));
     return (pad?t('Площадка убрана до обучения','Landing retracted until trained'):t('Нужно освоить умение','Skill required'))+' · '+missing;
   }
   return (id?method(action(g,id))+' · ':'')+missing;
 }
 function routeChoice(r,index){
   const info=r.why&&r.status!=='pass'?interruption(r.why):methods(r);
   return '<button class="rt-path '+(r.id===current?'rt-current':'')+(r.status!=='pass'?' rt-broken':'')+'" data-exp="row:'+h(r.id)+'" aria-pressed="'+(r.id===current)+'"><i>'+index+'</i><span><strong>'+h(routeName(r))+'</strong><small>'+h(info)+'</small></span><b>'+h(r.status==='pass'?num(r.distance)+' H':status(r.status))+'</b></button>';
 }
 function measurements(ledger,m){
   const values=[];
   if(ledger?.distance)values.push(num(ledger.distance)+' H');
   if(m?.platform)values.push(t('цикл ','cycle ')+num(m.platform.period)+t(' с',' s'));
   if(m?.air)values.push(t('воздух +','air +')+num(m.air)+t(' с',' s'));
   if(m?.margin!=null)values.push(t('запас ','margin ')+num(m.margin)+(m.unit==='s'?t(' с',' s'):' H'));
   if(m?.envelope)values.push((m.envelope.cargo?t('с грузом ','with cargo '):t('со спутником ','with a companion '))+
      num(m.envelope.width)+' × '+num(m.envelope.height)+' H');
   return values.join(' · ');
 }
 function explain(id){
   const node=g.elements[id];
   if(!node)return '';
   const d=g.decisions.find(o=>o.id===node.pattern),proof=g.audit.proofs[node.pattern];
   const moves=g.edges.filter(e=>e.owner===id);
   const evidence=(d?.sources||[]).map(s=>name(s.trait));
   const sources=[...new Set((d?.sources||[]).map(s=>s.reason).filter(Boolean))];
   const tests=g.audit.measurements.filter(m=>moves.some(e=>e.id===m.id));
   const origins=world.phases.find(p=>p.id===node.origin)?.name;
   let out='<div class="rt-fact"><small>'+h(origins)+'</small><h3>'+h(language(node.title)||node.name)+'</h3>';
   if(evidence.length)out+='<b>'+h(evidence.join(' · '))+'</b>';
   if(sources.length)out+=note(sources.join(' '));
   if(node.why)out+=note(language(node.why));
   if(proof)out+='<div class="rt-measure">'+h(t('Проверено переходов ','Tested transitions ')+proof.transitions+' · '+t('объектов ','parts ')+proof.effects)+'</div>';
   const samples=[...new Set(tests.map(m=>measurements(null,m)).filter(Boolean))];
   if(samples.length)out+=note(samples.join(' / '));
   if(node.check)out+=note(language(node.check));
   if(proof)out+=button('witness:'+node.pattern,t('Проследить приём','Trace technique'),'trace','soft');
   const pos=g.parts.find(a=>a.owner===id);
   if(pos)out+=button('focus:'+id,t('Приблизить','Frame'),'eye','soft');
   return out+'</div>';
 }
 function conditions(){
   const opt=study.primary.opt,flags=new Set(opt.flags),banned=new Set(request.ban),without=new Set(request.without);
   const skills=x.progression.available.map(k=>check('skill:'+k,name('skill.'+k),!without.has(k))).join('');
   const control=g.edges.filter(e=>e.kind==='use'&&!e.skill&&e.label);
   const changes=control.filter(e=>e.flip?.length||e.set?.length&&!e.timer);
   const links=g===x.main?world.snapshots.at(-1).links.map(l=>check('ban:'+l.id,l.name,!banned.has(l.id))).join(''):'';
   const changed=changes.flatMap(e=>[...e.set||[],...e.flip||[]]);
   const on=changed.filter((v,i)=>changed.indexOf(v)===i).map(k=>check('switch:'+k,flagName(k),flags.has(k))).join('');
   const ttl=g.temporary?.length?label(t('Остаток времени, с','Remaining time, s'),select('seconds',
      Array.from({length:1+Math.max(...g.edges.map(e=>e.timer||0))},(_,n)=>
       option(n,String(n),n===Math.round(request.time||0))).join(''))):'';
   return (skills?details('skills',t('Доступные умения','Available abilities'),skills):'')+
     (links||control.length?details('controls',t('Разрешённые пути и действия','Allowed passages and actions'),
        links+control.map(e=>check('ban:'+e.id,method(e),!banned.has(e.id))).join('')):'')+
     (on||ttl?details('switches',t('Положение механизмов','Mechanism states'),note(t('Состояние в начале опыта. Изменения остаются в этом просмотре.','Initial state for this local experiment.'))+on+ttl):'');
 }
 function rejected(){
   const list=g.decisions?.filter(o=>o.status!=='selected')||[];
   if(!list.length)return '';
   return details('rejected',t('Другие кандидаты','Other candidates')+' · '+list.length,
    list.map(r=>'<div class="rt-refusal"><b>'+h(language(x.patterns?.[r.id])||human(r.id))+'</b> '+h(r.missing?.length?
      r.missing.map(k=>language(x.conditions?.[k])||human(k)).join(' · '):r.instead?
      t('Выбран ','Chosen ')+(language(x.patterns?.[r.instead])||human(r.instead)):
      r.status==='forbidden'?t('Запрет автора','Author restriction'):t('Не прошёл проверку','Failed checks'))+'</div>').join(''));
 }
 function card(){
   const r=study.primary,pr=x.progression,whole=g===x.main,stage=request.stage??(whole?0:pr.order.length);
   const objects=x.districts.filter(o=>o.nodes);
   const result=whole?(g.targetName||world.title):g.name;
   const focused=choice&&g.elements[choice];
   const first=position?.frame?.e;
   const zones=select('rtZone',option('$world',t('Весь мир','Whole world'),whole)+objects.map(o=>option(o.id,o.name,o.id===g.id)).join(''));
   const positions=Object.keys(g.nodes).filter(id=>!id.startsWith('surface.')).map(k=>option(k,names(g,k),request.goal===k)).join('');
   let out='<section class="rt"><div class="eyebrow">'+h(t('Анализ прохождения','Traversal analysis'))+'</div><h1>'+h(result)+'</h1>'+
     label(t('Участок','Area'),zones)+label(t('Цель','Objective'),select('rtGoal',option('',whole?t('Задача мира','World objective'):t('Задача участка','Area objective'),!request.goal)+positions));
   if(pr.order.length)out+=label(t('К началу проверки','At the start of this test'),select('rtPhase',option(0,t('До обучения','Before learning'),stage===0)+
     pr.order.map((a,i)=>option(i+1,(i+1)+' · '+name('skill.'+a.id)+' — '+(objects.find(q=>q.id===a.at)?.name||a.at),i+1===stage)).join('')));
   if(request.start)out+=note(t('Из точки ','From ')+names(g,request.start));
   if(g.connection)out+=note(g.connection.label+' · '+num(g.connection.length)+' H · '+t('открывается после осмотра цели','opens after reaching the objective'));
   out+='<div class="rt-sep"><b>'+h(t('Варианты','Routes'))+'</b>'+button('clear',t('Сбросить','Reset'),'reset','rt-link')+'</div>';
   const paths=study.rows;
   out+=paths.map((o,i)=>routeChoice(o,(o.side!=null||o.closed)?(i===1?'A':'B'):'◎')).join('');
   if(whole&&g.audit.shared.length){
     out+='<div class="rt-common"><strong>'+h(t('Общее условие','Shared condition'))+'</strong>'+
     g.audit.shared.map(k=>check('ban:'+k,method(action(g,k)),!request.ban?.includes(k))).join('')+'</div>';
   }
   if(r.why)out+='<div class="rt-bad">'+h((r.status==='pass'?t('Прежний путь прерван','Earlier route interrupted'):t('Первая остановка','First stop'))+' · '+names(g,r.why.at||g.start))+
       note(interruption(r.why))+button('error',t('Показать место','Show position'),'pin','rt-link')+'</div>';
   if(r.changed&&r.status==='pass')out+=note(t('Найден и воспроизведён другой путь.','Rerouted and replayed after your change.'));
   if(study.witness)out+=note(t('Показан фрагмент проверки приёма.','Showing the witness for one technique.'));
   out+='<div class="rt-strip">'+span(t('Состояния','States'),r.states)+span(t('Недоступно','Unreachable'),r.unreachable.length)+
     span(t('Команды','Steps'),track.steps.length)+'</div>';
   if(r.unreachable.length)out+=details('unreachable',t('Недоступные места','Unreachable locations'),r.unreachable.map(k=>button('node:'+k,names(g,k),'pin','soft')).join(''));
   out+=conditions();
   if(!whole){
     if(g.audit.signals.length)out+=details('sight',t('Взгляд героя без меток','Unmarked sightlines')+' · '+g.audit.signals.length,
        note(t('Осмотрите ориентир с места решения. Ведите мышью, чтобы оглядеться.','Look from the decision point. Drag to look around.'))+
        g.audit.signals.map((s,i)=>button('eye:'+i,(i+1)+' · '+names(g,s.from)+' → '+names(g,s.to),'eye','soft')).join(''));
     out+='<h2>'+h(t('История и приёмы','History and techniques'))+'</h2>';
     const cards=Object.entries(g.elements).filter(([id,v])=>v.pattern);
     out+='<div class="rt-entries">'+cards.map(([id,o])=>button('rule:'+id,language(o.title)||o.name,'book',choice===id?'soft on':'soft')).join('')+'</div>';
     const fit=focused?choice:cards[0]?.[0];
     if(fit)out+=explain(fit);
     const saved=g.audit.savings;
     if(saved)out+=note(t('Возврат до и после открытия','Return before and after opening')+' · '+num(saved.before)+' → '+num(saved.after)+' H');
   }else{
     out+='<h2>'+h(t('Места для исследования','Explore each place'))+'</h2>';
     for(const d of x.districts){
       if(d.nodes)out+=button('model:'+d.id,d.name+' · '+Object.keys(d.audit.proofs).length,'map','soft');
       else out+=note((world.snapshots.at(-1).sites.find(z=>z.id===d.site)?.name||d.site)+' · '+
        ({annex:t('Пристройка','Annex'),authored:t('Ручные решения','Authored'),closed:t('Закрыто','Closed')})[d.exception]);
     }
   }
   const found=g.discovery?.registered||[],cuts=g.discovery?.protected||[];
   if(found.length||cuts.length)out+=details('discoveries',t('Свободные обходы','Emergent shortcuts')+' · '+found.length,
     found.map((a,i)=>{
       const mode=a.mode==='roof'?t('Крыша','Roof'):a.mode==='ledge'?t('Уступ','Ledge'):a.mode==='walk'?t('Пешком','Walk'):name('skill.'+a.mode);
       return button('detour:'+i,mode+' · '+names(g,a.from)+' → '+names(g,a.to)+' · −'+num(a.saving)+' H','route','soft')+
         (a.mode==='roof'&&a.owner===g.shelter?.owner?note(g.shelter.reason):'')+
         (a.after?note(t('Площадка выдвигается после обучения · ','Landing extends after learning · ')+name(a.after)):'')+
         (a.prior?button('prior:'+i,t('Сравнить с прежним путём','Compare original path')+' · '+num(a.previous)+' → '+num(a.length)+' H','','rt-link'):'');
     }).join('')+
     (cuts.length?note(t('Ограничения','Restrictions')+' · '+cuts.length)+cuts.map(a=>note(names(g,a.from)+' → '+names(g,a.to)+' · '+
       (a.deferred?t('ранний заход закрыт до получения · ','early access blocked until · ')+name(a.deferred):
        a.reason==='not-shorter'?t('нет выигрыша','no saving'):a.reason==='ability-order'&&a.failure?
         t('нет выхода на этапе «','no exit at “')+(a.stage==='start'?t('старт','start'):name('skill.'+a.stage))+t('»','”'):
         t('условия прохода','access conditions')))).join(''):''));
   out+=rejected();
   if(track.steps.length)out+=details('commands',t('Все команды','All commands')+' · '+track.steps.length,track.steps.map((a,j)=>
      button('step:'+j,(j+1)+'. '+method(a.e,model(a.model))+' · '+num(a.action.length)+' H','play','soft')).join(''));
   return out+'</section>';
 }
 function bar(){
   const bar=$('rtTransport'),available=track.steps.length>0;
   bar.innerHTML='<div class="rt-playing"><button class="rt-play" id="rtPlay" data-exp="play" '+(available?'':'disabled')+'></button>'+
     button('back',t('К предыдущей команде','Previous command'),'minus','rt-only',!available)+
     button('next',t('К следующей команде','Next command'),'plus','rt-only',!available)+
     '<div class="rt-scrub"><div><b id="rtStep"></b><small id="rtClock"></small></div><div class="rt-meter"><span id="rtFill"></span><input type="range" aria-label="'+h(t('Момент прохождения','Playback position'))+
     '" id="rtSeek" min="0" max="1000" value="0" '+(available?'':'disabled')+'></div></div>'+
     button('rate','×'+rate,'','rt-rate')+button('follow',t('Следить за героем','Follow hero'),'walk','rt-only'+(follow?' on':''),!available)+'</div>'+
     '<div class="rt-tick"><span id="rtReading"></span>'+button('here',t('Проверить отсюда','Test from here'),'route','rt-link',!available)+'</div>';
   $('rtGuide').innerHTML='<button data-exp="ink" aria-pressed="'+overlay+'">'+icon('eye')+h(overlay?t('Скрыть разметку','Hide guides'):t('Показать путь','Show paths'))+'</button>'+
     (overlay?'<div><i></i>'+h(t('Выбран','Selected'))+'<i></i>'+h(t('Другой','Other'))+'<i></i>'+h(t('Закрыт','Closed'))+'</div>':'')+
     button('frame',t('Уместить маршрут','Frame route'),'map','rt-only');
   if(gaze)$('rtGuide').innerHTML=button('map',t('К карте','Back to map'),'map','rt-link')+
     (gaze.pair?button('lamp',gaze.lit?t('До сигнала','Before signal'):t('После сигнала','After signal'),'eye','rt-link'):'')+
     (gaze.sample.volume!=null?button('hear',t('Вблизи','Near'),'play','rt-link')+button('muffled',t('За стеной','Behind wall'),'play','rt-link'):'');
   sync();
 }
 function sync(){
   const player=$('rtPlay');if(!player||!track)return;
   const cf=position?.frame,step=position?.index??0;
   const name=running?t('Пауза','Pause'):clock>=track.total?t('Повторить','Replay'):t('Пройти маршрут','Play route');
   if(player.title!==name){player.title=name;player.setAttribute('aria-label',name);player.innerHTML=running?'Ⅱ':icon('play')}
   $('rtStep').textContent=cf?(step+1)+' / '+track.steps.length+'   '+method(cf.e,model(cf.model)):status(study.primary.status);
   $('rtReading').textContent=cf?(position?.done?t('Завершено','Complete'):names(model(cf.model),cf.e.from))+' · '+
      num(cf.action.length)+' H · '+num(cf.action.seconds)+t(' с',' s')+
      (cf.action.margin!=null?' · '+t('запас ','margin ')+num(cf.action.margin)+(cf.action.unit==='s'?t(' с',' s'):' H'):'')+
      (cf.action.air?' · '+t('воздух ','air ')+num(cf.action.air)+t(' с',' s'):''):'';
   $('rtClock').textContent=num(clock)+' / '+num(track.total)+t(' с',' s');
   $('rtSeek').value=track.total?Math.round(1000*clock/track.total):0;
   $('rtFill').style.width=(track.total?100*clock/track.total:0)+'%';
 }
 function seek(n,play=false){
   if(gaze){gaze=null;bar()}
   running=!!play;clock=Math.max(0,Math.min(track.total,n));position=track.at(clock);
   if(clock>=track.total)running=false;
   if(follow)frame([position.point],24,true);
   sync();invalidate();
 }
 function rerun(fit=false){compute(fit);refresh(false)}
 function here(){
   if(!position?.frame)return;
   const q=position,m=model(q.frame.model),done=q.done;
   const flags=q.flags.filter(k=>m===x.main||k.startsWith(m.prefix)||k.startsWith('skill.'));
   const before=(done?q.frame.e.to:q.frame.e.from);
   const preset=study.primary;
   const remaining=track.steps.slice(q.index+(done?1:0)).filter(a=>a.model===m.id).map(a=>a.e.id);
   request={model:m.id,start:before,flags,time:q.time,goal:m===g?(request.goal||preset.finish?.node):null,
      without:request.without,ban:request.ban,
      remaining:m===g?preset.path.slice(q.frame.index+(done?1:0)):remaining};
   if(m!==g)choice='';
 }
 function witness(list,finish,flags){
   const f=Lab.base(world.snapshots.at(-1),x,g);
   const opt={...study.primary.opt,start:g.start,finish,ban:new Set(request.ban),flags:flags||study.primary.opt.flags};
   const result=M.replay(f,g,list,opt);
   const old=Lab.examine(world,{model:g.id,flags:opt.flags,ban:[...opt.ban],without:[...opt.without],
       time:opt.time,goal:finish?.node}).primary;
   study.witness=true;
   study.primary={...old,id:'proof',opt,result,path:list,steps:result.frames,distance:result.distance||0,changed:false,
     status:result.ok?'pass':'blocked',why:result.ok?null:{id:result.blocked,reason:result.reason,at:result.state.node}};
   render();refresh(false);
   if(track.steps.length)seek(0,true);
 }
 function edit(node){
   if(!active())return;
   const field=node.dataset.field,key=node.dataset.toggle;
   if(!field&&!key)return;
   if(key){
     const [what,...rest]=key.split(':'),k=rest.join(':');
     if(what==='switch'){
       (request.switches??={})[k]=node.checked;
     }else{
       const prop=what==='skill'?'without':'ban',set=new Set(request[prop]||[]);
       if(node.checked)set.delete(k);else set.add(k);
       request[prop]=[...set];
     }
   }else{
     if(field==='rtZone'){request={model:node.value};choice=''}
     if(field==='rtGoal'){request.goal=node.value;request.route=null;delete request.remaining}
     if(field==='rtPhase'){request.stage=Number(node.value);delete request.flags;delete request.start;delete request.time;delete request.remaining}
     if(field==='seconds'){
       request.time=Math.round(Math.max(0,Math.min(Math.max(...g.edges.map(e=>e.timer||0)),+node.value||0)));
       const triggers=new Set(g.edges.filter(e=>e.timer).flatMap(e=>e.set||[]));
       for(const flag of g.temporary||[])if(!request.time||triggers.has(flag))
         (request.switches??={})[flag]=request.time>0;
     }
   }
   rerun(field==='rtZone');
 }
 function dispatch(code){
   if(!active())return;
   const [key,...args]=code.split(':'),id=args.join(':');
   if(key==='eye')return sight(Number(id));
   if(gaze&&(key==='hear'||key==='muffled'))return listen(key==='hear'?gaze.sample.volume:gaze.sample.behind);
   if(key==='lamp'&&gaze?.pair){gaze.lit=1-gaze.lit;bar();invalidate();return}
   if(gaze){gaze=null;bar();invalidate()}
   if(key==='map')return;
   if(key==='play')return seek(clock>=track.total?0:clock,!running);
   if(key==='back'||key==='next'||key==='step'){
     const i=key==='step'?+id:position.index+(key==='next'?1:-1);
     return seek(i<0?0:track.steps[i]?.from??track.total);
   }
   if(key==='here'){here();rerun();return}
   if(key==='rate'){rate=({1:3,3:8,8:1})[rate];bar();return}
   if(key==='frame'){fitScene();bar();invalidate();return}
   if(key==='follow'){follow=!follow;bar();seek(clock,running);return}
   if(key==='ink'){overlay=!overlay;bar();invalidate();return}
   if(key==='error')return focus(g.nodes[study.primary.why?.at]||g.nodes[g.start]);
   if(key==='node')return focus(g.nodes[id]);
   if(key==='focus'){
     const set=g.parts.filter(p=>p.owner===id);if(set.length)frame(set.map(a=>a.p),null,false,true);
     running=follow=false;bar();invalidate();return;
   }
   if(key==='row'){
     request.route=id;
     if(study.witness)compute();
     else {study.primary=study.rows.find(r=>r.id===id)||study.rows[0];render()}
     fitScene();refresh(false);return;
   }
   if(key==='rule'){choice=choice===id?'':id;refresh(false);return}
   if(key==='witness'){
     const path=g.audit.proofs[id].path;witness(path,{node:action(g,path.at(-1))?.to||g.start});return;
   }
   if(key==='detour'||key==='prior'){
     const d=g.discovery.registered[+id];
     if(!d)return;
     const before=S.run(g,{...study.primary.opt,ban:new Set(request.ban),start:g.start,finish:{node:d.from},first:true});
     if(!before.path)return UI.notify(t('Нет подхода к обходу','The detour is out of reach'));
     study.roof=d.mode==='roof';
     witness(before.path.concat(key==='prior'?d.prior:d.route||[d.id]),{node:d.to});return;
   }
   if(key==='model'||key==='clear'){
     request={model:key==='clear'?g.id:id};choice='';open.clear();rerun(true);
     $('content').scrollTop=0;
   }
 }
 function stop(){running=false;gaze=null}
 function tick(dt){if(running)seek(clock+dt*rate,true);return running}
 function controls(){
   for(const id of ['rtTransport','rtGuide','rtLines','rtNames'])$(id).hidden=!active();
   $('time').hidden=active();
   document.querySelector('main').classList.toggle('rt-active',active());
   if(active())bar();
 }
 document.addEventListener('click',evt=>{
   const b=evt.target.closest('[data-exp]');if(b)dispatch(b.dataset.exp);
 });
 $('content').addEventListener('toggle',e=>{
   const key=e.target.dataset.rtOpen;if(key){if(e.target.open)open.add(key);else open.delete(key)}
 },true);
 $('content').addEventListener('change',evt=>edit(evt.target));
 $('rtTransport').addEventListener('input',evt=>{if(evt.target.id==='rtSeek')seek(+evt.target.value*track.total/1000)});
 function paint(project,rect,scale){
   const c=$('rtLines'),ctx=c.getContext('2d'),w=Math.round(rect.width),height=Math.round(rect.height),r=Math.min(1.7,window.devicePixelRatio||1);
   if(c.width!==Math.round(w*r)||c.height!==Math.round(height*r)){
     c.width=Math.round(w*r);c.height=Math.round(height*r);
   }
   ctx.setTransform(r,0,0,r,0,0);ctx.clearRect(0,0,w,height);
   const namesLayer=$('rtNames');namesLayer.hidden=!active()||!overlay||!!gaze;
   if(!active()||!overlay||gaze)return;
   const pt=(a,h=.14)=>{const q=project(a[0],a[1],a[2]+h);return [q[0]/scale,q[1]/scale]};
   const dark='#101e26',green='#68f0d6',gold='#ffcf69',red='#ff8578',lilac='#c3b1ff';
   const line=(points,col,n,dash=[],arrows=false)=>{
     if(points.length<2)return;
     const coords=points.map(p=>pt(p));
     ctx.lineCap='round';ctx.lineJoin='round';ctx.setLineDash(dash);
     ctx.beginPath();ctx.moveTo(...coords[0]);
     for(const p of coords.slice(1))ctx.lineTo(...p);
     ctx.strokeStyle='#091b24c9';ctx.lineWidth=n+2.55;ctx.stroke();
     ctx.strokeStyle=col;ctx.lineWidth=n;ctx.stroke();ctx.setLineDash([]);
     if(arrows){
       let length=0;
       for(let i=1;i<coords.length;i++){
         const a=coords[i-1],b=coords[i],d=Motion.xy(a,b);
         length+=d;if(length<60)continue;length=0;
         ctx.save();ctx.translate(...b);ctx.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]));
         ctx.fillStyle=col;ctx.strokeStyle=dark;ctx.lineWidth=1;
         ctx.beginPath();ctx.moveTo(5,0);ctx.lineTo(-5,5);ctx.lineTo(-3,0);ctx.lineTo(-5,-5);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
       }
     }
   };
   const dot=(point,col,size=5,letter='')=>{
     const [x,y]=pt(point);
     ctx.beginPath();ctx.arc(x,y,size,0,Math.PI*2);ctx.fillStyle=col;ctx.fill();
     ctx.strokeStyle=dark;ctx.lineWidth=1.9;ctx.stroke();
     if(letter){
       ctx.beginPath();
       if(letter==='×'){ctx.moveTo(x-3.5,y-3.5);ctx.lineTo(x+3.5,y+3.5);ctx.moveTo(x+3.5,y-3.5);ctx.lineTo(x-3.5,y+3.5)}
       else{ctx.moveTo(x,y-4);ctx.lineTo(x+4,y);ctx.lineTo(x,y+4);ctx.lineTo(x-4,y);ctx.closePath()}
       ctx.stroke();
     }
   };
   const row=study.primary,drawPath=(r,col,size,primary=false)=>{
     let drawn=new Set();
     for(const step of r.steps){
       const e=action(g,step.id),l=step.action;
       if(!e||!l.trace?.length||e.kind==='use'||e.kind==='rest')continue;
       const key=[e.from,e.to].sort().join('→')+e.kind+(e.via?.length||0);
       if(drawn.has(key))continue;drawn.add(key);
       line(l.trace,col,size,e.kind==='transfer'?[4,7]:[],primary);
     }
   };
   for(const e of g.edges.filter(a=>a.found&&row.seen.has(a.from)&&row.seen.has(a.to))){
     line([g.nodes[e.from],...e.via,g.nodes[e.to]],lilac,1.7,[3,6]);
   }
   for(const r of study.rows)if(r!==row&&r.status==='pass')drawPath(r,green,3.15);
   drawPath(row,gold,3.45,true);
   for(const e of g.edges)if(row.seen.has(e.from)&&!row.seen.has(e.to)&&!e.found){
     line([g.nodes[e.from],...e.via,g.nodes[e.to]],red,2,[4,5]);
   }
   for(const k of row.unreachable)dot(g.nodes[k],red,3);
   for(const mark of g.marks){
     if(mark.kind==='handle'||mark.kind==='gate'||mark.kind==='ability'||mark.kind==='find'){
       dot(mark.at,row.opt.ban.has(mark.edge)?red:position.flags.includes(mark.when)?green:'#fff4d7',4.3);
     }
   }
   const goal=row.opt.finish?.node!==g.start&&row.opt.finish?.node||
       g.edges.find(e=>e.action&&e.action===g.goal)?.from||g.target;
   if(goal&&g.nodes[goal])dot(g.nodes[goal],gold,9,'◆');
   if(row.why?.at&&g.nodes[row.why.at])dot(g.nodes[row.why.at],red,10,'×');
   // Attach badges to the distinct part of each approach, even if a
   // counterfactual has severed it. No screen-space labels in the clean view.
   const reserved=[];
   const badge=(point,title,colour,side)=>{
     const [px,py]=pt(point,.28);
     const length=Math.min(title.length*7.1+18,225);
     for(const offset of [1,-1,1.9,-1.9]){
       const x=px,y=py+side*offset*24;
       if(x<length/2+7||x>w-length/2-48||y<(x<380?58:18)||y>height-18||
          reserved.some(([a,b,d])=>Math.abs(b-y)<28&&Math.abs(a-x)<(d+length)*.5+6))continue;
       reserved.push([x,y,length]);
       ctx.lineWidth=1.6;ctx.strokeStyle=colour;ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(x,y);ctx.stroke();
       const i=reserved.length-1,el=namesLayer.children[i]||document.createElement('span');
       if(!el.parentNode)namesLayer.append(el);
       if(el.textContent!==title)el.textContent=title;
       el.style.left=x+'px';el.style.top=y+'px';el.style.color=colour;break;
     }
   };
   if(!follow&&!study.witness){
     for(const [i,r] of study.rows.slice(1).entries()){
       const link=r.id.slice(5);
       const e=r.side==null?g.edges.find(e=>e.link===link):null;
       const point=e?M.interpolate([g.nodes[e.from],...e.via,g.nodes[e.to]],i?.32:.61):g.nodes[i?'c':'a'];
       if(!point)continue;
       const selected=row===r||row.id===study.rows[0].id&&row.path.some(k=>{
         const a=action(g,k);return e?a.link===link:a.from===(i?'d':'b')&&['merge','out'].includes(a.to);
       });
       const colour=r.status!=='pass'?red:selected?gold:green;
       const title=String.fromCharCode(65+i)+(w>590?' · '+routeName(r):'');
       badge(point,title,colour,i?1:-1);
     }
     if(goal&&g.nodes[goal]&&w>490)badge(g.nodes[goal],t('Цель','Goal'),gold,1);
   }
   while(namesLayer.childElementCount>reserved.length)namesLayer.lastChild.remove();
   if(position.point){
     const spot=pt(position.point,.25),cf=position.frame;
     if(cf?.action.platform){
       const n=cf.action.platform.width/2;
       const square=[[-n,-n],[n,-n],[n,n],[-n,n],[-n,-n]].map(([a,b])=>M.plus(position.point,[a,b,0]));
       line(square,'#ffda93',2);
     }
     ctx.fillStyle='#ffde7a55';ctx.beginPath();ctx.arc(...spot,13,0,2*Math.PI);ctx.fill();
     dot(position.point,'#fff8e3',7);dot(position.point,gold,3.6);
   }
 }
 return {active,reset,enter,fitScene,controls,card,paint,dispatch,tick,stop,
    get running(){return running},get flags(){return gaze?.pair?.[gaze.lit]||gaze?.flags||new Set(position?.flags||[])},get overlay(){return overlay},
    get eye(){return active()?gaze:null},get roof(){return active()&&study?.witness&&study.roof},
    get selected(){return gaze?'':choice},pick:selected};
}
return {create};
})();
