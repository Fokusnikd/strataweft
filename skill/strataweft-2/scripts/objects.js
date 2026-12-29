'use strict';
const {check,clone,move,round,vec,own,digest}=require('./core');
const {navRule}=require('./layers');
const {v,xy,intersects,rect}=require('./space');
function furnish(B,s,db,i){
  const used=[];
  for(const spec of s.items||[]){
    const history=spec.history.filter(x=>db.order[x.from]<=i);
    if(!history.length)continue;
    const first=history[0],current=history.at(-1),sample=db.samples[spec.sample];
    check(sample.material&&sample.kind,sample.id,'У образца должны быть материал и тип');
    const k=current.site,anchor=B.locate(k,current.slot),r=anchor;
    const {owner,node}=anchor;
    const overrides=s.overrides?.items?.[spec.id]||{};
    const samplePatch=s.overrides?.samples?.[sample.id]||{};
    const prototype={...clone(sample),...samplePatch};
    const origin=s.phases[db.order[first.from]];
    const users=current.culture||s.phases[db.order[current.from]].culture;
    const variant=[spec.sample,prototype.creator||origin.culture,origin.horizon,prototype.motif||'plain'].join(':');
    B.s.samples[variant]??={...prototype,horizon:origin.horizon,ref:sample.id,creator:prototype.creator||origin.culture};
    const kind=prototype.kind,statue=kind==='statue';
    const size=prototype.size|| (statue?[1.05,1.05,3.26]:kind==='cabinet'?[1.43,.62,1.71]:[.67,.64,.93]);
    const [w,d,h]=size;
    const offsets=statue?[[2.86,-1.78],[-2.94,-1.74],[3.35,1.94]]:[
      [-Math.min(3.2,(r.w||6)*.29),Math.max(.93,(r.d||5)*.31)],
      [Math.min(1.38,(r.w||6)*.26),-Math.max(1,(r.d||5)*.31)],
      [-Math.min(1.38,(r.w||6)*.26),-Math.max(1,(r.d||5)*.31)]];
    if(!statue&&B.anchors.has(k+'.loft')&&current.slot==='heart'){
      offsets.unshift(...[-1,1].map(side=>[side*1.55,-r.d/2+.86]));
    }
    let pos=overrides.at||current.at;
    if(!pos){
      if(r.w&&r.d&&!statue){
        for(const dx of [-1,1])for(const dy of [1,-1])offsets.push([dx*(r.w-w-.32)/2,dy*(r.d-d-.34)/2]);
      }
      for(const [x,y] of offsets){
        if(Math.abs(x)+w/2>=(r.w||9)/2||Math.abs(y)+d/2>=(r.d||7)/2)continue;
        const t=move(r.p,x,y);
        if(!used.some(b=>intersects(b,rect(t,w,d),.19))){pos=t;break}
      }
    }
    check(pos,spec.id,'Не хватает мест для предметов',['Перенести в соседнее помещение','Расширить здание']);
    const bounds=rect(pos,w,d);
    check(!used.some(b=>intersects(b,bounds,.05))&&Math.abs(pos[0]-r.p[0])+w/2<(r.w||9)/2&&
      Math.abs(pos[1]-r.p[1])+d/2<(r.d||7)/2&&Math.abs(pos[2]-r.p[2])<.22,spec.id,
      'Предмет вне помещения или наложился на другой',['Подтвердить другую привязку','Исправить размер образца']);
    used.push(bounds);
    const repair=Object.assign({},...history.map(x=>x.repair||{}),overrides.repair);
    const condition=overrides.condition||current.condition||spec.condition||'intact';
    const components=Object.assign({},prototype.components,spec.components,overrides.components);
    const id=B.entity('item:'+spec.id,'item',spec.name,owner,pos,
      {variant,sample:spec.sample,history,origin:first.from,creator:prototype.creator||origin.culture,users,
        role:kind,properties:{condition,repair,components,material:prototype.material,emblem:prototype.motif},
        condition,components,repair,why:current.reason,confidence:'fact',manual:!!overrides.at});
    B.detail(id,pos,kind,size,prototype.material,{condition,door:repair.door||prototype.material,
      locked:components.lock?.initial==='locked',emblem:prototype.motif,angle:statue?0:pos[1]>r.p[1]?Math.PI:0});
    B.solid(id,move(pos,0,0,.015),w*.74,d*.77,h*(statue?.34:.81),prototype.material,{layer:'collision'});
    const a=move(pos,0,statue?.96:pos[1]>r.p[1]?-1.05:1.05);
    B.node('item.'+spec.id,id,a,'inspect');
    B.edge('item.'+spec.id,node,'item.'+spec.id,id);
    B.slot(k,'item.'+spec.id,{p:a,node:'item.'+spec.id,owner:id,at:pos});
  }
}
function create(B,a,parent,p,node,extra={}){
  const {id,name,kind,site,anchor,from,...options}=a;
  return B.action(id,kind,name,parent,p,node,{...options,availableFrom:from,...extra});
}
function branch(B,r,b,L){
 const k=r.site.id;
 for(const name of ['latch','secret']){
   const e=b.portals?.[name];if(!e)continue;
   const event=r.actions.find(a=>a.kind===name),{c,p,side,axis,width}=e;
   const normal=axis==='x'?[side,0]:[0,side];
   const at=(u,j=0,h=0)=>move(p,u*normal[0]+j*normal[1],u*normal[1]+j*normal[0],h);
   const angle=axis==='x'?Math.PI/2:0;
   const barrier=(id,mat)=>B.solid(id,p,width,.18,2.4,mat,{angle,physics:'barrier',hide:event.id});
   const start=k+'.'+name+'.inside';
   B.node(start,c.host,at(-1.07),'near');
   B.edge(start,c.node,start,c.host);
   if(name==='latch'&&navRule(B,L,'route.latch',{branch:'return',farSide:!!c.node},c.host)){
     const key=event.id;
     const owner=create(B,event,c.host,at(-.2,.44,.83),start,
       {side:{axis:axis==='x'?0:1,sign:-side,boundary:p[axis==='x'?0:1]}});
     barrier(owner,'timber');
     for(const j of [-.71,.71])B.box(owner,at(-.125,j),.12,.11,2,'iron',{angle,hide:key});
     B.box(owner,at(-.216,0,.8),width+.22,.13,.14,'brass',{angle,hide:key});
     B.box(owner,at(-.17,.81),.12,.1,1.44,'brass',{angle,show:key});
     const external=k+'.'+name+'.outside',street=B.locate(k,'square');
     const a=at(1.12),corner=axis==='y'?v(a[0]+(street.p[0]-a[0])*.32,b.front[1]+.67,street.p[2]):v(a[0],street.p[1],street.p[2]);
     const back=B.entity('return:'+k,'shortcut','Служебная калитка',b.ext,p,{why:event.reason,requires:[key]});
     B.node(external,back,a,'outer');
     const bend=axis==='y'&&Object.values(B.s.entities).some(e=>e.role==='statue'&&e.site===k&&
        require('./fittings').lineDistance(e.at,street.p,corner)<1.02)?[v(corner[0],street.p[1]-.24,street.p[2])]:[];
     B.path(back,[at(.02),a,corner,...bend,move(street.p,0,0,.087)],2.14,'pale');
     B.edge(k+'.shortcut',external,start,back,[p],{needs:[key]});
     B.edge(k+'.approach',street.node,external,back,[...bend,corner]);
     B.s.entities[owner].connects=[c.host,street.owner];
   }else if(name==='secret'&&navRule(B,L,'secret.seam',{branch:name,carrier:'wall'},c.host)){
     const owner=create(B,event,c.host,at(-.2,.1,.74),start);
     barrier(owner,r.values.wall);
     for(let j=-6;j<=6;j++){
       if(j>=1&&j<=3)continue;
       B.box(owner,at(-.156,j*.277,.75),.069,.079,.077,'copper',{angle,...Math.abs(j)<4?{hide:event.id}:{}});
     }
     const recess=B.entity('recess:'+k,'room','Мерная ниша',b.inside,at(1.22),
       {why:event.reason,requires:[event.id],origin:r.history[0].from});
     const slab=(x,y,w,d,h,mat,z=0)=>B.solid(recess,at(x,y,z),w,d,h,mat,{angle});
     slab(1.3,0,width+.34,2.68,.18,'flag',-.18);
     slab(2.52,0,width+.43,.28,2.8,'stone');
     for(const j of [-1,1])slab(1.22,j*(width+.17)*.5,.26,2.55,2.8,'stone');
     B.box(recess,at(1.22,0,2.72),width+.5,2.91,.34,r.values.roof,{layer:'roof',angle});
     const node=k+'.alcove';
     B.node(node,recess,at(.73),'alcove');B.edge(node,start,node,recess,[p],{needs:[event.id]});
     const chest=r.actions.find(x=>x.kind==='chest'&&x.requires?.includes(event.id));
     if(chest){
       const id=create(B,chest,recess,at(1.68,0,.42),node);
       B.detail(id,at(1.72),'chest',[1.04,.68,.66],'oak',{angle,hide:chest.id});
       B.detail(id,at(1.72),'chest',[1.04,.68,.66],'oak',{angle,show:chest.id,open:true});
       B.solid(id,at(1.72),.92,.61,.55,'timber',{angle,layer:'collision'});
     }
   }
 }
}
// Reserve standing room around the public receiver. A solid object on a
// graph edge blocks the same first-person path even if its owner is different.
function basinLocation(B,k,front){
 const {Field}=require('./motion'),field=new Field(B.s),{lineDistance}=require('./fittings');
 const legs=B.s.edges.flatMap(e=>{
   const p=[B.s.nodes[e.a].at,...e.via,B.s.nodes[e.b].at];
   return p.slice(1).map((b,i)=>[p[i],b]);
 });
 const candidates=[];
 for(const y of [4,6.1,8.3,10,2.1])for(const x of [4.36,-4.36,6.42,-6.42,8.46,-8.46,2.2,-2.2]){
   const p=move(front,x,y),z=field.floor(p[0],p[1],p[2]+.16).z;
   if(Math.abs(z-p[2])>.21)continue;
   p[2]=round(z);
   if(legs.some(([a,b])=>Math.min(a[2],b[2])<z+1.24&&Math.max(a[2],b[2])>z-.95&&lineDistance(p,a,b)<1.72))continue;
   if(Object.values(B.s.actions).some(a=>xy(a.at,p)<2.11))continue;
   if(Array.from({length:13},(_,i)=>i).some(i=>{
     const u=p[0]+(i?Math.sin(i*Math.PI/6)*1.12:0),v=p[1]+(i?Math.cos(i*Math.PI/6)*1.12:0);
     return field.collision(u,v,z+.09,1.72,.25)||Math.abs(field.floor(u,v,z+.22).z-z)>.17;
   }))continue;
   return p;
 }
 check(false,k,'Нет свободной площадки для приёмной чаши',['Освободить край двора','Подвинуть незакреплённую отправную площадку']);
}
function mechanisms(B,r,b,L){
  const k=r.site.id;
  branch(B,r,b,L);
  for(const a of r.actions){
    if(own(B.s.actions,a.id))continue;
    const mark=B.locate(k,a.item?'item.'+a.item:a.anchor);
    const anchor=mark.p,carrier=mark.owner;
    const pos=mark.at?move(mark.at,0,Math.sign(anchor[1]-mark.at[1])*.33,.97):
      move(anchor,(mark.normal?.[0]??1)*(a.kind==='trace'?-.83:.91),(mark.normal?.[1]??0)*(a.kind==='trace'?-.83:.91),a.kind==='trace'?.52:.69);
    const id=create(B,a,mark.owner,pos,mark.node,{carrier});
    if(a.kind==='trace'){
      if(!mark.at){
        const post=move(pos,0,0,-.52);
        B.drum(id,post,.184,.145,.42,'base',6);
        B.box(id,move(post,0,0,.42),.48,.14,.41,'iron');
        pos[1]+=.085;B.s.actions[a.id].at=vec(pos);B.s.entities[id].at=vec(pos);
      }
      for(const dx of [-.092,.092])B.box(id,move(pos,dx,0),.036,.074,.26,'gold');
      if(r.values.trace)B.s.entities[id].evidence='Под поздним слоем видна более ранняя метка.';
    }else if(a.kind==='inlet'||a.kind==='drain'){
      const base=move(pos,0,0,-.69);
      B.drum(id,base,.36,.22,.59,'iron',8,{physics:'solid'});
      B.detail(id,move(base,0,0,.52),'wheel',[.87,.23,.83],'brass',{angle:Math.PI*.5});
      B.drum(id,move(base,0,0,1.26),.08,.106,.42,'light',6,{show:a.id});
      if(a.kind==='inlet'){
        const holder=a.receiver&&B.s.entities['exterior:'+a.receiver];
        const receiver=B.entity('receiver:'+k,'basin','Городской водосбор',holder?.id||b.ext,basinLocation(B,k,holder?.at||b.front),
          {why:'Горловина у подножия, ниже наружного подхода. Наполняется после открытия впуска.',requires:[a.id]});
        const p=B.s.entities[receiver].at;
        B.drum(receiver,p,1.15,1.24,.54,'stone',12,{physics:'solid'});
        B.drum(receiver,move(p,0,0,.54),1,1,.025,'silt',12);
        B.drum(receiver,move(p,0,0,.57),1.06,1.06,.11,'water',12,{show:a.id});
      }
    }else if(a.kind==='chest'){
      B.detail(id,move(pos,0,0,-.69),'chest',[.95,.67,.67],'oak',{hide:a.id});
    }else{
      check(!['secret','latch'].includes(a.kind),a.id,'Отсутствует проём для действия');
      B.detail(id,pos,'seal',[.5,.22,.55],'brass');
    }
  }
}
module.exports={furnish,mechanisms,branch};
