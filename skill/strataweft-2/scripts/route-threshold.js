'use strict';
const {move}=require('./core');
const {arch}=require('./route-network');
// The approach on the public side is built separately from the working trail.
// A permit is a right at a specific portal. It does not unlock the whole site.
function gate(d){
 const k=d.useSlot('threshold'),{g,tr}=d, c='c',b='d';
 const z=7,m='desk',u='near',v='far';
 const stops={
   near:tr('Ближний край','Near side'),far:tr('Дальний край','Far side'),side:tr('Боковой ход','Side passage'),
   mate:tr('Верхняя кабина','Upper car'),bay:tr('Нижняя кабина','Lower car'),dock:tr('Запасной причал','Alternate dock'),
   low:tr('Нижний пролёт','Lower span'),other:tr('Второй пост','Second post'),cell:tr('Камера','Cell'),
   old:tr('Вход в воспоминание','Memory entrance'),event:tr('Место события','Scene of the event')
 };
 const node=(key,x,y=z,h=0,r=1.06,label=stops[key])=>d.node(key,x,y,h,label,r);
 const two=(x=7,x2=17,h=0,h2=0)=>{
    node(u,x,z,h);node(v,x2,z,h2);
    d.go(c,u);d.go(v,b);
 };
 const mid=(x=12,h=0)=>node(m,x,z,h,1.31,tr('Пост управления','Control point'));
 const token=(where,key,ru,en,o={})=>d.take(where,key,ru,en,o);
 const use=(where,ru,en,key='open',opt={})=>token(where,key,ru,en,opt);
 const press=(where,ru,en,key,extra={})=>d.use(where,tr(ru,en),{flip:[key],...extra});
 const branch=(from,x=8,y=11.76,h=.0,name='side')=>{
   node(name,x,y,h);d.go(from,name,{w:1.52,mat:'gravel'});return name;
 };
 const open=(from=c,to=b,flag='open',opts={})=>d.gate(from,to,flag,{mat:'paving',...opts});
 const winch=(x=12)=>{d.post(x,8.46,-2,1.43,'steel',.32);d.block(x,8.46,1.13,.62,.4,.62,'brass')};
 const goal=(x=12,h=.22,mat='brass',o={})=>d.block(x,z+.7,h,.47,.46,.62,mat,o);
 const switchAt=(at,ru,en,flag)=>press(at,ru,en,flag);
 const walk=(a,b,opt={})=>d.go(a,b,{mat:'paving',...opt});
 const offer=(key,ru,en,label)=>{token(c,key,ru,en);use(c,label[0],label[1],'open',{need:[key]});open()};
 switch(k){
 case null:walk(c,b,{via:[[10,8,.37],[15,7.7,.19]]});arch(d,12,8,.28);break;
 case 'indexer':{
   two(7,16);node('dock',16,11,.54);
   walk('dock',b,{w:1.61});
   for(const n of [u,v,'dock'])switchAt(n,'Сменить причал','Change dock','dockB');
   walk(u,v,{not:['dockB'],style:{hide:'dockB'},mat:'steel'});
   walk(u,'dock',{need:['dockB'],style:{show:'dockB'},mat:'steel'});winch(6.7);break;
 }
 case 'invert-deck':
   two();for(const n of [u,v])switchAt(n,'Повернуть настил','Turn the deck','face');
   walk(u,v,{need:['face'],style:{show:'face'},mat:'oak'});
   d.block(12,z,-.23,8.02,1.96,.72,'red',{physics:'barrier',hide:'face'});break;
 case 'redirect':
   mid();walk(c,m);
   use(c,'Направить поток на перегородку','Divert the current to the partition','aimed');
   use(m,'Поднять заслонку из ниши','Raise the sluice from cover','open',{need:['aimed']});
   open(m,b,'open',{block:{mat:'brick'}});
   d.block(12,8.51,-.03,9.1,.42,.38,'water',{show:'aimed'});
   d.block(11,8.53,-.14,2.66,.46,1.92,'stone');break;
 case 'counterweight':
   two(7,15,0,2.8);
   node('mate',7,11,2.8);node('bay',15,11,0);
   walk(c,'mate');walk('bay',b);
   for(const p of [u,'mate',v,'bay'])press(p,'Вызвать противовес','Call counterweight','up');
   d.ride(u,v,{not:['up'],set:['up'],back:{need:['up'],not:[],set:[],clear:['up']}});
   d.ride('mate','bay',{not:['up'],set:['up'],back:{need:['up'],not:[],set:[],clear:['up']}});
   for(const [x,y,h,isUp] of [[7,7,0,false],[15,7,2.8,true],[7,11,2.8,false],[15,11,0,true]])
     d.block(x,y,h-.12,2.24,2.23,.12,'copper',{[isUp?'show':'hide']:'up'});
   break;
 case 'under-lift':
   mid();walk(c,m);walk(m,b);
   for(const n of [c,b])press(n,'Вызвать кабину','Call the cabin','raised');
   for(const e of g.edges.filter(e=>e.owner===d.owner&&e.kind==='walk'))e.need=['raised'];
   d.block(12,z,0,3.12,2.77,2.26,'steel',{physics:'solid',hide:'raised'});
   d.block(12,z,2.47,3.12,2.77,2.26,'steel',{physics:'solid',show:'raised'});
   token(m,'under','Достать футляр из шахты','Collect the shaft case');break;
 case 'moving-target':
   mid();walk(c,m);walk(m,b);press(c,'Подать вагонетку','Dispatch trolley','arrived');
   for(const [x,o] of [[19,{hide:'arrived'}],[12,{show:'arrived'}]])goal(x,.14,'copper',o);
   token(m,'cargo','Забрать груз из вагонетки','Retrieve the load',{need:['arrived']});break;
 case 'power-budget':
   mid();walk(c,m);node('side',12,12);
   switchAt(m,'Перевести питание','Switch circuit','alternate');
   walk(m,b,{need:['alternate'],style:{show:'alternate'},mat:'brass'});
   walk(m,'side',{not:['alternate'],style:{hide:'alternate'},mat:'brass'});
   // The far consumer also has a local isolator. Losing either is recoverable.
   switchAt(b,'Вернуть питание','Return power','alternate');switchAt('side','Сменить линию','Change line','alternate');
   for(const [x,y,o] of [[14,7.83,{show:'alternate'}],[12.81,9,{hide:'alternate'}]])d.block(x,y,.17,.44,.45,.69,'light',o);
   break;
 case 'remote-release':
   branch(c);use('side','Потянуть дальнюю тягу','Pull the remote rod');
   d.block(10.7,10.2,.03,7.5,.16,.12,'copper');open(c,b,'open',{block:{t:.76}});break;
 case 'inside-control':
   mid();for(const n of [c,m,b])use(n,'Нажать местный привод','Use the local control');
   open(c,m,'open',{clear:['open']});open(m,b,'open',{clear:['open']});break;
 case 'drain':
   two(10,14,-2.16,-2.16);
   // Dry landings stay accessible at both ends. Guard the descending runs
   // while water covers the chamber.
   for(const e of g.edges.filter(e=>e.owner===d.owner))e.need=['dry'];
   for(const n of [c,b])use(n,'Спустить воду','Drain the lower level','dry');
   walk(u,v,{mat:'silt',need:['dry']});
   d.block(12,z,-2.52,9.3,3.54,2.32,'water',{hide:'dry',physics:'water'});
   for(const j of [-1,1])d.block(12,z+j*1.92,-2.73,8,.48,2.93,'stone');
   break;
 case 'power-cut':
   branch(c,8,11.7);
   use('side','Разомкнуть цепь','Disconnect the feed');
   use(c,'Сбить рубильник издали','Trip the breaker at range','open',{aim:d.point(8,11.7,.79)});
   open(c,b,'open',{block:{mat:'light'}});winch(8);break;
 case 'remove-hazard':
   branch(c,8,11.8,1.23);use('side','Перекрыть подачу пара','Shut off steam');
   open(c,b,'open',{block:{mat:'red'}});for(const x of [9,12,15])goal(x,.04,'foam',{hide:'open'});break;
 case 'release-event':
   mid();walk(c,m);token(m,'task','Завершить службу','Finish the duty');open(m,b,'task');break;
 case 'obstruction':
   mid(10);walk(c,m);token(m,'clear','Убрать завал','Clear fallen beams');
   use(m,'Повернуть освобождённый ворот','Turn the freed winch','open',{need:['clear']});
   for(const h of [.04,.42,.8])d.block(11,8.14,h,.81,.53,.41,'oak',{hide:'clear'});
   open(m,b);break;
 case 'breach':
   mid(10);walk(c,m);use(m,'Пробить треснувшую кладку','Break the cracked wall');
   open(m,b,'open',{block:{mat:'brick',t:.18}});break;
 case 'break-link':
   use(c,'Сбросить старый пролёт','Release the old span','lost');
   walk(c,b,{not:['lost'],style:{hide:'lost'},mat:'timber'});
   walk(c,b,{need:['lost'],via:[[9,11,-1.46],[16,11,-1.5]],mat:'basalt'});break;
 case 'grown-link':
   two(8,16);use(u,'Восстановить опоры','Grow supports','grown');
   walk(u,v,{need:['grown'],style:{show:'grown'},mat:'moss',w:1.82});
   for(const x of [9,11,13,15])d.post(x,z,-5.25,-.16,'bark',.6,{show:'grown'});break;
 case 'raise-network':
   mid(12,1.2);node('low',12,11,-1.2);
   for(const n of [c,b])press(n,'Поднять оба пролёта','Raise both spans','high');
   for(const [at,flag] of [[m,true],['low',false]])for(const end of [c,b])walk(end,at,
      flag?{need:['high'],style:{show:'high'}}:{not:['high'],style:{hide:'high'}});
   break;
 case 'timed-gate':
 case 'temporary':{
   const long=k==='timed-gate',time=long?10:8;
   for(const at of [c,b])use(at,long?'Запустить отсчёт':'Включить резерв',long?'Start countdown':'Connect reserve','window',{timer:time});
   g.temporary.push('window');
   open(c,b,'window',{within:6,ticks:6,block:{mat:long?'gate':'light'}});
   for(const at of [c,b])d.edge(at,at,{kind:'rest',need:['window'],ticks:time,seconds:time,label:tr('Дождаться закрытия','Wait until closed')});
   break;
 }
 case 'timing':
   for(const at of [c,b])d.edge(at,at,{kind:'rest',flip:['aligned'],seconds:3,label:tr('Дождаться совпадения','Wait for alignment')});
   walk(c,b,{need:['aligned'],clear:['aligned'],style:{show:'aligned'},mat:'steel'});
   d.block(12,z+2,-.31,11,1.87,.31,'steel',{hide:'aligned'});break;
 case 'timed-network':
   mid();node('other',11,12);
   walk(c,m);walk(c,'other');walk(m,'other');
   for(const p of [c,m,'other'])d.use(p,tr('Подать сигнал','Start signal'),{timer:16,set:['pulse'],clear:['one','two']});
   g.temporary.push('pulse','one','two');
   token(m,'one','Отметить пост','Signal post one',{need:['pulse'],within:1});
   token('other','two','Отметить площадку','Signal post two',{need:['pulse'],within:1});
   use(m,'Принять оба сигнала','Accept both signals','open',{need:['one','two'],within:1});
   open(m,b);break;
 case 'glass-start':
   mid(10);walk(c,m);use(m,'Разбить смотровую вставку','Break viewing pane');
   open(m,b,'open',{block:{mat:'glass',t:.2}});goal(16,.1,'gold');break;
 case 'lost-network':
   mid(11);walk(c,m);walk(m,b);
   d.teleport(c,b,{not:['lost']});d.teleport(b,c,{not:['lost']});
   use(b,'Отключить остановки','Cut service','lost');d.use(m,tr('Восстановить пересадку','Restore transit'),{need:['lost'],clear:['lost']});
   for(const x of [3,21])goal(x,.13,'teal',{hide:'lost'});break;
 case 'changed-floor':
   walk(c,b,{not:['shifted'],style:{hide:'shifted'}});
   walk(c,b,{need:['shifted'],style:{show:'shifted'},via:[[8,9.9,1.15],[15,9.9,1.32]],mat:'basalt'});
   use(b,'Сменить уровень','Raise the floor','shifted');break;
 case 'changed-view':
   walk(c,b,{via:[[13,7.45,.57]]});use(b,'Поднять ставни','Lift shutters','visible');
   d.block(11,9,.38,3,.2,2.75,'wood',{hide:'visible',physics:'solid'});
   d.block(11,10,.5,.48,.45,2.56,'light',{show:'visible'});
   token(c,'read','Прочесть указатель','Read the sign',{need:['visible'],aim:d.point(11,10,1.52)});break;
 case 'invitation':
   mid();token(c,'pass','Получить приглашение','Get invitation');
   open(c,m,'pass');token(m,'inner','Зарегистрироваться','Register locally');open(m,b,'inner');break;
 case 'affiliation':
   for(const at of [c,b])press(at,'Сменить роль в карауле','Change watch duty','guard');
   open(c,b,'guard',{block:{mat:'bronze'}});break;
 case 'favour':
   branch(c);token(c,'ask','Выслушать просьбу','Hear the request');
   token('side','help','Помочь общине','Assist the community',{need:['ask']});
   use(c,'Принять разрешение','Receive leave','open',{need:['help']});open();break;
 case 'price-bypass':
   branch(c,6,11.4);token('side','coin','Поднять монету','Pick up coin',{not:['coin','open']});
   use(c,'Внести пошлину','Pay toll','open',{need:['coin'],clear:['coin']});
   open();walk('side',b,{via:[[15,12,.85]],w:1.38,mat:'gravel'});break;
 case 'bargain':
   branch(c);token('side','goods','Найти припасы','Find supplies');
   use(c,'Обменять припасы на проводника','Trade for a guide','open',{need:['goods'],clear:['goods']});
   open();d.use(c,tr('Отказаться','Decline'),{not:['open','refused'],set:['refused']});break;
 case 'rendezvous':
   branch(c,8,11);token(c,'call','Подать знак','Hail ferry');
   use('side','Встретить перевозчика','Meet the boatman','open',{need:['call']});
   open();winch(7);break;
 case 'spoken-gate':
   mid(9);walk(c,m);
   token(c,'phrase','Выучить отзыв','Learn the response');
   use(m,'Произнести отзыв','Speak the response','open',{need:['phrase']});
   open(m,b,'open',{block:{mat:'oak'}});break;
 case 'overhear':
   branch(c,9,11.67,1.77);token('side','heard','Услышать знак','Listen from the balcony',{listener:d.point(13,z,1.65)});
   use(c,'Повторить услышанное','Repeat the sign','open',{need:['heard']});open();break;
 case 'escort':
   token(b,'escorted','Освободить пленника','Free the prisoner',{not:['escorted','arrived']});
   token(c,'arrived','Передать человека проводнику','Meet the guide',{need:['escorted'],clear:['escorted']});
   g.escort='escorted';
   walk(c,b,{w:2.36,mat:'paving',escort:'escorted'});
   walk(c,b,{via:[[8,11,.67],[15,11,.56]],w:1.1,not:['escorted']});(g.required??=[]).push('arrived');break;
 case 'knowledge':
   branch(c);token('side','answer','Прочесть загадку','Read the riddle');
   use(c,'Назвать верный ответ','Supply the right answer','open',{any:[['answer'],['known']]});
   open();break;
 case 'distributed-clue':
   branch(c);token('side','first','Снять оттиск','Take an impression');
   token(c,'second','Сравнить даты','Compare dates');
   use(c,'Сопоставить фрагменты','Combine clues','open',{need:['first','second']});open();break;
 case 'registry':
   branch(c);token('side','address','Сверить адрес по журналу','Look up the address');
   token(c,'identity','Подтвердить полномочия','Show credentials');open(c,b,'identity');
   token(b,'recipient','Выбрать получателя','Identify the recipient',{need:['address']});break;
 case 'perimeter-key':
   branch(c,14,12.2);token('side','key','Взять ключ с заднего двора','Get yard key');open(c,b,'key');break;
 case 'supply-key':
   mid(12);walk(c,m);token(c,'sent','Передать свёрток через решётку','Pass a parcel through the grille');
   token(m,'parcelKey','Получить вложенный ключ','Receive the enclosed key',{need:['sent']});
   open(m,b,'parcelKey');d.block(10,8.56,-.12,3,.3,1.53,'iron');break;
 case 'fitted-token':
   mid(12);walk(c,m);token(c,'plate','Взять фигурную пластину','Pick up shaped plate');
   use(m,'Вставить пластину в гнездо','Fit the plate in the recess','open',{need:['plate']});
   open(m,b);goal(12,.12,'brass');goal(3,.12,'brass');break;
 case 'compound-key':
   branch(c);token(c,'seal','Взять печать','Take seal');token('side','key','Взять ключ','Get key');
   use(c,'Предъявить оба предмета','Present both items','open',{need:['seal','key']});open();break;
 case 'typed-lock':
   mid();token(c,'bronze','Взять бронзовый ключ','Collect bronze key');
   token(c,'steel','Взять стальной ключ','Collect steel key');
   open(c,m,'bronze',{block:{mat:'bronze'}});open(m,b,'steel',{block:{mat:'steel'}});break;
 case 'wearable':
   token(c,'uniform','Забрать форму','Collect the uniform');
   for(const at of [c,b])d.use(at,tr('Сменить одежду','Change clothes'),{need:['uniform'],flip:['worn']});
   open(c,b,'worn',{block:{mat:'iron'}});break;
 case 'distributed-signal':
   branch(c,9,12.04);token('side','north','Запустить северную линию','Send northern signal');
   token('a','south','Запустить южную линию','Send southern signal');
   use(c,'Свести сигналы','Combine signals','open',{need:['north','south']});open();
   goal(5,.06,'light',{show:'north'});goal(6,.06,'light',{show:'south'});break;
 case 'local-set':
 case 'accumulate':{
   const list=['firstMark','secondMark','thirdMark'];
   for(const [i,key] of list.entries()){
     const id=branch(c,2+i*4,11.44+i%2,.16*i,'task'+i);
     g.labels[id]=tr('Место сбора ','Collection point ')+(i+1);
     token(id,key,'Внести часть '+(i+1),'Contribute part '+(i+1));
   }
   use(c,'Сверить собранное','Tally contributions','open',k==='accumulate'?{threshold:2,count:list}:{need:list});
   open();break;
 }
 case 'carry':
   branch(c,9,11);g.cargo='crate';
   token('side','crate','Взять груз','Pick up crate',{not:['crate','open'],clear:['dropped']});
   d.use(c,tr('Вернуть груз на склад','Send load back'),{need:['crate'],clear:['crate'],set:['dropped']});
   use(c,'Вставить груз в подъёмник','Load the lift','open',{need:['crate'],clear:['crate']});
   for(const e of g.edges.filter(e=>e.owner===d.owner))if(e.kind==='walk')e.cargo='crate';
   open();break;
 case 'remote-hit':
   two(8,16);use(u,'Задеть дальний фиксатор','Strike distant latch','open',{aim:d.point(16,7,.87)});
   d.block(16,7.25,.14,.37,.49,1.12,'red',{hide:'open'});walk(u,v,{need:['open'],style:{show:'open'}});break;
 case 'tool-hint':
   mid();walk(c,m);
   token(c,'practice','Опробовать рычаг','Try practice lever');
   use(m,'Применить рычаг','Apply leverage','open',{need:['practice']});open(m,b);
   for(const x of [3,12])goal(x,.14,'copper');break;
 case 'capture':
   mid(13);walk(c,m);walk(m,b);
   node('cell',11,12,-1);token(c,'wanted','Принять риск задержания','Risk arrest');
   d.teleport(c,'cell',{need:['wanted'],clear:['wanted']});walk('cell',b,{reverse:false});
   arch(d,11,12,-1,2.35,'iron');break;
 case 'portal-surface':
   two(7,17);d.teleport(u,v);d.teleport(v,u);
   for(const x of [7,17]){arch(d,x,z);d.block(x,z,0,.08,2.11,2.41,'glass')}
   break;
 case 'register':
   walk(c,b,{via:[[7,11,.71],[17,12,1.17]],mat:'gravel'});
   token(b,'knownStop','Зарегистрировать остановку','Register arrival');
   d.teleport(c,b,{need:['knownStop']});d.teleport(b,c,{need:['knownStop']});goal(21);break;
 case 'relay':
   node('relay',12,10,2.2,1.63,tr('Пересадка','Interchange'));
   for(const n of [c,b]){d.teleport(n,'relay');d.teleport('relay',n)}
   arch(d,12,10,2.2);break;
 case 'memory':
   mid();walk(c,m);token(c,'ring','Взять памятную вещь','Pick up keepsake');
   node('old',12,7,4.33);node('event',17,7,4.33);
   d.teleport(m,'old',{need:['ring']});d.teleport('old',m);
   walk('old','event',{mat:'ivory'});token('event','remembered','Вспомнить знак','Recall sign');
   open(m,b,'remembered');break;
 case 'state-bypass':
   for(const at of [c,b])switchAt(at,'Дождаться отлива','Wait for a tide change','ebb');
   walk(c,b,{via:[[9,11,.94],[16,11,.94]],mat:'brick'});
   walk(c,b,{need:['ebb'],style:{show:'ebb'},mat:'silt'});
   d.block(12,7,-.7,8,2.28,.96,'water',{hide:'ebb',physics:'water'});break;
 case 'time-shift':
   two(8,16);open(u,v,'removed',{block:{mat:'stone'}});
   for(const at of [u,v])d.use(at,tr('Сменить эпоху на месте','Shift period in place'),{flip:['past']});
   // The same XYZ remains safe at the two stations. Occupied points between
   // them cannot switch, so the old alignment must actually be walked.
   walk(u,v,{need:['past'],via:[[10,10,.35],[14,10,.35]],style:{show:'past'},mat:'ivory'});
   token(v,'removed','Убрать опору в прошлом','Remove support in the past',{need:['past']});
   d.block(12,10,0,1.35,2.48,2,'brick',{hide:'past',physics:'barrier'});
   break;
 default:throw Error('Unknown threshold '+k);
 }
 if(g.temporary.length)for(const e of g.edges)if(e.kind==='walk'&&!e.ticks)e.ticks=Math.max(1,Math.ceil(e.length/3.5));
}
module.exports={gate};
