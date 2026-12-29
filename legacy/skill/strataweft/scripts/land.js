/* Generated surfaces and affordances. No DOM, camera or rendering code. */
function makeLandscape(S){
'use strict';
const {point,clamp,dist,lerp,near,inside}=S,values=Object.values;
function salt(key,seed){
 let n=seed|0;for(const x of key)n=Math.imul(n^x.charCodeAt(0),16777619);
 return n>>>0;
}
function closest(p,points){
 let best={d:Infinity};
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],t=clamp(((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/(dist(a,b)**2||1),0,1);
  const q=lerp(a,b,t),d=dist(p,q);if(d<best.d)best={d,p:q,i,t};
 }
 return best;
}
function shape(res,e,d,cost){
 const plan=d.world.planning.plans[e.zone];
 if(plan.source!=='draft'||plan.locks.length)return;
 const n=salt(e.id,d.design.seed);
 const [p,q]=[res.a.p,res.b.p],len=dist(p,q);
 if(len<6)return;
 const picks=[{path:res.path,length:res.length,form:res.form||'axis',score:res.length}];
 const preferred=e.kind==='return'?'direct':e.kind==='threshold'||(d.records[e.ends[0]].parent.endsWith('.spur')&&d.records[e.ends[1]].parent.endsWith('.entry'))?'axis':'bend';
 const u=point(p,res.a.axis,res.a.sign*1.5),v=point(q,res.b.axis,res.b.sign*1.5);
 const dx=(p[1]-q[1])/len,dy=(q[0]-p[0])/len;
 for(const sign of [0,(n&1)?1:-1,(n&1)?-1:1]){
  const a=lerp(u,v,.36),b=lerp(u,v,.69);
  const h=sign*Math.min(3,len*(.12+.018*(n%6)));
  for(const k of [a,b]){k[0]+=dx*h;k[1]+=dy*h}
  const path=sign?[p,u,a,b,v,q]:[p,u,v,q];
  const length=cost(path),form=sign?'bend':'direct';
  if(Number.isFinite(length))picks.push({path,length,form,score:length+(preferred===form?-4:1)});
 }
 picks.sort((a,b)=>a.score-b.score);
 if(preferred==='axis')picks.sort((a,b)=>Number(b.form==='axis')-Number(a.form==='axis'));
 e.variants=picks.map(({form,score})=>({form,score}));e.form=picks[0].form;
 Object.assign(res,picks[0]);
}
function bridge(res,e,d,cost){
 const u=res.a.p,v=res.b.p,dx=v[0]-u[0],dy=v[1]-u[1];
 if(dx<44||dy<16||res.a.axis!==1||res.b.axis!==0)return;
 const schemes=[{form:'axis',path:res.path,length:res.length,score:res.length}];
 for(const h of [6,10,14]){
  const path=[u,point(u,1,h),[u[0]+dx*.37,v[1]-4-h*.6,u[2]],[v[0]-23,v[1],u[2]],v];
  const length=cost(path);
  if(Number.isFinite(length))schemes.push({form:'viaduct',path,length,score:length+Math.abs(h-(6+d.design.seed%3*4))});
 }
 schemes.sort((a,b)=>a.score-b.score);
 e.variants=schemes.map(({form,score})=>({form,score}));e.form=schemes[0].form;
 Object.assign(res,schemes[0]);
}
function gate(d,g){
 const x=d.design.crossing;
 if(!x)return;
 const b=g.spaces[x.entry],e=g.edges[x.over];
 if(!b||!e||!e.path.length||b.zone!==g.spaces[e.b].zone)throw Error('crossing.entry');
 const sign=b.p[0]>g.spaces[e.a].p[0]?-1:1;
 const p=point(b.p,0,sign*b.s[0]/2);
 const candidates=[0,.4,-.4,.8,-.8].map(dy=>point(p,1,dy));
 const pos=candidates.find(q=>Math.abs(q[1]-b.p[1])+1<b.s[1]/2&&
  !b.ports.some(k=>dist(g.ports[k].p,q)<1.9)&&!values(g.items).some(i=>i.owner===b.id&&inside(i,q,.82)));
 if(!pos)throw Error(x.entry+' · no free side entrance');
 const id='outside:'+b.zone;
 g.ports[id]={p:pos,axis:0,width:1.65,sign,host:b.id,rule:'house.cross'};
 b.ports.push(id);g.side=id;
}
function sample(t,x,y){
 const fx=(x-t.x)/t.cell,fy=(y-t.y)/t.cell,i=Math.floor(fx),j=Math.floor(fy);
 if(i<0||i>=t.w||j<0||j>=t.h)return null;
 const tile=t.cells[j*t.w+i];if(!tile)return null;
 const u=fx-i,v=fy-j,a=j*(t.w+1)+i,b=a+t.w+1,H=t.heights;
 const h=u>v?(1-u)*H[a]+(u-v)*H[a+1]+v*H[b+1]:(1-v)*H[a]+(v-u)*H[b]+u*H[b+1];
 return {p:[x,y,h],id:'land:'+tile,tile:j*t.w+i};
}
function build(d,g){
 const cfg=d.design,seed=cfg.seed;
 const zs=values(g.zones).map(z=>({...z,id:z.id.slice(5)}));
 g.problems.push(...cfg.issues);
 const x=Math.floor(Math.min(...zs.map(z=>z.extent[0])))-9,y=Math.floor(Math.min(...zs.map(z=>z.extent[1])))-10;
 const w=Math.ceil((Math.max(...zs.map(z=>z.extent[2]))-x+10)/2),h=Math.ceil((Math.max(...zs.map(z=>z.extent[3]))-y+11)/2);
 if(w*h>150000)throw Error('terrain extent exceeds budget');
 const t=g.land={x,y,w,h,cell:2,heights:[],cells:[],objects:[],features:[],trail:[],arches:[],rules:cfg.rules};
 if(d.knowledge?.climate)t.climate=d.knowledge.climate;
 g.barriers={};
 for(const e of values(g.edges))if(e.requires.length&&e.ends.every(k=>g.ports[k])){
  g.barriers[e.id]={controls:e.requires.map(k=>'action:'+e.zone+'.'+k),gates:e.ends.map(k=>{
    const p=g.ports[k];return {p:p.p.slice(),axis:p.axis,width:p.width,height:1.84};
  })};
 }
 const streets=[],courts=[];
 for(const [id,b] of Object.entries(g.spaces))if(b.level&&cfg.terraces?.[id])b.rule='ritual-terrace';
 for(const z of zs){
  const a=g.spaces['street:'+z.id],b=g.spaces['court:'+z.id],c=cfg.zones[z.id];
  streets.push(a);courts.push(b);
  let distance=0;
  const l=a.path.reduce((n,p,i,P)=>n+(i?dist(p,P[i-1]):0),0);
  for(const [j,q] of a.path.entries()){
   if(j)distance+=dist(q,a.path[j-1]);
   q[2]=b.p[2]-c.slope*distance/l;
  }
  a.stairs=a.path.slice(1).map((q,i)=>Math.ceil(Math.abs(q[2]-a.path[i][2])/.16));
  for(const item of values(g.items).filter(i=>i.owner===a.id)){
   for(const v of [item.p,item.stand,item.approach])if(v)v[2]=closest(v,a.path).p[2];
  }
  z.road=a;z.pad=b;
  const X=b.p[0],Y=b.p[1],Z=b.p[2];
  for(const side of [-1,1]){
   const at=[X+side*(b.s[0]/2-1.05),Y,Z];
   const height=({compute:7.2,procession:8.3,industry:10.5,treasury:6.5,cooperative:3.4,civic:4.6})[c.role];
   t.features.push({id:'zone:'+z.id,rule:c.form,role:c.role,p:at,side,solid:.8,height,cup:c.paired});
  }
 }
 if(g.side){
  const port=g.ports[g.side],edge=g.edges[cfg.crossing.over],src=g.spaces[edge.a].zone,dst=g.spaces[port.host].zone;
  g.spaces[port.host].ports=g.spaces[port.host].ports.filter(k=>k!==g.side);
  const from=g.spaces['court:'+src],border=g.zones[src].extent[2],other=g.zones[dst].extent[0];
  const sign=port.sign,ax=(border+other)/2;
  const line=edge.path.findIndex((p,i,P)=>i&&Math.min(P[i-1][0],p[0])<=ax&&Math.max(P[i-1][0],p[0])>=ax);
  if(line<1)throw Error('crossing requires adjacent zones with a horizontal span');
  const u=edge.path[line-1],v=edge.path[line],over=lerp(u,v,(ax-u[0])/(v[0]-u[0]));
  const level=Math.min(port.p[2]-1,over[2]-3.2),mid=from.p[1]+11+seed%4;
  const options=[mid,mid+5,mid+9].map((n,i)=>{
   const path=[from.p,point(from.p,1,2),point(point(from.p,0,9),1,2),[from.p[0]+24,n,from.p[2]-1.6],
    [ax-26,n+4,level+.8],[ax-10,n,level],[ax,n-2,level],[ax,over[1],level],
    [ax,port.p[1],level],point(port.p,0,sign*3),port.p];
   // Compress both switchbacks together on a narrow watershed. Reversing X here
   // creates two different heights at one ground sample and an impassable step.
   if(ax>from.p[0]+14&&path[4][0]<=path[3][0]+4){
    const start=path[2][0],run=ax-start;
    for(let j=3;j<=5;j++){
     const f=[.26,.53,.78][j-3];
     path[j]=[start+run*f,n+[0,3,1][j-3],from.p[2]+(level-from.p[2])*f];
    }
   }
   const cost=path.slice(1).reduce((sum,p,j)=>sum+dist(p,path[j])+(Math.abs(p[2]-path[j][2])>dist(p,path[j])*.45?100:0),0);
   return {path,cost:cost+(i===seed%3?0:16)};
  }).sort((a,b)=>a.cost-b.cost);
  t.trail=options[0].path;t.choices=options.map(o=>o.cost);
  t.under={over,below:[ax,over[1],level],from:src,to:dst,source:from.id,destination:port.host,gate:g.side};
  t.arches=[-1,0,1].map(sign=>[ax,over[1]+sign*3.8,level]);
  for(const [i,p] of t.trail.entries())if(i>=3&&i<=6){
   const q=[point(p,1,1.6),point(p,0,-1.6),point(p,1,-1.6)].find(a=>closest(a,t.trail).d>1);
   if(q)t.features.push({id:'zone:'+src,rule:'water.trace',role:'shaft',p:q,side:1,solid:.42});
  }
 }
 const trails=t.trail;
 if(t.under){
  const p=g.spaces[t.under.source],z=g.zones[t.under.from],c=cfg.zones[t.under.from];
  if(c.slope&&z.extent[2]-p.p[0]>50)t.ravine={axis:z.extent[2]-17,y:p.p[1]-5,reach:16,rule:'water.work'};
 }
 function ravine(X,Y){
  const a=t.ravine;
  if(!a)return 99;
  const u=(X-a.axis-3.4*Math.sin(Y*.22)+.17*(Y-a.y))/7,v=(Y-a.y)/a.reach;
  return Math.hypot(u,v);
 }
 function midline(z){return (z.extent[1]+z.extent[3])*.5}
 function region(X,Y){
  let score=Infinity,z;
  for(const s of zs){
   const [x0,y0,x1,y1]=s.extent;
   const f=Math.hypot(Math.max(x0-X,0,X-x1),Math.max(y0-Y,0,Y-y1));
   if(f<score){score=f;z=s}
  }
  const distTrail=trails.length?closest([X,Y],trails).d:Infinity;
  const rim=5+1.7*Math.sin(Y*.37+X*.14)+1.3*Math.cos(X*.45-Y*.06);
  const tongue=g.side&&distTrail>5&&Y>midline(z)&&Math.abs(X-(z.extent[0]+z.extent[2])*.5-3*Math.sin(Y*.22))<2.3;
  const inside=score<rim&&!tongue||distTrail<5;
  return {z,on:inside&&(ravine(X,Y)>.73||distTrail<4||values(g.spaces).some(b=>!b.path&&insideRect(b,X,Y)))};
 }
 function insideRect(b,x,y){
  return inside(b,[x,y],1.4);
 }
 function elevation(X,Y){
  const {z}=region(X,Y),p=[X,Y],b=z.pad,a=z.road,c=cfg.zones[z.id],deep=c.slope?2.2:1.65;
  const [lo,top,hi,end]=z.extent;
  const ridge=(Math.sin((X+seed)*.17)+Math.cos((Y+seed)*.23))*.4;
  const falloff=Math.min(X-lo,hi-X,Y-top,end-Y);
  const low=z.floor-deep+ridge*1.6+Math.min(0,falloff)*.33;
  let height=low-5*clamp((1.53-ravine(X,Y))/.94,0,1);
  if(c.land==='cliff'||c.land==='terraces')height+=1.65*clamp((top+8-Y)/11,0,1);
  const rect=(B)=>Math.max(Math.abs(X-B.p[0])-B.s[0]/2,Math.abs(Y-B.p[1])-B.s[1]/2);
  const mix=(target,n)=>{height+=clamp(n,0,1)*(target-height)};
  for(const s of values(g.spaces))if(s.level&&rect(s)<2){
   mix(s.p[2]-.32,(2-rect(s))/2);
  }
  if(trails.length){
   const q=closest(p,trails);
   mix(q.p[2],(7-q.d)/4);
  }
  const road=closest(p,a.path);
  mix(road.p[2],(a.s[0]/2+6-road.d)/4);
  mix(b.p[2],(7-rect(b))/5);
  if(c.slope&&road.d<a.s[0]/2+1.75&&rect(b)>1.4)
   height=Math.min(height,road.p[2]-.255);
  if(g.side){
   const port=g.ports[g.side];mix(port.p[2],(5-dist(port.p,p))/2.5);
  }
  return Math.round(height*1000)/1000;
 }
 for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
  t.heights.push(elevation(x+2*i,y+2*j));
  if(i===w||j===h)continue;
  const X=x+i*2+1,Y=y+j*2+1,{on,z}=region(X,Y);
  t.cells.push(on?z.id:null);
 }
 for(let i=0;i<t.cells.length;i++){
  const z=t.cells[i],n=salt(String(i),seed);
  if(!z||n%17>0)continue;
  const p=sample(t,x+i%w*2+1,y+Math.floor(i/w)*2+1).p;
  if(values(g.spaces).some(s=>s.path?closest(p,s.path).d<4:inside(s,p,2.5))||
   values(g.edges).some(e=>e.path.length>1&&closest(p,e.path).d<3)||trails.length&&closest(p,trails).d<4)continue;
  t.objects.push({p,zone:z,kind:n%4?'pine':'rock',solid:n%4?.22:.56,height:1.6+n%31/10});
 }
 for(const f of t.features)f.p[2]=sample(t,...f.p)?.p[2]??f.p[2];
 for(const [id,meta] of Object.entries(cfg.bindings)){
  const marker=g.markers['point:'+id],a=meta.carrier&&g.items[meta.carrier],room=g.spaces[meta.host];
  if(a){
   marker.p=point(a.p,2,a.s[2]*.49);marker.approach=a.approach;marker.carrier=a.id;marker.part=meta.part;
  }else if(marker.rule!=='surveyed'){
   marker.p=point(room.p,0,-.24*room.s[0]);marker.approach=marker.p.slice();
  }
  if(meta.mark)marker.mark=meta.mark;
  marker.requires=meta.requires;marker.rule=a?'mounted-part':'floor-mark';
  if(a)marker.p=marker.p.map((x,i)=>x+a.facing[i]*a.s[i]*.55);
 }
 g.finds={};
 for(const [id,f] of Object.entries(cfg.finds)){
  const room=g.spaces[f.room],items=values(g.items).filter(o=>o.owner===f.room);
  const chest=items.find(o=>d.records[o.variant].typeRef==='type:chest');
  const cover=f.kind==='secret_walls',carry=f.kind==='chests'?chest:null;
  let p=carry?carry.p.slice():point(room.p,0,.26*room.s[0]);
  if(cover&&chest)p=point(chest.p,1,1.23);
  const approach=carry?point(chest.approach,1,.21):point(p,1,.72);
  g.finds[id]={...f,id,owner:f.room,p,approach,carrier:carry?.id||null,rule:cover?'secret.teach':'reward.side'};
 }
 g.passages={};
 if(t.under){
  const u=t.under;
  g.passages['track:lower']={id:'track:lower',a:u.source,b:u.destination,via:g.side,both:true,mode:'ground',path:t.trail,
   zone:u.from,name:cfg.crossing.name,reason:cfg.crossing.reason,rule:'water.trace',needs:[]};
 }
 g.collisions.walkable.push(...zs.map(z=>'land:'+z.id));
 g.collisions.land={cell:t.cell,apertures:g.side?[g.side]:[],obstacles:['land.objects','land.features','land.piers','land.hollows','barriers']};
 t.holes=values(g.spaces).filter(s=>s.level).map(s=>s.id);
 t.waterline=Math.min(...t.heights)-.65;
 t.piers=[];
 for(const e of values(g.edges))if(e.mode==='walk'&&(e.kind==='bridge'||g.spaces[e.a].zone!==g.spaces[e.b].zone)){
  for(const id of e.segments){
   const {from:a,to:b}=g.parts[id];
   for(let i=1,n=Math.ceil(dist(a,b)/8);i<n;i++){
    const p=lerp(a,b,i/n);
    if(t.trail.length&&closest(p,t.trail).d<3)continue;
    t.piers.push({id:e.id,p,solid:1.1});
   }
  }
 }
 t.hollows=t.arches.map(p=>({p,span:4.2,clear:2.1,depth:3.8}));
 t.features.forEach(f=>{f.opaque=true;f.height??=1.5});
 for(const o of t.objects)o.opaque=o.kind==='rock';
}
// Movement envelopes in H. Each impulse has its own ordinal and availability.
const defaultMotion={walkRise:.3,climb:1.25,fall:3,reach:3.6,extra:2.4,lift:1.35,boost:.95,dash:2.8,margin:.75,radius:.19};
function evaluate(moves,platform,profile={},abilities={}){
 const m={...defaultMotion,...profile},count={};
 let reach=0,peak=0,reason='';
 let previous='';
 for(const [index,move] of moves.entries()){
  count[move]=(count[move]||0)+1;
  if(!Object.hasOwn(abilities,move)||count[move]>abilities[move]){reason='ability:'+move;break}
  if(move==='jump'){
   if(count.jump===1){reach+=m.reach;peak=m.lift}
   else {reach+=m.extra*(count.jump===2?.87:.75);peak+=m.boost}
  }else if(move==='dash'){
   if(previous==='dash'||previous==='ledge')reason='recovery';
   reach+=m.dash*(index?.73:.9);
  }
  else if(move==='ledge'){
   if(!peak||!platform.grip||index!==moves.length-1)reason='grip';
   peak+=m.climb;
  }else if(move==='fall'){
   if(platform.rise>=0||platform.rise< -m.fall||moves.length!==1)reason='fall';
   reach=1.5;
  }else reason='unknown';
  previous=move;
 }
 const rise=platform.rise||0;
 const max=reach*(1-.32*Math.max(0,rise)/Math.max(.1,peak));
 const window=max*(m.margin??.75)-platform.gap;
 const safe=platform.width/2-m.radius;
 if(!reason){
  if(!moves.length||!Number.isFinite(window)||!Number.isFinite(safe)||rise>peak*.9||rise< -m.fall)reason='height';
  else if(platform.ceiling<peak+1.12)reason='ceiling';
  else if(safe<.32||platform.depth<1.1||platform.runup<.85)reason='footing';
  else if(window<0||max*.88<platform.gap+.22)reason='margin';
 }
 const samples=[];
 for(const speed of [1,.88])for(const offset of [-.18,.18])for(const side of [-.27,0,.27]){
  const valid=max*speed+offset>=platform.gap&&Math.abs(side)<=safe&&platform.depth>=.8+Math.abs(offset);
  samples.push({speed,offset,side,valid});
 }
 if(!reason&&samples.some(v=>!v.valid))reason='footing';
 return {ok:!reason,reason,max,window,safe,peak,samples};
}
function lane(course,row,options={}){
 const start=[0,0,0],end=[row.gap,0,row.rise];
 const platform={...course.landing,...row,...options},skills=options.abilities||course.abilities;
 const m=options.moves||row.moves,pass=evaluate(m,platform,options.profile,skills);
 // A claimed prerequisite is false if a smaller sequence already gives a comfortable landing.
 const alternatives=m.map((_,i)=>m.filter((_,j)=>i!==j)).filter(seq=>evaluate(seq,platform,options.profile,skills).ok);
 const required=!options.bypass&&!alternatives.length;
 const poses=[];
 if(pass.ok){
  for(let n=0;n<=32;n++){
   const t=n/32,p=lerp(start,end,t);
   p[2]+=4*t*(1-t)*pass.peak;
   if(p[2]+1>platform.ceiling)return {...pass,required,ok:false,reason:'ceiling'};
   poses.push(p);
  }
 }
 return {...pass,poses,required,alternatives};
}
function runtime(d,g,closed=new Set()){
 const t=g.land,m={...defaultMotion,...d.design.motion},opened=new Set(),visited=new Set();
 const exterior=id=>id.startsWith('land:')||id.startsWith('street:')||id.startsWith('court:');
 const blocks=[...t.objects,...t.features,...t.piers];
 const gate=closed.has(g.side)?null:g.ports[g.side];
 function gateOut(s,p){
  return gate&&s.id===gate.host&&Math.abs(p[1]-gate.p[1])<gate.width/2-m.radius&&(p[0]-gate.p[0])*gate.sign>-.31;
 }
 const solids=t.holes.map(k=>g.spaces[k]);
 const decks=values(g.edges).filter(e=>e.mode==='walk');
 function blocked(p){
  if(blocks.some(o=>dist(p,o.p)<o.solid+m.radius))return true;
  if(t.arches.some(a=>[-1,1].some(i=>Math.hypot(p[0]-a[0]-2.1*i,p[1]-a[1])<.52)))return true;
  for(const room of solids)if(inside(room,p,m.radius+.11)&&p[2]<room.p[2]+room.s[2]&&!(gateOut(room,p)&&!inside(room,p,-.25)))return true;
  for(const i of values(g.items))if(exterior(i.owner)&&inside(i,p,m.radius))return true;
  for(const e of decks){
   if(e.id.includes('.__'))continue;
   const q=closest(p,e.path);
   if(q.d<e.width/2+.08&&p[2]+1.1>q.p[2]-(e.kind==='bridge'?.62:.2))return true;
  }
  return false;
 }
 function surface(p){
  const q=sample(t,...p);if(!q||blocked(q.p))return null;
  for(const s of values(g.spaces))if(!s.level){
   if(s.path){
    const a=closest(p,s.path);
    if(a.d<=s.s[0]/2){
     const count=s.stairs[a.i-1];
     q.id=s.id;
     q.p[2]=count?lerp(s.path[a.i-1],s.path[a.i],(Math.min(count-1,Math.floor(a.t*count))+.5)/count)[2]:a.p[2];
    }
   }else if(inside(s,p)){q.id=s.id;q.p[2]=s.p[2]}
  }
  return q;
 }
 function step(loc,p,clear,open){
  if(gate&&Math.abs(p[1]-gate.p[1])<=gate.width*.5-m.radius){
   const depth=(p[0]-gate.p[0])*gate.sign;
   if(depth<0&&depth>-.28){
    const at=point(gate.p,0,-gate.sign*.28);at[1]=p[1];
    if(clear(g.spaces[gate.host],at))return {id:gate.host,p:at};
   }
  }
  const host=g.spaces[loc.id];
  if(host)for(const k of host.ports){
   const v=g.ports[k],e=g.edges[v.connection];
   if(!e.id.endsWith('.__entrance')||!open(e.id,e.b===loc.id)||Math.abs(p[1-v.axis]-v.p[1-v.axis])>v.width/2-m.radius)continue;
   const dot=(p[v.axis]-v.p[v.axis])*v.sign;
   if(dot>0&&dot<.22)return {id:e.id,p,back:e.b===loc.id};
  }
  const q=surface(p);
  if(!q||q.p[2]-loc.p[2]>m.walkRise||loc.p[2]-q.p[2]>.45)return loc;
  if(q.id.startsWith('land:')&&loc.id.startsWith('land:')&&Math.abs(q.p[2]-loc.p[2])>dist(p,loc.p)*.69+.002)return loc;
  return q;
 }
 function attach(api){
  const anchor=id=>g.finds[id]||g.markers[id];
  const has=k=>opened.has(k)||api.local.has(k)||api.flags.has(k);
  const available=id=>{
   const a=anchor(id);
   if(!a||api.wet(a.owner)||!(a.requires||[]).every(has))return false;
   const meta=d.world.objects?.[id.slice(6)];
   if(meta&&(!meta.needs.every(has)||meta.blocks.some(has)))return false;
   return values(d.world.quests||{}).every(q=>{
    const i=q.stages.findIndex(s=>'point:'+s.object===id);
    return i<1||q.stages.slice(0,i).every(s=>has('point:'+s.object));
   });
  };
  function choices(loc){
   if(!loc)return [];
   return [...Object.keys(g.finds),...Object.keys(g.markers)].filter(k=>{
    const a=anchor(k);return a.owner===loc.id&&available(k)&&!has(k)&&dist(a.approach||a.p,loc.p)<(a.kind==='chests'?.54:1.55);
   }).sort((a,b)=>dist(anchor(a).p,loc.p)-dist(anchor(b).p,loc.p));
  }
  function use(loc,k){
   if(!choices(loc).includes(k))return false;
   if(k.startsWith('action:'))return api.toggle(k);
   if(k.startsWith('point:')){
    for(const quest of values(d.world.quests||{})){
     const i=quest.stages.findIndex(s=>'point:'+s.object===k);
     if(i>0&&!quest.stages.slice(0,i).every(s=>has('point:'+s.object)))return false;
    }
   }
   opened.add(k);return true;
  }
  function leap(loc,dir,moves,skills){
   if(!loc||!exterior(loc.id))return null;
   const span=evaluate(moves,{gap:0,width:3,depth:2,runup:1,rise:moves[0]==='fall'?-1:0},m,skills).max*m.margin;
   for(let length=span;length>=.45;length-=.15){
    const dst=surface([loc.p[0]+dir[0]*length,loc.p[1]+dir[1]*length]);
    if(!dst)continue;
    const rise=dst.p[2]-loc.p[2];
    const test=evaluate(moves,{gap:length,rise,width:1.5,depth:1.5,grip:true,runup:1},m,skills);
    if(!test.ok)continue;
    let fits=[-.34,0,.34].every(side=>[-.22,.26].every(depth=>{
     const hit=surface([dst.p[0]+dir[0]*depth+dir[1]*side,dst.p[1]+dir[1]*depth-dir[0]*side]);
     return hit&&Math.abs(hit.p[2]-dst.p[2])<.3;
    }));
    for(let j=0;j<=16;j++){
     const f=j/16,at=lerp(loc.p,dst.p,f);
     at[2]+=test.peak*4*f*(1-f);
     if(solids.some(s=>inside(s,at,.24))||decks.some(e=>{const q=closest(at,e.path);return q.d<e.width*.5+.1&&at[2]+1.15>=q.p[2]-.6})||
         t.hollows.some(h=>Math.abs(h.p[0]-at[0])<h.span/2&&Math.abs(h.p[1]-at[1])<h.depth/2&&at[2]+1.1>h.p[2]+h.clear)||
         (sample(t,...at)?.p[2]??-99)>at[2]+.19||blocks.some(o=>dist(at,o.p)<o.solid+.19))fits=false;
    }
    if(fits)return {dst,peak:test.peak};
   }
   return null;
  }
  Object.assign(api,{choices,use,has,available,opened,visited,surface,exterior,leap,
   preview(id){if(api.toggle(id)){visited.add('preview');return true}return false},
   won:()=>!visited.has('preview')&&!!d.design.goal&&has(d.design.goal.control)&&g.finds[d.design.goal.control].requires.every(has)});
 }
 const barred=(s,p)=>values(g.finds).some(f=>f.kind==='secret_walls'&&f.owner===s.id&&
  ((!opened.has(f.id)&&Math.abs(p[0]-f.p[0])<.79)||Math.abs(p[0]-f.p[0]-.75)<.24)&&p[1]<=f.p[1]+.20);
 return {exterior,surface,step,gateOut,barred,attach,reset(){opened.clear();visited.clear()}};
}
return {shape,bridge,gate,build,sample,runtime,evaluate,closest,lane};
}
if(typeof module!=='undefined'&&module.exports)module.exports=makeLandscape;
