(()=>{
'use strict';
const {$,esc,icon,btn,init,option,actionIcon,notify}=UI;
const clamp=(n,a,b)=>Math.max(a,Math.min(n,b)),rad=Math.PI/180;
const canvas=$('right'),area=$('viewport'),right=Draw3D.raster(canvas),left=Draw3D.raster($('left'));
let lang=WORLDS[0].language||'ru',wi=0,i,past,w,s,field,walker,selected='world',tab='info',flags=new Set(),query='',mode='orbit';
let view,fly,look,compare=false,diff=null,tintChanges=false,cut=false,mono=false,night=false,marks=false,roofLevel=0,showZones=true;
let divider=50,replaying=null,frame=0,lastTime=0,moving=false,dirty=false,settled=0,resizeTime=0;
let mesh,priorMesh,nearest=null,drag=null,unknown=[],only=new Set();
const keys=new Set(),cache=new WeakMap(),cuts=new WeakMap(),viewport=()=>area.getBoundingClientRect();
const t=(ru,en)=>lang==='ru'?ru:en;
let present,walkControls=null;
const routes=AtlasRoutes.create({t,active:()=>mode==='routes',refresh,invalidate,frame:routeView});
function routeView(points,size=null,preserve=false,close=false){
 const r=viewport(),yaw=preserve?view.yaw:close?-.46:-.22,pitch=preserve?view.pitch:close?-.79:-1.025;
 const cs=Math.cos(yaw),sn=Math.sin(yaw);
 const xs=points.map(q=>q[0]*cs+q[1]*sn),ys=points.map(q=>q[1]*cs-q[0]*sn),zs=points.map(q=>q[2]);
 const mid=v=>(Math.min(...v)+Math.max(...v))/2,span=v=>Math.max(...v)-Math.min(...v);
 const tx=mid(xs),ty=mid(ys),ratio=r.width/Math.max(1,r.height);
 const measure=Math.max(span(xs)*1.23+9,(span(ys)*Math.abs(Math.sin(pitch))+span(zs)*.62+12)*ratio*1.25);
 view={target:[tx*cs-ty*sn,ty*cs+tx*sn,mid(zs)],yaw,pitch,span:size||Math.max(14,measure)};
}
const get=s=>{if(!cache.has(s))cache.set(s,Studio.build(s));return cache.get(s)};
const now=()=>i===w.snapshots.length-1,year=p=>p.year!=null?String(p.year):t('Этап ','Stage ')+(w.phases.indexOf(p)+1);
const clipped=scene=>{if(!cuts.has(scene))cuts.set(scene,Studio.build(scene,true));return cuts.get(scene)};
const changed=()=>{
 diff=compare?Session.difference(w.snapshots[past],s):null;
 priorMesh=compare?get(w.snapshots[past]):null;
 unknown=[...new Set([...mesh.unknown,...(priorMesh?.unknown||[])])];
};
let bookmark=null;
function home(){bookmark=null;
 if(mode==='routes'){routes.fitScene();return}
 if(w.exploration&&now()){
   const points=RouteLab.models(w.exploration).flatMap(g=>Object.values(g.nodes));
   for(const z of Object.values(w.layout))for(const j of [0,2])points.push([z.bounds[j],z.bounds[j+1],z.center[2]]);
   routeView(points);$('sight').value='all';return;
 }
 const b=Session.bounds(w),a=viewport(),ratio=a.width/Math.max(1,a.height);
 const span=Math.max((b.width+.21*b.depth+12)*1.08,(b.depth+.24*b.width+23)*.86*ratio);
 view={target:b.target.slice(),span,yaw:-.245,pitch:-.80};
 $('sight').value='all';
}
function refreshControls(){
 document.documentElement.lang=lang;
 $('world').innerHTML=WORLDS.map((a,n)=>option(n,a.label||a.title,wi===n)).join('');
 $('world').title=w.story;
 $('bookIcon').innerHTML=icon('map');$('focusIcon').innerHTML=icon('eye');
 const modes=[['orbit','map',t('Обзор','Orbit')],['fly','fly',t('Полёт','Fly')],['walk','walk',t('Прогулка','Walk')],['inspect','examine',t('Осмотр','Inspect')]];
 if(w.exploration)modes.push(['routes','route',t('Анализ','Analyze')]);
 $('modes').innerHTML=modes.map(([k,g,n])=>btn('mode:'+k,n,g,mode===k?'on':'',true,'aria-pressed="'+(mode===k)+'"')).join('');
 init('open',t('Открыть','Open'),'open',true);init('help',t('Управление','Controls'),'help');
 init('sidebar',t('Панель сведений','Inspector'),'panel');
 $('lang').textContent=lang==='ru'?'EN':'RU';$('lang').title=t('English interface','Русский интерфейс');
 $('layers').innerHTML=btn('cut',t('Кровли и перекрытия · X','Cut roofs · X'),'roof',cut?'on':'',false)
   +btn('marks',t('Метки находок · M','Discovery markers · M'),'pin',marks?'on':'',false)
   +btn('filters',t('Слои и фильтры','Layers & filters'),'layers',$('tools').hidden?'':'on',false)+'<hr>'
   +btn('night',t('Ночное освещение','Night'),'moon',night?'on':'',false)+btn('mono',t('Проверить без цвета','Grayscale'),'mono',mono?'on':'',false);
 $('zoom').innerHTML=btn('plus',t('Приблизить','Zoom in'),'plus','',false)+btn('minus',t('Отдалить','Zoom out'),'minus','',false)+'<hr>'+btn('home',t('Весь мир · H','Frame world · H'),'home','',false);
 $('sight').innerHTML=option('all',t('Весь мир','Whole world'))+
 (mode==='inspect'&&selected!=='world'?option('object',s.entities[selected]?.name,!bookmark):'')+s.views.map((v,n)=>option(n,v.name,v.owner===bookmark)).join('');
 $('sights').hidden=compare||mode==='walk'||mode==='routes'||!!replaying;
 $('walkFocus').hidden=mode!=='walk'&&mode!=='fly';
 canvas.classList.toggle('examine',mode==='inspect');
 const label={orbit:t('Вращение · левая кнопка     Сдвиг · правая     Масштаб · колесо','Drag to rotate · Right drag to pan · Scroll to zoom'),
   inspect:t('Выберите объект на карте или в списке','Pick any object on the map or in the directory'),
   fly:t('WASD · движение   Q / E · высота   Мышь · взгляд','WASD · movement   Q / E · height   Drag · look'),
   walk:t('WASD · идти    Мышь · взгляд    E · действие    R · к началу','WASD · walk    Drag · look    E · interact    R · return')};
 $('caption').textContent=replaying?'':label[mode]||'';
 $('timeLabel').textContent=t('История места','Site history');
 init('compare',t('Сравнить','Compare'),'compare',true);$('compare').classList.toggle('on',compare);
 $('compare').disabled=w.phases.length<2;
 $('ticks').innerHTML=w.phases.map((p,j)=>'<button data-cmd="era:'+j+'" class="tick '+(j===i?'on':'')+'" title="'+esc(p.name+' · '+p.event)+'" aria-pressed="'+(j===i)+'"><b>'+esc(year(p))+'</b><i></i><small>'+esc(p.name.split(' · ').at(-1))+'</small></button>').join('');
 $('before').hidden=$('current').hidden=$('divider').hidden=!compare;
 $('prior').innerHTML=w.phases.map((p,j)=>j===i?'':option(j,year(p)+' · '+p.name,past===j)).join('');
 $('current').textContent=year(s.phase)+' · '+s.phase.name;
 if(compare)updateDivider();
 $('tabs').innerHTML=[['info',t('Сведения','Details')],['places',t('Объекты','Objects')],['check',t('Проверка','Checks')]].map(([k,t])=>'<button data-cmd="tab:'+k+'" class="'+(k===tab?'on':'')+'">'+t+'</button>').join('');
 $('foot').innerHTML='<span>'+icon(unknown.length?'trace':'ok')+' '+(unknown.length?t('Есть ограничения','Some limits'):t('Локальный мир','Offline world'))+'</span><span>1 H · '+t('рост героя','hero height')+'</span>';
 routes.controls();tools();
}
function tools(){
 const toggle=(id,txt,checked)=>'<label><input type="checkbox" data-layer="'+esc(id)+'" '+(checked?'checked':'')+'>'+esc(txt)+'</label>';
 const kinds=[...new Set(Object.values(s.actions).map(a=>a.kind))];
 const describe=Inspector.describe(context());
 $('tools').innerHTML='<h3>'+t('Слои','Layers')+'</h3>'+toggle('zones',t('Подписи зон и переходов','Labels'),showZones)
   +toggle('cut',t('Снять крыши','Remove roofs'),cut)+toggle('ground',t('Только первый ярус','Ground floor only'),roofLevel===1)
   +toggle('marks',t('Все находки','Discoveries'),marks)
   +kinds.map(k=>toggle('filter:'+k,describe.word(k),!only.has(k))).join('')+
   btn('filters',t('Закрыть','Close'),'x','',true);
}
function context(){return {w,s,i,t,lang,tab,selected,query,flags:now()?flags:new Set(),unknown,tint:tintChanges,compare,diff,past}}
function card(reset=true){
 const body=$('content'),top=body.scrollTop;
 body.innerHTML=routes.active()?routes.card():Inspector.describe(context()).html();body.scrollTop=reset?0:top;
}
function refresh(reset=true){refreshControls();card(reset);invalidate()}
function setPhase(j,preserve=false){
 if(!Number.isInteger(j)||!w.snapshots[j])return;
 if(replaying)endReplay();
 i=j;s=now()?present:w.snapshots[j];mesh=get(s);unknown=mesh.unknown;
 if(!now()&&mode==='routes'){routes.stop();mode='orbit';tab='info'}
 if(!now()&&(mode==='walk'||mode==='fly'))mode='orbit';
 if(!s.entities[selected]){
   if(selected!=='world')notify(t('В этом срезе объект отсутствует.','Object absent in this period.'));
   selected='world';
 }
 if(past===j||past==null||!w.snapshots[past])past=j>0?j-1:1;
 field=new Motion.Field(s,now()?flags:new Set());
 changed();if(!preserve||!view)home();
 refresh();
}
function start(n){
 const data=RouteLab.validate(Session.validate(WORLDS[n]));if(replaying)endReplay();
 present=RouteLab.project(data);routes.reset(data);
 w=data;wi=n;compare=false;past=null;marks=false;only.clear();cut=false;roofLevel=0;
 tab='info';selected='world';query='';mode='orbit';flags=new Set(data.exploration?.main.initial||[]);
 setPhase(w.snapshots.length-1);
 resetWalk();
}
function resetWalk(){
 const actual=present;
 const f=new Motion.Field(actual,flags),p=actual.nodes[actual.start].at;
 walker=new Motion.Walker(f,f.settle(p)||p,w.exploration?RouteMotion.kit(actual.player,flags):actual.player);
 walkControls=w.exploration?new RouteLab.Controls(w,actual,walker):null;
 look={yaw:0,pitch:-.04};
}
function frameView(n){
 mode=mode==='inspect'?'inspect':'orbit';
 if(n==='object'){focus(selected);return}
 if(n==='all'||!s.views[n])home();
 else{
   const a=s.views[n],q=viewport();bookmark=a.owner;
   view={target:a.at.slice(),yaw:a.yaw,pitch:a.pitch,span:a.span*Math.max(1,q.width/q.height*.72)};
   cut=['level','room','cave'].includes(s.entities[a.owner]?.kind);if(!cut)roofLevel=0;
 }
 refresh(false);$('sight').value=n;
}
function focus(id){
 bookmark=null;
 const e=s.entities[id];if(!e)return;
 if(e.kind==='world'||e.kind==='region'){mode='orbit';home();refresh(false);return}
 if(e.kind==='zone'){const z=s.sites.find(z=>z.owner===id);view={target:[e.at[0],e.at[1]-5,e.at[2]+1.4],yaw:.31,pitch:-.91,span:(z.bounds[2]-z.bounds[0])*1.46};mode='inspect';refresh(false);return}
 const at=s.views.findIndex(x=>x.owner===id);
 if(at>=0){frameView(at);return}
 const kind=e.kind;
 let up=e,inside=false,lower=false;
 while(up){inside=inside||['interior','room','level','door'].includes(up.kind);lower=lower||up.level===-1;up=s.entities[up.parent]}
 cut=inside;
 const close=['poi','item','machine','gate','marker','finish','basin'].includes(kind);
 mode='inspect';view={target:[e.at[0],e.at[1],e.at[2]+(close?.61:.88)],yaw:.23,pitch:inside?-1.19:-.65,span:close?9:21};
 if(lower)view.pitch=-1.42;
 if(e.kind==='item'||e.action&&s.actions[e.action]?.item){
   const body=s.parts.find(p=>p.owner===(s.actions[e.action]?.carrier||e.id)&&p.type==='prop');
   if(body){view.yaw=(body.angle||0)+.31;view.pitch=-.38;view.span=e.role==='statue'?8:5.9;view.target=[body.p[0],body.p[1],body.p[2]+body.size[2]*.54]}
 }
 refresh(false);
}
function take(id,open=true){
 if(!Object.hasOwn(s.entities,id))return;
 if(s.entities[id].kind==='passage'&&routes.pick(id)){
   selected=id;if(mode!=='routes')setMode('routes');refresh();return;
 }
 if(mode==='routes'){routes.stop();mode='inspect'}
 selected=id;tab='info';if(open)document.querySelector('main').classList.remove('full');
 refresh();
}
function setMode(next){
 if(!['orbit','inspect','fly','walk','routes'].includes(next))return;
 if(next==='routes'&&!w.exploration)return;
 if(replaying)endReplay();
 if(mode==='routes'&&next!=='routes'){routes.stop();tab='info';selected='world';showZones=true}
 if(next==='routes'){
   compare=false;if(!now())setPhase(w.snapshots.length-1);
   mode=next;tab='routes';showZones=false;cut=true;roofLevel=0;marks=false;
   $('tools').hidden=true;keys.clear();changed();routes.enter();refresh();return;
 }
 if(next==='walk'||next==='fly'){
   compare=false;changed();
   if(next==='walk'&&!now())setPhase(w.snapshots.length-1,true);
   if(next==='walk'){roofLevel=0;cut=false;showZones=false}
   if(next==='fly'&&mode!=='fly'){
     const from=mode==='walk'?[walker.p[0],walker.p[1],walker.p[2]+.81]:view.target.map((x,i)=>x+[0,Math.min(14,view.span*.31),Math.min(11,view.span*.25)][i]);
     fly={target:from,yaw:mode==='walk'?look.yaw:0,pitch:mode==='walk'?look.pitch:-.53,span:0};
   }
 }else if(mode==='walk'||mode==='fly')showZones=true;
 mode=next;keys.clear();refresh(false);
}
function camera(){
 if(routes.eye)return Session.camera(routes.eye,'walk');
 if(mode==='walk')return Session.camera({target:[walker.p[0],walker.p[1],walker.p[2]+.838],...look},'walk');
 if(mode==='fly')return Session.camera(fly,'fly');
 return Session.camera(view);
}
function updateDivider(){
 $('divider').style.left=divider+'%';
 $('slider').setAttribute('aria-valuenow',Math.round(divider));invalidate();
}
function compareTime(){
 if(w.snapshots.length<2)return;
 if(replaying)endReplay();
 if(mode==='walk'||mode==='fly')setMode('orbit');
 compare=!compare;
 if(compare){tab='check';if(i===past)past=i?i-1:1}
 changed();refresh();
}

function labelLayer(cam,rect,scale){
 const el=$('labels'),boxes=[];
 if(routes.active()){
   el.innerHTML='';routes.paint(right.project,rect,scale);return;
 }
 let html='';
 function label(pos,name,id,cls,num='',glyph=''){
   const [a,b,z]=right.project(...pos);if(cam.mode!=='orbit'&&z<.4)return;
   let x=a/scale,y=b/scale;
   if(x<4||x>rect.width-4||y<14||y>rect.height-4)return;
   const dot=cls.includes('dot');
   const W=dot?28:Math.min(290,name.length*(cls.includes('zone')?8.3:6.7)+(num?55:40));
   const H=dot?31:38;
   x=clamp(x,W/2+3,rect.width-W/2-3);
   const overlaps=(dy)=>boxes.some(o=>Math.abs(x-o.x)<(W+o.w)*.5&&Math.abs(y-dy-o.y)<H);
   let shift=0;
   while(overlaps(shift)&&shift<132)shift+=39;
   if(y-shift<47||shift>121){if(!dot)return;shift=0}
   boxes.push({x,y:y-shift,w:W});
   html+='<button class="mapLabel '+cls+'" data-take="'+esc(id)+'" style="left:'+x.toFixed(1)+'px;top:'+y.toFixed(1)+'px" title="'+esc(name)+'" aria-label="'+esc(name)+'"><span class="tag">'+
     (num?'<b>'+esc(num)+'</b>':'')+(glyph?icon(glyph):'')+(dot?'':esc(name))+'</span><i style="height:'+(shift+17)+'px"></i></button>';
 }
 if(!compare&&!replaying){
   if(marks)for(const a of Object.values(s.actions)){
     if(only.has(a.kind))continue;
     label([a.at[0],a.at[1],a.at[2]+.45],a.name,a.owner,'point'+(flags.has(a.id)?' done':'')+(cam.span>96||cam.mode!=='orbit'?' dot':''),'',actionIcon(a.kind));
   }
   if(marks&&s.exploration)for(const g of RouteLab.models(s.exploration))for(const a of g.marks){
      if(!['ability','handle','find','gate','trace','cue'].includes(a.kind))continue;
      const title=a.label||g.elements[a.owner]?.name||s.entities[a.owner]?.name||'';
      label([a.at[0],a.at[1],a.at[2]+.46],title,a.owner,'point'+(flags.has(a.when)?' done':'')+' dot','',
        a.kind==='find'?'chest':a.kind==='gate'?'latch':a.kind==='cue'?'trace':'pin');
   }
   if(showZones&&cam.mode==='orbit'&&view.span>43){
     for(const z of s.sites){
       const e=s.entities[z.owner],d=z.programme;
       label([e.at[0],e.at[1]-.61*d.d,e.at[2]+d.rise+4],e.name,z.owner,'zone',String(e.number).padStart(2,'0'));
     }
     if(!marks)for(const a of s.links){
       const p=a.path[a.kind==='channel'?4:5];
       label([p[0],p[1],p[2]+.57],a.name,a.owner,'route','','route');
     }
   }
 }
 if(replaying){
   const [x,y]=right.project(...view.target);
   html+='<span style="display:block;position:absolute;left:'+(x/scale-7)+'px;top:'+(y/scale-7)+'px;width:14px;height:14px;border:3px solid white;background:#d55535;border-radius:50%;box-shadow:0 0 0 4px #d5553566,0 2px 4px #0007"></span>';
 }
 el.innerHTML=html;
}
function draw(){
 if(!s)return;
 const rect=viewport(),cam=camera();
 if(rect.width<1||rect.height<1)return;
 const mult=moving||replaying?.run||routes.running?Math.min(1,830/rect.width):Math.min(1.48,1690/rect.width);
 const wide=Math.round(rect.width*mult),high=Math.round(rect.height*mult);
 const sliced=cut&&!routes.eye&&!routes.roof;
 const renderOne=(r,scene,geo,fl,shadows,changes)=>{
   r.draw(cam,(sliced?clipped(scene):geo).batches,{
     w:wide,h:high,close:mode==='inspect'&&view.span<16,selected:routes.active()?routes.selected||null:scene.entities[selected]?selected:null,mono,shadow:true,shadowKey:shadows,
     light:night?'moon':'day',diff:tintChanges&&changes||null,
     show:m=>Motion.active(m,fl)&&!(sliced&&['roof','lid'].includes(m.layer))&&!(!routes.eye&&roofLevel&&m.level>0)
   });
 };
 const mainFlags=routes.active()?routes.flags:now()?flags:new Set(),key=i+'.'+sliced+'.'+(routes.eye?0:roofLevel)+'|'+[...mainFlags].join('|');
 renderOne(right,s,mesh,mainFlags,key,diff?.plus);
 if(compare){
    renderOne(left,w.snapshots[past],priorMesh,new Set(),'past.'+past+'.'+cut+'.'+roofLevel,diff?.minus);
    right.blendSplit(left,divider*.01);
 }
 $('needle').setAttribute('transform','rotate('+(-cam.yaw/rad)+' 34 34)');
 $('scale').hidden=cam.mode!=='orbit';
 if(cam.mode==='orbit'){
   const unit=Math.max(.1,view.span*95/rect.width);
   const n=10**Math.floor(Math.log10(unit)),size=n*(unit/n>=5?5:unit/n>=2?2:1);
   $('scale').querySelector('i').style.width=(rect.width*size/view.span)+'px';
   $('scale').querySelector('small').textContent=+size.toFixed(2)+' H';
 }
 labelLayer(cam,rect,wide/rect.width);
 const a=mode==='walk'?(walkControls?walkControls.closest():walker.field.nearest(walker.p)):null;
 if(a?.id!==nearest?.id||a?.count!==nearest?.count){nearest=a;$('action').hidden=!nearest;
   if(a)$('action').innerHTML='<kbd>E</kbd> '+esc(a.name)+(a.count>1?' <kbd>F</kbd> '+(a.idx+1)+'/'+a.count:'')}
}
function flyBy(dx,dy,dz){
 const x=Math.cos(fly.yaw),y=Math.sin(fly.yaw);
 fly.target[0]+=dx*x+dy*y;fly.target[1]+=dx*y-dy*x;fly.target[2]+=dz;
}
function resetMotion(){
 moving=true;clearTimeout(settled);settled=setTimeout(()=>{moving=false;invalidate()},186);
}
function invalidate(){dirty=true;if(!frame)frame=requestAnimationFrame(update)}
function update(ts){
 frame=0;
 const dt=Math.min(.065,Math.max(.001,(ts-(lastTime||ts-16))/1000));lastTime=ts;
 const held=(...k)=>k.some(v=>keys.has(v))?1:0;
 const move=[held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'),held('KeyW','ArrowUp')-held('KeyS','ArrowDown')];
 let continuous=false;
 if(mode==='walk'&&walkControls&&(walkControls.guided||[...walkControls.clocks.values()].some(v=>v>0))){
   const guided=!!walkControls.guided;
   if(walkControls.tick(dt)){dirty=true;if(!walkControls.guided)card(false)}
   continuous=true;
   if(guided){if(dirty){dirty=false;draw()}invalidate();return}
 }
 if(routes.active()&&routes.running){
   continuous=routes.tick(dt);dirty=true;
 }else if(replaying?.run){
   replaying.time=Math.min(replaying.anim.duration,replaying.time+dt*replaying.speed);
   const pos=replaying.anim.to(replaying.time);
   view.target=pos.pos;flags=new Set(replaying.walk.closed?['close:'+replaying.walk.closed,...pos.flags]:pos.flags);
   if(pos.action!==replaying.event){replaying.event=pos.action;if(pos.action)notify(s.actions[pos.action].reward,1650)}
   $('replayTime').textContent=Math.round(100*replaying.time/replaying.anim.duration)+'%';
   if(replaying.time>=replaying.anim.duration){replaying.run=false;notify(replaying.walk.returned===false?t('Цель достигнута','Goal reached'):t('Проход завершён · возврат на старт','Route complete · returned to start'));replayMenu()}
   dirty=true;continuous=replaying.run;
 }else if(mode==='walk'&&(move.some(Boolean)||walker.flying)){
   const a=look.yaw,cs=Math.cos(a),sn=Math.sin(a),last=walker.falls;
   walker.tick(dt,move[0]*cs+move[1]*sn,move[0]*sn-move[1]*cs);
   if(walker.falls>last)notify(t('Возврат на последнюю опору','Back on the last ledge'));
   continuous=dirty=true;resetMotion();
 }else if(mode==='fly'&&(move.some(Boolean)||held('KeyE','KeyQ'))){
   const f=dt*(held('ShiftLeft','ShiftRight')?22:9);
   flyBy(move[0]*f,move[1]*f,(held('KeyE')-held('KeyQ'))*f);
   continuous=dirty=true;resetMotion();
 }else if((mode==='orbit'||mode==='inspect'||mode==='routes')&&!replaying&&move.some(Boolean)){
   pan(-move[0]*dt*295,move[1]*dt*295);continuous=dirty=true;resetMotion();
 }
 if(dirty){dirty=false;draw()}
 if(continuous)invalidate();
}
function pan(dx,dy){
 const m=view.span/viewport().width,x=Math.cos(view.yaw),y=Math.sin(view.yaw);
 const f=Math.max(.22,Math.abs(Math.sin(view.pitch)));
 view.target[0]-=(x*dx-y*dy/f)*m;view.target[1]-=(y*dx+x*dy/f)*m;
}
function zoom(n){
 if(routes.eye){routes.dispatch('map');return}
 if(mode==='fly')flyBy(0,n<1?1.5:-1.5,0);
 else if(mode==='walk'){mode='orbit';showZones=true;view.target=walker.p.slice();view.span=18;refresh(false)}
 else view.span=clamp(view.span*n,4,Math.max(218,Session.bounds(w).width*3));
 invalidate();
}
function pick(e){
 const r=viewport(),u=(e.clientX-r.x)/r.width,v=(e.clientY-r.y)/r.height;
 if(compare&&u<divider*.01)return [left.pick(u,v),past];
 return [right.pick(u,v),i];
}
const fingers=new Map();let pinch=0;
canvas.addEventListener('pointerdown',e=>{
 e.preventDefault();canvas.focus();canvas.setPointerCapture?.(e.pointerId);
 fingers.set(e.pointerId,[e.clientX,e.clientY]);
 if(fingers.size===2)pinch=Motion.xy(...fingers.values());
 drag={x:e.clientX,y:e.clientY,button:e.button,dist:fingers.size===2?6:0,pan:e.shiftKey||e.button!==0};$('hint').hidden=true;
});
canvas.addEventListener('pointermove',e=>{
 if(!drag){
   if(mode!=='inspect'||moving)return;
   const [id,j]=pick(e),p=(j===i?s:w.snapshots[j]).entities[id],h=$('hint'),r=viewport();
   h.hidden=!p;if(p){h.textContent=p.name;h.style.left=Math.min(e.clientX-r.x+12,r.width-175)+'px';h.style.top=Math.max(0,e.clientY-r.y-38)+'px'}return;
 }
 if(fingers.has(e.pointerId))fingers.set(e.pointerId,[e.clientX,e.clientY]);
 if(fingers.size===2){const d=Motion.xy(...fingers.values());if(d&&pinch)zoom(pinch/d);pinch=d;return}
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.dist+=Math.abs(dx)+Math.abs(dy);drag.x=e.clientX;drag.y=e.clientY;
 if(drag.dist<3)return;
 canvas.classList.add('moving');resetMotion();
 if(mode==='walk'||mode==='fly'||routes.eye){
   const c=routes.eye||(mode==='walk'?look:fly);c.yaw+=dx*.005;c.pitch=clamp(c.pitch-dy*.005,-1.49,1.49);
 }else if(drag.pan)pan(dx,dy);
 else{view.yaw-=dx*.006;view.pitch=clamp(view.pitch-dy*.006,-1.56,-.08)}
 invalidate();
});
canvas.addEventListener('pointerleave',()=>$('hint').hidden=true);
canvas.addEventListener('pointerup',e=>{
 fingers.delete(e.pointerId);const prev=drag;drag=null;canvas.classList.remove('moving');
 if(prev&&prev.dist<5&&prev.button===0){
   const [id,j]=pick(e);
   if(id&&!s.entities[id]&&compare){const right=i;setPhase(j,true);past=right;changed()}
   if(id)take(id);
 }
 invalidate();
});
canvas.addEventListener('pointercancel',()=>{fingers.clear();drag=null});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('wheel',e=>{e.preventDefault();resetMotion();zoom(Math.exp(clamp(e.deltaY*.0012,-.31,.31)))},{passive:false});

function updateState(){
 const p=walker.p;
 if(!walker.field.settle(p)){resetWalk();notify(t('Под героем изменилась опора. Возвращаю к началу.','Support changed. Returned to start.'))}
 refresh(false);
}
function toggle(id){
 if(!now()||replaying)return;
 const a=s.actions[id];
 if(!a||!a.requires.every(k=>flags.has(k)))return;
 if(!flags.has(id))flags.add(id);
 else{
   flags.delete(id);
   let again=true;
   while(again){again=false;for(const x of Object.values(s.actions))if(flags.has(x.id)&&x.requires.some(k=>!flags.has(k))){flags.delete(x.id);again=true}}
 }
 updateState();
}
function act(){
 if(mode!=='walk')return;
 if(walkControls){
   const result=walkControls.begin(walkControls.closest());
   notify(result.ok?result.name:t('Подойдите к доступной точке с нужной стороны','Approach the control from the correct side'));
   refresh(false);return;
 }
 const a=walker.field.nearest(walker.p);
 if(a&&walker.field.use(a.id,walker.p)){notify(a.reward);refresh(false)}
 else notify(t('Подойдите ближе к доступной точке','Move closer to a reachable point'));
}
function showHelp(){
 $('modal').hidden=false;keys.clear();
 $('instructions').innerHTML='<div class="eyebrow">Strataweft 2.3</div><h1 id="modalTitle">'+t('Как читать мир','Exploring a world')+'</h1>'+
 t('<p>В обзоре вращайте сцену левой кнопкой, перемещайте правой или с Shift, меняйте масштаб колесом. Щелчок откроет карточку. В осмотре видны названия при наведении.</p><p><kbd>W A S D</kbd> движение. Мышь с зажатой кнопкой меняет направление взгляда. В полёте <kbd>Q</kbd> и <kbd>E</kbd> меняют высоту, Shift ускоряет.</p><p>В прогулке <kbd>E</kbd> задействует ближайшую точку. Пробел — прыжок. При наличии способности Shift даёт рывок. <kbd>R</kbd> вернёт на старт, сохранив действия.</p><p><kbd>M</kbd> покажет все находки, включая секреты. Через слои оставьте нужные категории. <kbd>X</kbd> снимет кровли. <kbd>H</kbd> покажет весь мир.</p><p>Сравнение держит один ракурс для обеих дат. Ползунок делит экран. Прошлое доступно для наблюдения, прогулка проходит в настоящем. Вкладка «Проверка» управляет условиями и повторами.</p>',
 '<p>Drag to orbit, right-drag or Shift-drag to pan, scroll to zoom. Click any part to read its card. Inspect adds names on hover.</p><p>Move with WASD and drag to look around. In flight use Q/E to change height, Shift to accelerate.</p><p>Walk up to controls and press E. Space jumps. Shift dashes if supported. R returns to the start while retaining actions.</p><p>M reveals discoveries including secrets. Layers filter the markers. X cuts roofs. H frames the world.</p><p>Select two dates and drag the divider to compare from one camera. Walk in the present. The Checks tab includes state previews and recorded walkthroughs.</p>');
 $('instructions').insertAdjacentHTML('beforeend',t(
   '<p>В «Анализе» сопоставьте ветви A и B. Снимите общий допуск или умение и проверьте новый маршрут. Пробел ставит повтор на паузу. «Проверить отсюда» начинает опыт от границы команды. В прогулке нажмите F для выбора действия и E для его выполнения.</p>',
   '<p>In Analysis compare A and B. Disable an action or skill and examine the new route. Space pauses playback. Check from here starts a test at the current command boundary. While walking, use F to cycle nearby actions and E to perform one.</p>'));
 $('close').focus();
}
function replayMenu(){
 $('replay').hidden=!replaying;if(!replaying)return;
 const r=replaying;
 $('replay').innerHTML=btn('play',r.run?t('Пауза','Pause'):t('Продолжить','Continue'),r.run?'pause':'play','',false)+
   '<span>'+esc(r.walk.name)+'</span><b id="replayTime">'+Math.round(100*r.time/r.anim.duration)+'%</b>'+
   btn('speed',r.speed+'×','clock')+btn('end',t('Закрыть','Close'),'x','',false);
}
function replay(n){
 if(replaying)endReplay();
 const walk=w.walks[n];
 replaying={walk,anim:Session.follow(walk.trace),time:0,run:true,speed:1,saved:{flags,view,mode,cut,showZones,marks,compare}};
 flags=new Set(walk.closed?['close:'+walk.closed]:[]);mode='orbit';showZones=marks=compare=false;changed();cut=true;
 view={target:walk.trace[0].at,yaw:.175,pitch:-1.13,span:31};replayMenu();refresh(false);
}
function endReplay(){
 if(!replaying)return;
 const prev=replaying.saved;replaying=null;
 ({flags,view,mode,cut,showZones,marks,compare}=prev);
 changed();replayMenu();refresh(false);
}
function cmd(key){
 const j=key.indexOf(':'),action=j<0?key:key.slice(0,j),v=j<0?'':key.slice(j+1);
 if(replaying&&!['speed','play','end','plus','minus'].includes(action))endReplay();
 switch(action){
 case 'mode':setMode(v);break;
 case 'tab':if(routes.active())setMode('orbit');tab=v;refresh();break;
 case 'era':setPhase(+v,true);break;
 case 'home':if(!routes.active())setMode('orbit');home();invalidate();break;
 case 'plus':zoom(.78);break;
 case 'minus':zoom(1.25);break;
 case 'cut':cut=!cut;refresh(false);break;
 case 'marks':marks=!marks;refresh(false);break;
 case 'mono':mono=!mono;refresh(false);break;
 case 'night':night=!night;refresh(false);break;
 case 'focus':focus(selected);break;
 case 'filters':$('tools').hidden=!$('tools').hidden;refreshControls();break;
 case 'compare':compareTime();break;
 case 'tint':tintChanges=!tintChanges;refresh(false);break;
 case 'toggle':toggle(v);break;
 case 'block':if(now()){if(flags.has(v))flags.delete(v);else flags.add(v);updateState()}break;
 case 'reset':flags.clear();for(const k of w.exploration?.main.initial||[])flags.add(k);resetWalk();refresh(false);break;
 case 'replay':replay(+v);break;
 case 'play':if(replaying){if(replaying.time>=replaying.anim.duration)replaying.time=0;replaying.run=!replaying.run;replayMenu();invalidate()}break;
 case 'speed':if(replaying){replaying.speed=replaying.speed>=4?1:replaying.speed*2;replayMenu()}break;
 case 'end':endReplay();break;
 }
}
document.addEventListener('click',e=>{
 const c=e.target.closest('[data-cmd]'),x=e.target.closest('[data-take]');
 if(c)cmd(c.dataset.cmd);
 if(x){take(x.dataset.take);if(!routes.active()&&x.closest('#labels'))focus(selected)}
});
function explainMatches(page=0){
 const root=$('whyResults');if(!root)return;
 root.innerHTML=Inspector.describe(context()).searchEvidence($('whySite').value,$('whyText').value,$('whyMode').value,page);
 if(page>0)$('whySite').scrollIntoView({block:'nearest'});
}
$('content').addEventListener('click',e=>{
 const turn=e.target.closest('[data-turn]');if(turn){explainMatches(Number(turn.dataset.turn));$('whySite').scrollIntoView({block:'start'})}
});
$('content').addEventListener('change',e=>{if(['whySite','whyMode'].includes(e.target.id))explainMatches()});
$('content').addEventListener('input',e=>{
 if(e.target.id==='whyText'){explainMatches();return}
 if(e.target.id!=='search')return;
 const cur=e.target.selectionStart;
 query=e.target.value;card();$('search').focus();$('search').setSelectionRange(cur,cur);
});
$('tools').addEventListener('change',e=>{
 const k=e.target.dataset.layer,on=e.target.checked;
 if(k==='cut')cut=on;
 else if(k==='ground'){roofLevel=on?1:0;cut=on}
 else if(k==='zones')showZones=on;
 else if(k==='marks')marks=on;
 else if(k?.startsWith('filter:')){if(on)only.delete(k.slice(7));else only.add(k.slice(7));marks=true}
 refresh(false);
});
$('world').onchange=e=>{try{start(+e.target.value)}catch(err){notify(err.message,7200)}};
$('sight').onchange=e=>frameView(e.target.value);
$('compare').onclick=compareTime;
$('prior').onchange=e=>{past=+e.target.value;changed();refresh(false)};
let sliding=false;
$('slider').onpointerdown=e=>{sliding=true;$('slider').setPointerCapture(e.pointerId)};
$('slider').onpointermove=e=>{if(!sliding)return;const b=viewport();divider=clamp(100*(e.clientX-b.x)/b.width,8,92);updateDivider()};
$('slider').onpointerup=$('slider').onpointercancel=()=>{sliding=false};
$('slider').onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();e.stopPropagation();divider=clamp(divider+(e.key==='ArrowLeft'?-4:4),8,92);updateDivider()}};
$('action').onclick=act;
$('sidebar').onclick=()=>{document.querySelector('main').classList.toggle('full');invalidate()};
$('lang').onclick=()=>{lang=lang==='ru'?'en':'ru';refresh()};
$('open').onclick=()=>$('file').click();
$('file').onchange=async e=>{
 const f=e.target.files?.[0];if(!f)return;
 try{
   const next=RouteLab.validate(Session.validate(JSON.parse((await f.text()).replace(/^\ufeff/,''))));
   get(next.snapshots.at(-1));WORLDS.push(next);start(WORLDS.length-1);notify(t('Мир открыт','World opened'));
 }catch(err){notify(err.message,8500)}
 e.target.value='';
};
$('help').onclick=showHelp;init('close','Закрыть / Close','x');
$('close').onclick=()=>{$('modal').hidden=true};
$('modal').onclick=e=>{if(e.target===$('modal'))$('modal').hidden=true};
window.addEventListener('keydown',e=>{
 if(e.code==='Escape'){
   if(routes.eye&&$('modal').hidden){routes.dispatch('map');return}
   if(routes.active())setMode('orbit');
   if(replaying)endReplay();
   $('tools').hidden=$('modal').hidden=true;refreshControls();return;
 }
 if(!$('modal').hidden||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||e.ctrlKey||e.altKey||e.metaKey)return;
 if(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ShiftLeft','ShiftRight','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)){
   if(e.target.tagName==='BUTTON'&&e.code==='Space'&&mode!=='walk')return;
   keys.add(e.code);e.preventDefault();invalidate();
 }
 if(e.repeat)return;
 if(routes.active()&&e.code==='Space')routes.dispatch('play');
 if(e.code==='KeyM')cmd('marks');
 if(e.code==='KeyX')cmd('cut');
 if(e.code==='KeyH')cmd('home');
 if(mode==='walk'){
   if(e.code==='KeyR'){resetWalk();invalidate()}
   if(walkControls?.guided)return;
   if(e.code==='KeyF'){walkControls?.closest(true);invalidate()}
   if(e.code==='Space')walker.jump();
   if(e.code==='KeyE')act();
   if(e.code==='ShiftLeft'||e.code==='ShiftRight')walker.dash(Math.sin(look.yaw),-Math.cos(look.yaw));
 }
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{keys.clear();drag=null;fingers.clear()});
if(window.innerWidth<=800)document.querySelector('main').classList.add('full');
new ResizeObserver(()=>{clearTimeout(resizeTime);resizeTime=setTimeout(()=>{if(mode==='orbit'&&$('sight').value==='all'&&!replaying)home();invalidate()},42)}).observe(area);
start(0);
})();
