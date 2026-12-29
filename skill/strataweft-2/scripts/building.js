'use strict';
const {move,round,vec,check}=require('./core');
const {v,area,rect,xy}=require('./space');
const {cells,frame,entrance,roof,facade}=require('./rooms');
function desk(B,r,q){
  const k=q.id,t=r.values;
  if(!t.desk)return null;
  const permit=t.desk==='permit',parent='zone:'+k;
  const center=move(q.center,permit?-3.65:-5.15,2.67,.058),w=permit?3.05:5.26,d=permit?3.52:4.8;
  const reason=r.log.find(d=>d.applied.desk)?.reason;
  const id=B.entity('booth:'+k,'outbuilding',permit?'Палата допуска':'Общая школа',parent,center,
    {why:reason,...r.office,role:t.desk,properties:{width:w,depth:d,admission:t.admission}});
  const space=B.entity('class:'+k,'room',permit?'Окно выдачи':'Класс с образцами',id,center,{why:reason,...r.office});
  B.floorAt(space,center,w,d,'tile',.12);
  for(const i of [-1,1])for(const j of [-1,1])B.solid(id,move(center,i*(w-.35)/2,j*(d-.35)/2),.17,.17,2.44,'timber');
  B.solid(id,move(center,0,-d*.47),w,.21,2.42,t.wall);
  roof(B,id,r,{high:false},center,w,d,2.48);
  const node=k+'.desk',counter=move(center,-.74,0,.04);
  B.node(node,space,move(center,.6,0),'access');
  B.edge(node,k+'.square',node,space,[move(center,w*.55,.35)]);
  B.slot(k,'desk',{owner:space,node,p:move(center,.6)});
  B.solid(space,counter,.62,d*.6,.62,'oak');
  if(permit){
    const sign=k+'.permit';
    const holder=B.action(sign,'permit','Получить пропуск',space,move(counter,.24,0,.78),node,
      {reason,availableFrom:r.office.origin,made:r.office.origin,maker:r.office.creator,hint:'Доска с тем же знаком стоит перед решёткой слева.',reward:'Есть знак допуска. Вход открыт в обе стороны.',permanent:true});
    B.detail(holder,move(counter,.24,0,.68),'seal',[.43,.32,.53],'brass',{hide:sign});
    B.detail(id,move(center,0,d/2,1.67),'seal',[.66,.22,.68],'brass');
    return sign;
  }
  for(const j of [-1,0,1]){
    const a=move(counter,0,j*.9,.62);
    const x=B.entity('sample:'+k+'.'+j,'item',['Узел на срезе','Пробная втулка','Отливка ученика'][j+1],space,a,{why:'Образец можно рассмотреть с ученической скамьи.',condition:j?'practice':'standard'});
    B.drum(x,a,.25,.19,.45,'brass',8);
    B.drum(x,move(a,0,0,.45),.12,.12,.05,'iron',8);
  }
  B.solid(space,move(center,.44,-1.46),2,.49,.35,'oak');
  return null;
}
function assemble(B,r,q,ctx,lang='ru'){
  const k=q.id,pr=ctx.plan,t=r.values;
  const front=move(q.center,0,0,.08), center=move(front,0,-pr.d/2);
  const boundary=B.reserve(k,center,pr.w,pr.d);
  const b=B.entity('building:'+k,'building',r.ctx.name,ctx.zone,center,
    {type:r.type,family:r.family.id,brief:r.brief,origin:r.origin,creator:r.builder,users:r.ctx.culture,history:r.history,why:r.ctx.reason||r.family.requires,
      properties:{...t,scope:r.scope,significance:r.significance,programme:pr.pattern},
      area:{width:pr.w,depth:pr.d,bounds:boundary,footprint:0,floors:0,network:0},confidence:r.ctx.confidence||'reconstruction'});
  const ext=B.entity('exterior:'+k,'exterior','Наружный облик',b,front,{why:r.family.section});
  B.focus(b,r.ctx.name,move(center,0,0,1.4),.43,-.72,Math.max(pr.w,pr.d)*1.95+10);
  const {Estate}=require('./estate');
  const estate=new Estate(B,r,q,ctx,b,ext,front,require('./library').library());
  if(pr.resolution)return require('./roof-entry').climb(estate,lang==='en');
  if(t.office){B.s.entities[b].plan={layout:'civic.'+t.office,policy:r.brief.policy,why:r.family.plan,section:t.office==='meeting'?'stepped':'open'};return estate.civic()}
  if(!pr.free&&pr.full&&t.fort==='round')return require('./vertical').annulus(estate);
  if(!pr.free&&pr.full&&(t.fort==='audience'||pr.pattern==='tower')&&!r.planned.some(a=>['drain','latch'].includes(a.kind))&&!t.desk&&!['under','braced'].includes(t.remnant))return require('./vertical').keep(estate);
  if(['corner','perimeter','jetty','unfinished'].includes(t.fort))return estate.court();
  if(pr.free)return require('./field').groundworks(estate);
  const generic= !r.ctx.access||r.ctx.access==='public';
  if(r.brief.shape==='round'&&generic&&r.significance!=='landmark'&&!['braced','under'].includes(t.remnant)&&!r.planned.some(a=>['drain','secret','latch'].includes(a.kind)))return require('./roundhouse').roundhouse(estate,lang==='en');
  if(generic&&!r.ctx.needs?.includes('archive')&&['cluster','terrace'].includes(pr.pattern)&&r.significance!=='landmark'&&!t.desk&&!['braced','under'].includes(t.remnant)&&!r.planned.some(a=>['drain','secret','latch'].includes(a.kind)))
    return require('./campus').campus(estate,lang==='en');
  const {program,circulation}=require('./partition');
  const task=program(r,pr,estate.L);
  const {out,by}=cells(r.family,pr,front,lang==='en',B.rng(k,r.family.id,'flip')>.52,task.spec);
  const stats=B.s.entities[b].area;
  const enter=r.significance!=='landmark',partial=r.significance==='partial';
  const inside=enter&&B.entity('interior:'+k,'interior','Внутреннее устройство',b,center,{why:r.family.plan});
  const layer=enter&&B.entity('level:'+k+'.0','level','Основной ярус',inside,center,{level:0});
  const pass=r.actions.find(a=>a.kind==='key'||a.kind==='permit');
  const permit=enter?(desk(B,r,q)||((r.ctx.access==='key'||r.ctx.access==='permit')&&pass?.id)):null;
  if(enter&&r.ctx.access&&r.ctx.access!=='public')check(permit,k,'Для запертого входа нужен ключ');
  const closed=new Set(out.filter(c=>!enter||partial&&![0,1,4].includes(c.role)&&!c.open).map(c=>c.role));
  if(partial){
    // Only open side rooms connected to the public suite. A workshop cannot enter service space.
    const reachable=new Set([0]);
    for(let i=0;i<out.length;i++)for(const c of out)if(reachable.has(c.role))for(const touch of c.adjacent){
      if(!closed.has(touch.target)&&!(pr.pattern==='workshop'&&c.role===0&&touch.target===4))reachable.add(touch.target);
    }
    for(const c of out)if(!reachable.has(c.role))closed.add(c.role);
  }
  const {gate,summary}=circulation(out,task,closed);
  B.s.entities[b].plan=summary;
  const faces={};
  for(const c of out){
    const id=k+'.'+c.role,open=!closed.has(c.role);
    const role=['entry','heart','service','inner','side'][c.role]||'annex'+c.role;
    const face=B.entity('facade:'+id,'facade',c.open?'Открытый двор':'Корпус · '+c.name,ext,c.p,
      {role,why:r.family.section,properties:{width:c.w,depth:c.d,rise:c.rise,wall:t.wall,roof:c.open?null:t.roof}});
    faces[c.role]=face;
    const host=open?B.entity('room:'+id,c.open?'court':'room',c.name,layer,c.p,
      {role,why:r.family.plan,properties:{width:c.w,depth:c.d,clearHeight:c.rise,light:t.light,lining:t.lining}}):face;
    c.host=host; c.node=k+'.room.'+c.role;c.face=face;
    if(!c.open)stats.footprint+=area([c.w,c.d]);
    if(open){
      stats.floors+=c.open?0:area([c.w,c.d]);
      B.node(c.node,host,c.p,role);
      B.slot(k,role,{node:c.node,owner:host,p:c.p,w:c.w,d:c.d});
    }
    B.floorAt(host,c.p,c.w+.01,c.d+.01,c.open?'paving':c.high?'inlay':'flag',.21);
    if(!c.open){
      roof(B,face,r,c,c.p,c.w,c.d,c.rise);
      if(!open)B.solid(face,c.p,c.w-.1,c.d-.1,c.rise-.05,t.wall);
      if(open&&c.high){
        const marker=B.entity('threshold:'+id,'finish','Осевая полоса · '+c.name,host,c.p,
          {why:'Износ идёт от проёма к рабочему центру.'});
        B.box(marker,move(c.p,0,0,.006),Math.min(c.w*.45,1.35),c.d-.15,.008,t.emblem==='bowl'?'teal':'rug');
        for(const side of [-1,1])B.box(marker,move(c.p,side*Math.min(c.w*.18,.54),0,.016),.05,c.d-.32,.007,'gold');
      }
    }
  }
  for(const c of out)require('./finish').finish(B,r,c);
  const portals={};
  const branchNames={latch:2,secret:4};
  if(r.planned.some(x=>x.kind==='drain')&&(r.ctx.purpose==='burial'||r.ctx.status==='flooded'))branchNames.lower=2;
  if(['under','braced'].includes(t.remnant))branchNames.deep=3;
  for(const [name,role] of Object.entries(branchNames)){
    if(!enter||closed.has(role)||!['lower','deep'].includes(name)&&!r.actions.some(a=>a.kind===name))continue;
    const c=by[role];
    const candidates=name==='latch'?[['y',1],['x',-1],['x',1]]:name==='deep'?[['y',-1]]:[['x',c.p[0]<front[0]?-1:1],['y',-1]];
    let chosen=candidates.find(([axis,side])=>!c.adjacent.some(e=>e.axis===axis&&e.side===side));
    if(!chosen&&name==='deep'){
      const side=by[3].p[0]<front[0]?-1:1;
      if(!by[3].adjacent.some(e=>e.axis==='x'&&e.side===side))chosen=['x',side];
    }
    check(chosen,name,'Для выхода нужен свободный край корпуса',['Сменить типологию','Перенести функцию в боковой зал']);
    portals[name]={c,axis:chosen[0],side:chosen[1],name};
  }
  for(const c of out){
    const covered=new Set();
    for(const touch of c.adjacent){
      const other=by[touch.target];covered.add(touch.axis+touch.side);
      if(c.role>=other.role)continue;
      const open=gate(c.role,other.role),span=touch.span;
      const hh=Math.min(c.rise,other.rise);
      const id=k+'.'+c.role+'-'+other.role;
      const owner=open?B.entity('door:'+id,'door',c.name+' ↔ '+other.name,inside,touch.middle,
        {why:task.rules.why,connects:[c.host,other.host]}):c.face;
      const cargo=c.role===2||other.role===2;
      const preferred=cargo?({yard:2.47,bay:2.6,ring:2.22,remote:1.37,shared:1.84,screened:1.29,arcade:1.96}[t.service]||1.6):c.high&&other.high?2.27:1.6;
      const opening=open?Math.min(span-.53,preferred):0;
      if(cargo&&open)B.s.entities[owner].properties={service:t.service,width:round(opening)};
      frame(B,owner,touch.middle,span,hh,t.wall,touch.axis,opening,{mould:t.lining});
      const delta=Math.abs(c.rise-other.rise);
      if(delta>.03)B.box(c.rise>other.rise?c.face:other.face,move(touch.middle,0,0,hh),touch.axis==='y'?span:.23,touch.axis==='x'?span:.23,delta,t.wall);
      if(open){
        const via=[touch.middle];
        if(touch.axis==='x'&&(c.d>touch.span+.05||other.d>touch.span+.05)){
          if(c.role===1)via.unshift(v(c.p[0],touch.middle[1],c.p[2]));
          else if(other.role===1)via.push(v(other.p[0],touch.middle[1],other.p[2]));
        }
        B.edge(id,c.node,other.node,owner,via);
      }
    }
    for(const axis of ['x','y'])for(const side of [-1,1]){
      if(covered.has(axis+side)||c.open)continue;
      const width=axis==='x'?c.d:c.w;
      const middle=move(c.p,axis==='x'?side*c.w/2:0,axis==='y'?side*c.d/2:0);
      const sideExit=Object.values(portals).find(e=>e.c===c&&e.axis===axis&&e.side===side);
      if(sideExit){
        sideExit.p=middle;
        sideExit.width=Math.min(2.15,width-.6);
        frame(B,c.face,middle,width,c.rise,t.wall,axis,sideExit.width);
      }else if(axis==='y'&&side===1&&c.role===0&&enter){
        entrance(B,k,c.face,middle,width,r,c,permit);
        B.edge(k+'.foyer',k+'.entry',c.node,c.face);
      }else{
        frame(B,c.face,middle,width,c.rise,t.wall,axis);
        facade(B,c.face,r,c,middle,width,axis,side,c.rise);
      }
    }
  }
  if(enter){
    const p=by[1].p;
    B.focus(by[1].host,by[1].name,move(p,0,0,.5),.03,-1.14,Math.max(pr.w,pr.d)*1.6);
  }
  if(enter)require('./gallery').loft(B,r,q,b,inside,by[1],stats);
  if(t.spire&&enter)spire(B,k,ext,by[1],t);
  if(t.tool&&enter){
    const c=by[1],a=move(c.p,-c.w*.31,-c.d*.3);
    const id=B.entity('measure:'+k,'item','Цеховая мера',c.host,a,{why:r.log.find(x=>x.applied.tool)?.reason,role:t.tool});
    B.drum(id,a,.32,.23,.92,'brass',8,{physics:'solid'});
    B.detail(id,move(a,0,0,.94),'seal',[.49,.18,.5],'iron');
  }
  stats.footprint=round(stats.footprint);stats.floors=round(stats.floors);
  return {b,ext,inside,layer,by,out,front,center,portals};
}
function spire(B,k,ext,c,t){
  const p=move(c.p,0,0,c.rise+.08);
  const id=B.entity('spire:'+k,'landmark','Башня обета',ext,p,{why:'Знак заказчика виден поверх кровель.'});
  const s=Math.min(c.w,c.d)*.27;
  B.drum(id,p,s,s*.89,4.33,t.wall,8,{layer:'roof'});
  for(const z of [2.42,3.96,4.31])B.drum(id,move(p,0,0,z),s,s*1.14,.19,'brass',8,{layer:'roof'});
  const crown=Math.min(6,Math.max(3.3,s*1.24)),top=4.45+crown;
  const cover={layer:'roof'};
  for(let i=0;i<8;i++){
    const angle=i*Math.PI/4,dx=Math.cos(angle),dy=Math.sin(angle);
    B.drum(id,move(p,s*.78*dx,s*.78*dy,4.45),.21,.16,crown,'pale',6,cover);
    B.drum(id,move(p,s*dx,s*dy,4.39),.29,.02,crown*.6,t.roof,5,cover);
  }
  B.drum(id,move(p,0,0,4.46),s*.43,s*.37,crown*.91,'bronze',8,cover);
  B.drum(id,move(p,0,0,top-.18),s*.9,s,.31,'brass',8,cover);
  B.drum(id,move(p,0,0,top),s*1.12,.07,5.86,t.roof,8,cover);
  B.drum(id,move(p,0,0,top+5.75),.28,.025,1.14,'gold',6,cover);
}
module.exports={assemble,desk,spire};
