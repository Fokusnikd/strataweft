/* Strataweft spatial compiler. Pure, independent of DOM, camera and rendering.
   XY is east/south, Z up. Positions are in H. Boxes use centre XY and base Z. */
const Spatial = (() => {
'use strict';
// Stable role families cover catalog entries even when there is no authored mesh.
const library=typeof module!=='undefined'&&module.exports?
 require('../assets/knowledge/roles.json'):/*SPATIAL_ROLES*/null;
for (const rows of Object.values(library)) Object.freeze(rows);
Object.freeze(library);

const VERSION='1.5.0', SCHEMA='strataweft.spatial/1', EPS=.00001, radius=.19;
const sorted=o=>Object.keys(o).sort(), clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
const vec=(v,n=3)=>Array.isArray(v)&&v.length===n&&v.every(q=>Number.isFinite(q)&&Math.abs(q)<1e6);
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const lerp=(a,b,t)=>a.map((u,i)=>u+(b[i]-u)*t);
const point=(p,i,dx)=>p.map((x,k)=>k===i?x+dx:x);
const need=(ok,s)=>{if(!ok)throw Error(s)};
const box=(id,zone,p,s,more={})=>({id,zone,p,s,...more});
function bounds(b,pad=0){
 return [b.p[0]-b.s[0]/2-pad,b.p[1]-b.s[1]/2-pad,b.p[0]+b.s[0]/2+pad,b.p[1]+b.s[1]/2+pad];
}
function overlaps(a,b,margin=0){
 return a[2]+margin>b[0]&&a[0]-margin<b[2]&&a[3]+margin>b[1]&&a[1]-margin<b[3];
}
function inside(b,p,r=0){
 return Math.abs(b.p[0]-p[0])<=b.s[0]/2+r+EPS&&Math.abs(b.p[1]-p[1])<=b.s[1]/2+r+EPS;
}
function fits(s,p,objects){
 const on=s.path?p[1]>=s.p[1]+radius&&lineNear(p,s.path).d<=s.s[0]/2-radius:inside(s,p,-radius);
 return on&&!objects.some(b=>inside(b,p,radius)&&b.p[2]<s.p[2]+1);
}
function approach(item,s,objects){
 const a=item.stand;
 if(fits(s,a,objects))return a.slice();
 const yaw=Math.atan2(item.facing[1],item.facing[0]);
 for(const step of [.08,.15,.22,.3,.45,.6,.8,1.2])for(const i of [0,1,-1,2,-2,3,-3,4]){
  const angle=yaw+Math.PI*i/4;
  const p=[a[0]+step*Math.cos(angle),a[1]+step*Math.sin(angle),a[2]];
  if(fits(s,p,objects))return p;
 }
 return null;
}
function near(p,a,b){
 const dx=b[0]-a[0],dy=b[1]-a[1];
 const t=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1),0,1);
 const q=lerp(a,b,t);
 return {p:q,t,d:dist(p,q)};
}
function lineNear(p,path){
 let best={d:Infinity};
 for(let i=1;i<path.length;i++){
  const q=near(p,path[i-1],path[i]);
  if(q.d<best.d)best={...q,i};
 }
 return best;
}
function validate(d){
 need(d?.schema==='strataweft.scene/1'||(d?.schema==='strataweft.scene/2'&&d.design?.version===1),'Expected scene.json · strataweft.scene/1 or /2');
 const r=d.records, w=d.world;
 need(r&&r['world:root']&&w?.zones?.[w.start]&&w.planning?.plans&&d.catalog&&d.integrity,'Incomplete snapshot');
 if(d.knowledge){
  const meta=d.knowledge;
  need(meta.profiles&&meta.zones&&meta.styles&&meta.trace&&meta.roles,'Missing knowledge snapshot');
  for(const [z,list] of Object.entries(meta.zones)){
   need(Object.hasOwn(w.zones,z)&&Array.isArray(list)&&list.every(id=>Object.hasOwn(meta.profiles,id)),z+' · profile');
  }
  for(const z of Object.keys(w.zones))need(Object.hasOwn(meta.zones,z),z+' · missing knowledge');
  const definitions={...meta.rules,...meta.profiles};
  for(const [key,targets] of Object.entries(meta.targets||{})){
   const def=definitions[key], [group,name]=key.split('.');
   need(def&&Array.isArray(targets)&&targets.length&&targets.every(id=>Object.hasOwn(r,id)||Object.hasOwn(d.design.finds,id)),key+' · missing target');
   if(def.representationRole)need(meta.roles[group]?.[name]===def.representationRole,key+' · 3D role');
  }
  for(const [rule,entry] of Object.entries(definitions)){
   for(const source of entry.sources||[])need(Object.hasOwn(meta.sources||{},source),rule+' · missing source '+source);
  }
  for(const [key,list] of Object.entries(meta.trace)){
   const decision=r[r[key]?.decision];
   for(const [prop,rule] of Object.entries(list)){
    need(decision?.why?.[prop]?.via?.endsWith('/preset.'+rule)&&Object.hasOwn(meta.profiles,rule)&&meta.used?.[rule]?.[prop]?.includes(key),key+' · '+prop);
   }
  }
 }
 const keys=sorted(r);
 need(keys.length<100000,'Scene too large');
 const count={};
 for(const id of keys){
  const v=r[id],kind=id.split(':')[0];
  need(id.includes(':')&&v&&typeof v==='object'&&Object.hasOwn(Object.prototype,kind)===false,id);
  count[kind]=(count[kind]||0)+1;
  const ref=(key,tag)=>need(typeof v[key]==='string'&&Object.hasOwn(r,v[key])&&(!tag||v[key].startsWith(tag+':')),id+' · '+key);
  if(kind!=='world')ref('parent');
  if(v.decision)ref('decision','decision');
  if(v.sizeH)need(vec(v.sizeH)&&Math.min(...v.sizeH)>0&&Math.max(...v.sizeH)<10000,id+' · sizeH');
  if(kind==='zone'){
   const z=id.slice(5);
   need(Object.hasOwn(w.zones,z)&&Object.hasOwn(w.planning.plans,z)&&w.sites[w.zones[z].site]&&
        !['__proto__','constructor','prototype'].includes(z)&&r['room:'+z+'.'+w.planning.plans[z].entry],id+' · zone');
  }
  if(kind==='room')need(vec(v.originH)&&vec(v.sizeH)&&r['zone:'+v.zone]&&w.zones[v.zone],id+' · room');
  if(kind==='placement'){ref('instance','instance');ref('host');need(vec(v.offsetH)&&vec(v.standH)&&vec(v.sizeH)&&vec(v.facing),id)}
  if(kind==='instance'){ref('variant','variant');need(r['zone:'+v.zone]&&w.sites[v.origin?.site]&&Array.isArray(v.history),id)}
  if(kind==='variant')ref('typeRef','type');
  if(kind==='port'){ref('connection','connection');need(!v.xyz||vec(v.xyz),id)}
  if(kind==='connection'){
   ref('a','port');ref('b','port');
   for(const q of ['blocks','needs','sets','clears','requires','unless','moves','effects','via'])need(Array.isArray(v[q]),id+' · '+q);
   need(v.via.every(a=>vec(a))&&v.effects.every(k=>r[k]?.parent),id+' · geometry');
   need(v.a!==v.b&&[v.a,v.b].every(k=>r[k].connection===id)&&v.widthH>0&&Number.isFinite(v.widthH),id+' · ends');
  }
 }
 need(count.instance===count.placement&&count.port===2*count.connection&&count.room<=3000,'Registry mismatch');
 for(const k of sorted(d.counts||{}))need(count[k]===d.counts[k],k+' · count');
 return keys;
}
function segmentBounds(a,b,w){
 return [Math.min(a[0],b[0])-w,Math.min(a[1],b[1])-w,Math.max(a[0],b[0])+w,Math.max(a[1],b[1])+w];
}
function clean(path){
 const out=[];
 for(const p of path){
  const a=out.at(-2),b=out.at(-1);
  if(b&&dist(p,b)<EPS)continue;
  if(a&&((a[0]===b[0]&&b[0]===p[0])||(a[1]===b[1]&&b[1]===p[1]))){
   if((b[0]-a[0])*(p[0]-b[0])+(b[1]-a[1])*(p[1]-b[1])<0)return null;
   out.pop();
  }
  out.push(p);
 }
 return out;
}
function trace(path,width,blocks,source,target){
 let sum=0;
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],rect=segmentBounds(a,b,width/2+.06);
  if(blocks.some(o=>(o.id!==source||i!==1)&&(o.id!==target||i!==path.length-1)&&overlaps(rect,o.rect)))return Infinity;
  sum+=dist(a,b);
 }
 return sum;
}
function mountPath(path,x,y){
 for(let n=1;n<path.length;n++){
  const a=path[n-1],b=path[n],len=dist(a,b)||1;
  if(y<=len||n===path.length-1){
   const p=lerp(a,b,clamp(y/len,0,1));
   p[0]+=x*(b[1]-a[1])/len;p[1]-=x*(b[0]-a[0])/len;
   return p;
  }
  y-=len;
 }
}
function compile(d,compact=false){
 const keys=validate(d),r=d.records,w=d.world,group=k=>keys.filter(x=>x.startsWith(k+':'));
 const visual=d.knowledge?.roles||library;
 const enhanced=d.schema==='strataweft.scene/2';
 const geo={schema:enhanced?'strataweft.spatial/2':SCHEMA,version:d.knowledge?.version||(enhanced?'1.6.0':VERSION),scene:d.integrity,catalog:d.catalog,unit:'H',axes:'east south up',
  zones:{},spaces:{},parts:{},edges:{},ports:{},items:{},markers:{},problems:[]};
 const {zones,spaces,parts,edges,ports,items,markers,problems}=geo, blocks=[],zids=sorted(w.zones);
 const plan=z=>w.planning.plans[z], rid=(z,k)=>'room:'+z+'.'+k;
 const vals=id=>r[r[id]?.decision]?.values||{};
 const issue=(id,reason,details={})=>problems.push({id,reason,...details});
 // Keep local surveyed dimensions and elevations. Origins in world.json are diagram coordinates.
 const order=[w.start,...zids.filter(z=>z!==w.start)];
 const cols=Math.ceil(Math.sqrt(order.length));
 let rowBottom=0,prevRight=0,top=0;
 for(let j=0;j<order.length;j++){
  const z=order[j],roomIds=group('room').filter(id=>r[id].zone===z);
  need(roomIds.length,z+' · no rooms');
  const raw=roomIds.map(id=>r[id]),lo=[0,1].map(k=>Math.min(...raw.map(v=>v.originH[k]))),
    hi=[0,1].map(k=>Math.max(...raw.map(v=>v.originH[k]+v.sizeH[k])));
  const entry=rid(z,plan(z).entry),e=r[entry],st=r['street:'+z],ct=r['court:'+z];
  need(e&&ct&&st&&st.pathH.length>1&&st.pathH.every(p=>vec(p,2)),z+' · entrance');
  const cx=e.originH[0]+e.sizeH[0]/2,cy=hi[1]+ct.sizeH[1]/2+3;
  const path=st.pathH.map(([x,y])=>[cx+x,cy+ct.sizeH[1]/2+st.widthH+1+y,e.originH[2]]);
  lo[0]=Math.min(lo[0],cx-ct.sizeH[0]/2,...path.map(p=>p[0]-st.widthH/2));
  hi[0]=Math.max(hi[0],cx+ct.sizeH[0]/2,...path.map(p=>p[0]+st.widthH/2));
  hi[1]=Math.max(hi[1],...path.map(p=>p[1]+st.widthH/2));
  if(j%cols===0){prevRight=0;top=j?rowBottom+26:0}
  const dx=prevRight-lo[0],dy=top-lo[1],floor=e.originH[2];
  prevRight=hi[0]+dx+20;rowBottom=Math.max(rowBottom,hi[1]+dy);
  const zone=zones[z]={id:'zone:'+z,entry,order:j,sourceOrigin:r['zone:'+z].origin,offset:[dx,dy,0],
    extent:[lo[0]+dx,top,hi[0]+dx,hi[1]+dy],floor,rule:'pack-local-plans',rooms:roomIds};
  for(const id of roomIds){
   const a=r[id],s=a.sizeH,[x,y,h]=a.originH;
   const offset=enhanced?(d.design.terraces?.[id]||0):0;
   spaces[id]=box(id,z,[dx+x+s[0]/2,dy+y+s[1]/2,h+offset],s,{level:a.parent,kind:a.kind,
    family:visual.room[a.kind]||'custom',place:a.place,ports:[],rule:'room-bounds'});
  }
  const court='court:'+z,street='street:'+z;
  spaces[court]=box(court,z,[dx+cx,dy+cy,floor],ct.sizeH,{kind:ct.kind,ports:[],rule:'entry-apron'});
  spaces[street]=box(street,z,[dx+path[0][0],dy+path[0][1],floor],enhanced?[d.design.zones[z].width,...st.sizeH.slice(1)]:st.sizeH,
    {path:path.map(p=>[p[0]+dx,p[1]+dy,p[2]]),kind:st.kind,ports:[],rule:'street-path'});
  for(const id of group('structure').filter(k=>r[k].zone===z)){
   const a=r[id],rooms=roomIds.filter(k=>r[k].place===a.place).map(k=>spaces[k]);
   const v=rooms[0]||spaces[court];
   const b=rooms.map(q=>bounds(q)),s=a.sizeH;
   const p=b.length?[Math.min(...b.map(q=>q[0]))+s[0]/2,Math.min(...b.map(q=>q[1]))+s[1]/2,Math.min(...rooms.map(q=>q.p[2]))]:
    [v.p[0]+(v.s[0]+s[0])/2+2,v.p[1],floor];
   const family=visual.place[a.template?.slice(6)]||'custom';
   parts[id]=box(id,z,p,s,{role:a.depth,rule:'envelope',owner:id,rooms:rooms.map(q=>q.id),
    family,program:a.form,enclosure:visual.program[a.form]});
   const fid='facade:'+id.slice(10);
   if(r[fid])parts[fid]=box(fid,z,[p[0],p[1]+s[1]/2,p[2]],r[fid].sizeH,{owner:id,role:'facade',rule:'front'});
  }
 }
 for(const b of Object.values(spaces)){
  if(b.path){
   for(let i=1;i<b.path.length;i++)blocks.push({id:b.id,rect:segmentBounds(b.path[i-1],b.path[i],b.s[0]/2)});
  }else blocks.push({id:b.id,rect:bounds(b)});
 }
 for(const k of group('placement')){
  const a=r[k],row=r[a.instance],b=spaces[a.host]||parts[a.host]||parts[r[a.host]?.parent]||spaces[r[a.host]?.parent];
  if(!b){issue(k,'support');continue}
  const map=([x,y,h])=>b.path?point(mountPath(b.path,x-b.s[0]/2,y),2,h):
   [b.p[0]-b.s[0]/2+x,b.p[1]-b.s[1]/2+y,b.p[2]+h];
  const p=map(a.offsetH),stand=map(a.standH);
  const variant=r[row.variant],type=variant.typeRef.slice(5);
  const fallback=!!variant.fallback||!Object.hasOwn(visual.type,type);
  if(fallback)issue(a.instance,'unknown-type',{type:variant.typeRef});
  items[a.instance]=box(a.instance,b.zone,p,a.sizeH,{owner:b.id,placement:k,variant:row.variant,stand,fallback,
   facing:b.path?[stand[0]-p[0],stand[1]-p[1],0]:a.facing,rule:'local-placement'});
 }
 function candidates(host,port,width,other){
  const b=spaces[host],opts=[],fixed=r[port].xyz,off=zones[b.zone].offset;
  if(b.path)return [{p:b.p,axis:1,sign:-1,width,host}];
  for(let axis=0;axis<2;axis++)for(const sign of [-1,1]){
   const cross=1-axis,wall=b.p[axis]+sign*b.s[axis]/2;
   const clear=Math.min(width,b.s[cross]-.32),limit=(b.s[cross]-clear)/2-.1;
   if(clear<.5)continue;
   for(const delta of new Set([0,clamp(other.p[cross]-b.p[cross],-limit,limit),limit,-limit])){
    let p=point(point(b.p,axis,wall-b.p[axis]),cross,delta);
    if(fixed){
     p=fixed.map((v,k)=>v+off[k]);if(Math.abs(p[axis]-wall)>.01||Math.abs(p[cross]-b.p[cross])>limit+.1||Math.abs(p[2]-b.p[2])>EPS)continue;
    }
    if(b.ports.some(k=>ports[k].axis===axis&&ports[k].sign===sign&&
       Math.abs(ports[k].p[cross]-p[cross])<(ports[k].width+clear)/2+.06))continue;
    if(Object.values(items).some(v=>v.owner===host&&Math.abs(v.p[axis]-wall)<v.s[axis]/2+.38&&
       Math.abs(v.p[cross]-p[cross])<v.s[cross]/2+Math.min(.36,clear/2)))continue;
    opts.push({p,axis,sign,width:clear,host,measured:!!fixed});
   }
  }
  return opts;
 }
 function route(A,B,width,via){
  let best=null,score=Infinity;
  const h=width/2+.36;
  for(const a of A)for(const b of B){
   const u=point(a.p,a.axis,a.sign*h),v=point(b.p,b.axis,b.sign*h);
   const lower=Math.abs(u[0]-v[0])+Math.abs(u[1]-v[1])+2*h;
   if(lower>score)continue;
   const paths=[[[u[0],v[1]]],[[v[0],u[1]]]];
   for(let k=0;k<2;k++){
    const mid=(u[k]+v[k])/2;
    for(const value of [mid,Math.max(u[k],v[k])+5,Math.min(u[k],v[k])-5,Math.max(u[k],v[k])+12,Math.min(u[k],v[k])-12]){
     paths.push([point(u,k,value-u[k]),point(v,k,value-v[k])]);
    }
   }
   for(const turns of via.length?[via]:paths){
    const path=clean([a.p,u,...turns,v,b.p]);if(!path||path.length<2)continue;
    const length=trace(path,width,blocks,a.host,b.host);
    const total=length+3*(path.length-2);
    if(total<score){score=total;best={a,b,path,length};if(path.length===2)break}
   }
  }
  return best;
 }
 const rank=id=>{const a=r[id];return a.source==='approach'?0:a.source==='route'?3:a.kind==='return'?(enhanced&&!compact?1.5:2):
  enhanced&&!compact&&group('connection').some(k=>r[k].kind==='return'&&r[r[k].b].parent===r[a.b].parent)?1.7:1};
 for(const id of group('connection').sort((a,b)=>rank(a)-rank(b))){
  const link=r[id],a=r[link.a].parent,b=r[link.b].parent,A=spaces[a],B=spaces[b];
  need(A&&B,id+' · landing');
  const kind=link.kind,width=link.widthH;
  const mode=a===b?'action':visual.link[kind]||(['time','ferry','voice'].includes(kind)?'transfer':'walk');
  const e=edges[id]={id,a,b,kind,mode,zone:A.zone,width,both:link.both,ends:[link.a,link.b],path:[],
   needs:link.needs,blocks:link.blocks,requires:link.requires,unless:link.unless,moves:link.moves,
   sets:link.sets,clears:link.clears,rule:mode==='walk'?'clear-corridor':'paired-landings'};
  if(mode!=='walk'){
   e.path=[A.p,B.p];e.length=0;
   for(const [i,s] of [A,B].entries())ports[e.ends[i]]={host:s.id,p:s.p,connection:id,rule:'landing'};
   continue;
  }
  const via=(link.via||[]).map(q=>q.map((x,n)=>x+zones[A.zone].offset[n]));
  const ca=candidates(a,link.a,width,B),cb=candidates(b,link.b,width,A);
  let res=route(ca,cb,width,via);
  if(enhanced&&!compact&&kind==='return'&&!via.length&&link.source==='plan'){
   for(const start of ca)for(const end of cb){
    const u=point(start.p,start.axis,start.sign*1.35),v=point(end.p,end.axis,end.sign*1.35);
    const sample=[start.p,u,...Array.from({length:16},(_,i)=>lerp(u,v,(i+1)/16)),end.p];
    const length=trace(sample,width,blocks,a,b);
    if(length<(res?.length??Infinity))res={a:start,b:end,path:[start.p,u,v,end.p],length,form:'direct'};
   }
  }
  // Leave a second slot on the entry wall for a far-side release inside the loop.
  if(res&&A.kind==='recess'&&B.id===zones[A.zone].entry&&res.a.axis===1&&res.b.axis===1&&
     group('connection').some(k=>r[k].kind==='return'&&r[r[k].a].parent===b)){
   const slide=side=>candidates(side.host,side===res.a?link.a:link.b,width,{p:point(side.p,0,-.52)})
    .filter(p=>p.axis===side.axis&&p.sign===side.sign&&p.p[0]<side.p[0]-.4);
   const other=route(slide(res.a),slide(res.b),width,via);
   if(other)Object.assign(res,other);
  }
  if(!res){e.mode='gap';issue(id,'clearance',{ends:e.ends,hosts:[a,b],locations:[A.p,B.p]});continue}
  if(enhanced&&!compact&&!via.length&&!r[link.a].xyz&&!r[link.b].xyz&&link.source==='plan')
   Land.shape(res,e,d,p=>trace(p,width,blocks,a,b));
  if(enhanced&&d.design.crossing?.over===id&&!via.length&&!r[link.a].xyz&&!r[link.b].xyz)
   Land.bridge(res,e,d,p=>trace(p,width,blocks,a,b));
  const dz=B.p[2]-A.p[2];
  e.length=res.length;
  // Keep the departure level over the high island and change elevation at the lower end.
  let at=0;
  const run=A.zone===B.zone||!dz?e.length:Math.min(e.length,Math.max(6,Math.abs(dz)*4));
  const offset=dz<0?e.length-run:0;
  const height=t=>A.p[2]+dz*clamp((t-offset)/run,0,1);
  for(let i=0;i<res.path.length;i++){
   const p=res.path[i],delta=i?dist(res.path[i-1],p):0;
   const knot=dz<0?offset:run;
   if(at+.05<knot&&knot<at+delta-.05){
    const q=lerp(res.path[i-1],p,(knot-at)/delta);
    e.path.push([q[0],q[1],height(knot)]);
   }
   at+=delta;
   e.path.push([p[0],p[1],height(at)]);
  }
  e.grade=dz/run;
  if(Math.abs(e.grade)>.86&&kind!=='drop'){e.mode='gap';issue(id,'grade',{ends:e.ends,hosts:[a,b],locations:[res.a.p,res.b.p]});continue}
  for(const [i,s] of [res.a,res.b].entries()){
   const key=e.ends[i];
   ports[key]={...s,connection:id,rule:s.measured?'surveyed':'wall-slot'};
   spaces[s.host].ports.push(key);
  }
  e.segments=[];
  for(let i=1;i<e.path.length;i++){
   const p=e.path[i-1],q=e.path[i];
   const seg=box(id+'#'+i,A.zone,lerp(p,q,.5),[dist(p,q),width,.2],{owner:id,role:'span',from:p,to:q,
    steps:Math.abs(p[2]-q[2])>.05&&kind!=='ramp'?Math.ceil(Math.abs(p[2]-q[2])/.18):0,rule:'join-landings'});
   e.segments.push(seg.id);parts[seg.id]=seg;
   const slices=enhanced&&p[0]!==q[0]&&p[1]!==q[1]?Math.ceil(dist(p,q)):1;
   for(let j=0;j<slices;j++)blocks.push({id,rect:segmentBounds(lerp(p,q,j/slices),lerp(p,q,(j+1)/slices),width/2+.04)});
  }
 }
 if(enhanced&&!compact&&geo.problems.some(o=>o.reason==='clearance')){
  const retry=compile(d,true);
  if(retry.problems.length<geo.problems.length){
   retry.rejected=geo.problems;retry.strategy='compact';return retry;
  }
 }
 if(enhanced)Land.gate(d,geo);
 // Partition every wall by its actual openings. The same intervals define collision and meshes.
 for(const s of Object.values(spaces)){
  if(!s.level)continue;
  const [x,y,z]=s.p;
  for(const axis of [0,1])for(const sign of [-1,1]){
   const cross=1-axis,wall=s.p[axis]+sign*s.s[axis]/2,lo=s.p[cross]-s.s[cross]/2,hi=lo+s.s[cross];
   let start=lo,idx=0;
   const pref=s.id+'#wall.'+axis+'.'+sign+'.';
   function wallPart(l,h,d=0,role='wall'){
    if(h-l<EPS||s.s[2]<=d)return;
    const p=[x,y,z+d],size=[.16,.16,s.s[2]-d];
    size[cross]=h-l;p[axis]=wall+sign*.08;p[cross]=(l+h)/2;
    const k=pref+idx++;
    parts[k]=box(k,s.zone,p,size,{axis,sign,owner:s.id,role,rule:'cut-openings'});
   }
   const ps=s.ports.map(k=>ports[k]).filter(p=>p.axis===axis&&p.sign===sign).sort((a,b)=>a.p[cross]-b.p[cross]);
   for(const t of ps){
    const a=t.p[cross]-t.width/2,b=a+t.width;
    wallPart(start,a);wallPart(a,b,Math.min(1.85,s.s[2]-.1),'lintel');start=b;
   }
   wallPart(start,hi);
  }
  const k=s.id+'#roof';
  parts[k]=box(k,s.zone,[x,y,z+s.s[2]],s.s.slice(0,2).map(q=>q+.55).concat([Math.min(3,Math.min(...s.s.slice(0,2))*.35)]),
    {owner:s.id,role:'roof',profile:vals('structure:'+s.zone+'.'+s.place).roof||'flat',rule:'roof-envelope'});
 }
 for(const k of [...group('action'),...group('point')]){
  const row=r[k],s=spaces[row.parent];need(s,k);
  const fixed=row.precision==='plan',off=zones[s.zone].offset;
  const p=fixed?row.xyz.map((x,i)=>x+off[i]):point(s.p,0,(row.local?1:-1)*s.s[0]*.2);
  markers[k]={id:k,p,owner:s.id,zone:s.zone,rule:fixed?'surveyed':'room-hint',related:row.point||null};
 }
 for(const k of group('action'))if(markers[k].related)markers[k].p=markers[markers[k].related].p;
 const furniture=new Map();
 for(const item of Object.values(items)){
  if(!furniture.has(item.owner))furniture.set(item.owner,[]);
  furniture.get(item.owner).push(item);
 }
 for(const item of Object.values(items)){
  const b=spaces[item.owner]||parts[item.owner];
  if(b&&!b.path&&(!inside(b,item.stand)||!inside(b,item.p)))issue(item.id,'outside');
  item.approach=spaces[item.owner]?approach(item,b,furniture.get(item.owner)):item.stand.slice();
  item.approachRule=item.approach&&dist(item.approach,item.stand)<EPS?'stand':'clearance';
  if(!item.approach)issue(item.id,'stand');
 }
 geo.collisions={
  radius, height:1, walkable:[...Object.keys(spaces),...Object.keys(edges).filter(k=>edges[k].mode==='walk')],
  solids:[...Object.keys(items),...Object.keys(parts).filter(k=>parts[k].role==='wall')],
  conditional:Object.keys(edges).filter(k=>{const e=edges[k];return !e.both||e.needs.length||e.blocks.length||e.requires.length||e.unless.length})
 };
 if(enhanced)Land.build(d,geo);
 return geo;
}
function context(d,geo,closures=[]){
 const closed=new Set(closures);
 const r=d.records,w=d.world;
 const flood=Object.values(r).filter(v=>v.template==='effect.flood'&&v.status==='local');
 let flags,local;
 const edges=geo.edges,spaces=geo.spaces;
 function reset(){flags=new Set(w.initial);local=new Set()}
 reset();
 const aid=(zone,id)=>'action:'+zone+'.'+id;
 function permitted(row,z){
  return (row.needs||[]).every(k=>flags.has(k))&&!(row.blocks||[]).some(k=>flags.has(k))&&
   (row.requires||[]).every(k=>local.has(aid(z,k)))&&!(row.unless||[]).some(k=>local.has(aid(z,k)));
 }
 function open(id,back=false){
  const e=edges[id];
  return e&&!closed.has(id)&&e.mode!=='gap'&&(!back||e.both)&&permitted(r[id]||e,e.zone)&&
    (!geo.land||!geo.barriers[id]||geo.barriers[id].controls.every(k=>local.has(k)));
 }
 function apply(id,back=false){
  if(!open(id,back))return false;
  const edge=r[id]||edges[id];
  for(const k of edge.clears)flags.delete(k);
  for(const k of edge.sets)flags.add(k);
  return true;
 }
 function toggle(id){
  if(id.startsWith('action:')){
   if(local.has(id))local.delete(id);
   else if(permitted(r[id].rule,geo.markers[id].zone))local.add(id);
   else return false;
  }else{
   need(Object.hasOwn(w.flags,id),'flag');
   if(flags.has(id))flags.delete(id);else flags.add(id);
  }
  return true;
 }
 function wet(k){
  return flood.some(v=>
   (v.rooms?.includes(k)||v.links.some(id=>edges[id]?.b===k))&&!v.controls.every(id=>local.has(id)));
 }
 // Walking is confined to the current host and its actual incident edges, even where projections overlap.
 const byRoom={};
 for(const item of Object.values(geo.items))(byRoom[item.owner]??=[]).push(item);
 function clear(s,p){
  if(wetRooms.has(s.id)||land?.barred(s,p))return false;
  return fits(s,p,byRoom[s.id]||[]);
 }
 const wetRooms=new Set(),land=geo.land?Land.runtime(d,geo,closed):null;
 function update(){
  wetRooms.clear();
  for(const k of Object.keys(spaces))if(wet(k))wetRooms.add(k);
 }
 update();
 function safe(id){
  const s=spaces[id];
  if(!s||wetRooms.has(id))return null;
  if(s.path&&land)return land.surface(s.path.at(-2));
  for(const dx of [0,1,-1])for(const dy of [0,1,-1]){
   const p=point(point(s.p,0,dx*.26*s.s[0]),1,dy*.26*s.s[1]);
   if(clear(s,p))return {id,p};
  }
  return null;
 }
 function move(loc,dx,dy){
  const n=Math.ceil(Math.hypot(dx,dy)/.07);
  for(let i=0;i<n;i++)loc=step(loc,dx/n,dy/n);
  return loc;
 }
 function step(loc,dx,dy){
  const s=spaces[loc.id],p=[loc.p[0]+dx,loc.p[1]+dy,loc.p[2]];
  if(land&&land.exterior(loc.id))return land.step(loc,p,clear,open);
  if(s){
   if(clear(s,p))return {id:s.id,p};
   if(land&&land.gateOut(s,p)){
    const gate=geo.ports[geo.side];
    return (p[0]-gate.p[0])*gate.sign>0?land.surface(p)||loc:{id:s.id,p};
   }
   for(const k of s.ports){
    const t=geo.ports[k],e=edges[t.connection],rev=e.b===s.id;
    if(!open(e.id,rev)||Math.abs(p[1-t.axis]-t.p[1-t.axis])>t.width/2-radius)continue;
    const ahead=(p[t.axis]-t.p[t.axis])*t.sign;
    if(ahead< -radius-.11||ahead>.38)continue;
    if(ahead<=0)return {id:s.id,p};
    if(land&&e.exterior)return land.surface(p)||loc;
    return {id:e.id,p,back:rev};
   }
   return loc;
  }
  const e=edges[loc.id];
  if(!e||!open(e.id,loc.back))return loc;
  for(const k of e.ends){
   const t=geo.ports[k],b=spaces[t.host];
   const d=(p[t.axis]-t.p[t.axis])*t.sign;
   if(d<=0&&d>-.22&&Math.abs(p[1-t.axis]-t.p[1-t.axis])<=t.width/2-radius){
    if(!e.both&&t.host===e.a)return loc;
    const insidePoint=point(t.p,t.axis,-t.sign*(radius+.02));
    insidePoint[1-t.axis]=p[1-t.axis];
    if(clear(b,insidePoint)){
     if(t.host===(loc.back?e.a:e.b)){apply(e.id,loc.back);update()}
     return {id:t.host,p:insidePoint};
    }
   }
  }
  const q=lineNear(p,e.path);
  if(q.d>e.width/2-radius)return loc;
  p[2]=q.p[2];
  return {...loc,p};
 }
 const api={open,apply:(...a)=>{let ok=apply(...a);update();return ok},toggle:id=>{let ok=toggle(id);update();return ok},
  reset:()=>{reset();update();land?.reset()},get flags(){return flags},get local(){return local},wet:id=>wetRooms.has(id),safe,move,clear};
 if(land)land.attach(api);
 return api;
}
return {VERSION,SCHEMA,library,compile,validate,context,dist,lerp,clamp,near,bounds,inside,point};
})();
const Land=typeof module!=='undefined'&&module.exports?require('./land.js')(Spatial):makeLandscape(Spatial);
if(typeof module!=='undefined'&&module.exports){
 module.exports=Spatial;
 if(require.main===module){
  const fs=require('node:fs');
  const scene=JSON.parse(fs.readFileSync(process.argv[2],'utf8').replace(/^\uFEFF/,''));
  const result=Spatial.compile(scene),out=JSON.stringify(result,null,2)+'\n';
  if(process.argv[3])fs.writeFileSync(process.argv[3],out,{flag:'wx'});else process.stdout.write(out);
  if(result.problems.length)process.exitCode=1;
 }
}
