/* Motion and inspection share one metric model. Each guided move is an
 * executable command with a swept volume, not an animation of a graph edge. */
const RouteMotion=((M,S)=>{
'use strict';
const {Field,Walker,xy,range,H,R,SPEED,DASH,JUMP,GRAVITY}=M;
const round=n=>Math.round(n*10000)/10000;
const mix=(p,q,k)=>p.map((v,i)=>v+(q[i]-v)*k);
const plus=(p,v)=>p.map((x,i)=>x+v[i]);
function space(base,g){
 const included=base.projected?.includes(g.id);
 return {nodes:base.nodes,actions:base.actions,terrain:included?base.terrain:base.terrain.concat(g.terrain||[]),
    parts:included?base.parts:base.parts.concat(g.parts||[])};
}
function field(base,g,flags=new Set()){return new Field(space(base,g),flags)}
function line(f,p,q,owner){
 const n=Math.ceil(range(p,q)/.08);
 for(let i=1;i<n;i++){
   const a=mix(p,q,i/n),hit=f.collision(...a,.02,.01,false);
   if(hit&&hit!==owner)return hit;
 }
 return null;
}
function hearing(f,p,q){
 const dist=range(p,q);
 // Structural distance and absorption for a cue, not an acoustic renderer.
 return Math.max(0,round(1-dist/26-(line(f,p,q) ? .42 : 0)));
}
function kit(player,flags){
 return {jumps:flags.has('skill.jump2')?(flags.has('skill.jump3')?3:2):1,
   dashes:flags.has('skill.dash')?(flags.has('skill.dash2')?2:1):0};
}
function jumpPlan(skill){
 const sequence=[['jump',0]];
 if(['jump2','jump3','chain','doubleChain'].includes(skill))sequence.push(['jump',.44]);
 if(['jump3','doubleChain'].includes(skill))sequence.push(['jump',.88]);
 if(['dash','dash2','chain','doubleChain'].includes(skill))sequence.push(['dash',.21]);
 if(['dash2','doubleChain'].includes(skill))sequence.push(['dash',.48]);
 return sequence.sort((a,b)=>a[1]-b[1]);
}
function reach(sequence,drop=0){
 let z=0,last=0,v=0,drift=0;
 for(const [cmd,time] of sequence){
   if(cmd==='dash'){drift+=DASH;continue}
   const t=time-last;z+=v*t-GRAVITY*t*t/2;v=JUMP;last=time;
 }
 return round((last+(v+Math.sqrt(Math.max(0,v*v+2*GRAVITY*(z+drop))))/GRAVITY)*SPEED+drift);
}
// Check actual support and headroom around a landing. A label or a nominal
// pad width cannot guarantee a safe exit when a roof or post intrudes.
function clearance(f,p,cap=.92,height=H){
 for(let i=1;i<=Math.ceil(cap/.08);i++){
   const r=Math.min(i*.08,cap);
   for(let k=0;k<12;k++){
     const x=p[0]+r*Math.cos(k*Math.PI/6),y=p[1]+r*Math.sin(k*Math.PI/6);
     const h=f.floor(x,y,p[2]+.12).z;
     if(Math.abs(h-p[2])>.13||f.collision(x,y,h,height,.02))return round((i-1)*.08);
   }
 }
 return cap;
}
function jump(f,a,b,player,sequence,tune={},sample=()=>{}){
 const {hz=60,early=0,side=0,heading=0,back=0}=tune;
 const d=xy(a,b),u=(b[0]-a[0])/d,v=(b[1]-a[1])/d,dt=1/hz;
 const launch=f.settle([a[0]-u*back-v*side,a[1]-v*back+u*side,a[2]]);
 if(!launch)return {ok:false,reason:f.last||'launch'};
 const w=new Walker(f,launch,player);let j=0;
 const dx=u*Math.cos(heading)-v*Math.sin(heading),dy=v*Math.cos(heading)+u*Math.sin(heading);
 let elapsed=0;
 for(;elapsed<5;elapsed+=dt){
   while(j<sequence.length&&elapsed+1e-7>=sequence[j][1]+(sequence[j][1]?early:0)){
     const [cmd]=sequence[j++];
     if(!(cmd==='jump'?w.jump():w.dash(dx,dy)))return {ok:false,reason:cmd};
   }
   w.tick(dt,dx,dy);sample(w.p);
   if(w.falls)return {ok:false,reason:'fall'};
   if(!w.flying){
     const slip=xy(w.p,b),landing=f.floor(...[w.p[0],w.p[1],w.p[2]+.013]);
     const headingError=(w.p[0]-b[0])*u+(w.p[1]-b[1])*v;
     const margin=round(Math.min(clearance(f,w.p),1.14-slip,1.01-Math.abs(headingError))-R);
     const ok=j===sequence.length&&margin>=.20&&Math.abs(landing.z-b[2])<.16;
     return {ok,reason:ok?null:'landing',margin,pos:w.p.map(round),duration:elapsed+dt};
   }
 }
 return {ok:false,reason:'airborne'};
}
const variations=[30,60,120].flatMap(hz=>[-1,1].flatMap(dir=>[-1,1].map(s=>({
 hz,early:dir*.055,side:s*.14,heading:s*.017,back:dir*.12
}))));
// A calling station and an automatic shuttle both have two dwell intervals
// and two motion intervals. Phase 0 is the beginning of boarding here.
function boarding(car,phase=0,noWait=false){
 if(!car||!(car.seconds>0&&car.wait>=.8&&car.width>0)||
     Math.abs(car.period-2*(car.seconds+car.wait))>.002)return null;
 const v=((phase%car.period)+car.period)%car.period,gate=car.wait-.35;
 const missed=v>gate;
 if(missed&&noWait)return null;
 const wait=missed?car.period-v+car.wait:car.wait-v;
 return {phase:round(v),missed,wait:round(wait),window:round(gate),period:car.period,
   travel:car.seconds,width:car.width};
}
function rideTrack(a,b,via=[]){
 if(via.length||Math.abs(a[2]-b[2])<.08)return [a,...via,b];
 const peak=Math.max(a[2],b[2]);
 return [a,...(a[2]<b[2]?[[a[0],a[1],peak]]:[[b[0],b[1],peak]]),b];
}
function interpolate(points,fraction){
 const ds=points.slice(1).map((p,i)=>range(points[i],p));
 let rest=ds.reduce((a,b)=>a+b,0)*Math.min(1,Math.max(0,fraction));
 for(let i=0;i<ds.length;i++){
   if(ds[i]&&rest<=ds[i])return mix(points[i],points[i+1],rest/ds[i]);
   rest-=ds[i];
 }
 return points.at(-1);
}
function position(track,car,seconds){
 const phase=(seconds%car.period+car.period)%car.period;
 const half=car.wait+car.seconds;
 const t=phase<=half?(phase-car.wait)/car.seconds:(car.period-phase)/car.seconds;
 return interpolate(track,t);
}
function transfer(f,g,e,before,after,tune={}){
 const from=g.nodes[e.from],to=g.nodes[e.to],kind=e.kind;
 if(!from||!to)return {ok:false,reason:'missing endpoint'};
 const profile=kit(g.player,before.flags);
 f.flags=before.flags;
 let p=from,trace=[p.map(round)],length=0,elapsed=0,margin=Infinity,air=0;
 const escort=(e.escort||g.escort)&&before.flags.has(e.escort||g.escort);
 const cargo=(e.cargo||g.cargo)&&before.flags.has(e.cargo||g.cargo);
 let platform;
 const width=escort?.38:cargo?.36:R,height=escort?1.32:cargo?1.44:H;
 const record=(pos,force=false)=>{
   length+=range(p,pos);p=pos;
   if(!tune.quick&&(force||range(trace.at(-1),pos)>.23))trace.push(pos.map(round));
 };
 const fail=reason=>({ok:false,reason:reason||f.last||'blocked',at:p,trace});
 const start=f.settle(from);
 if(!start)return fail('start:'+f.last);
 if((cargo||escort)&&!['walk','ride','use','rest','gate','transfer'].includes(kind))return fail(cargo?'cargo':'companion');
 const clear=(a,h=height,r=width,water=true)=>f.collision(a[0],a[1],a[2],h,r,water);
 let failReason;
 function sweep(dest,h=height,r=width,water=true){
   const source=p,n=Math.max(1,Math.ceil(range(source,dest)/.05));
   for(let i=1;i<=n;i++){
     const q=mix(source,dest,i/n);
     failReason=clear(q,h,r,water);
     if(failReason)return false;
     record(q);
   }
   return true;
 }
 function walk(t,h=height,r=width){
   const d=xy(p,t),dx=d?(t[0]-p[0])/d:0,dy=d?(t[1]-p[1])/d:0;
   const result=f.walk(p,t[0]-p[0],t[1]-p[1],false,(q,support)=>{
     if((r>R||h>H)&&!failReason)failReason=clear(q,h,r);
     if(!failReason&&(cargo||escort))for(const sign of [-1,1]){
       const x=q[0]-dy*r*.85*sign,y=q[1]+dx*r*.85*sign;
       const level=f.floor(x,y,q[2]+.196).z;
       if(Math.abs(level-q[2])>.23)failReason=escort?'companion footing':'load footing';
     }
     if(e.contact===support)contact=true;
     record(q);
   });
   return !failReason&&xy(result,t)<.012&&Math.abs(result[2]-t[2])<.204;
 }
 let contact=false;
 if(kind==='use'||kind==='rest'){
   if(e.action&&!f.can(e.action,start))return fail('use:'+e.action);
   if(e.handle&&(range(plus(p,[0,0,.67]),e.handle)>(e.range||1.55)||line(f,plus(p,[0,0,.67]),e.handle,e.owner)))return fail('control');
   if(e.aim&&line(f,plus(p,[0,0,.74]),e.aim,e.owner))return fail('aim');
   if(e.listener&&hearing(f,plus(p,[0,0,.74]),e.listener)<.2)return fail('audibility');
   elapsed=kind==='rest'&&e.ticks&&before.time>0?Math.min(before.time,e.seconds??e.ticks):e.seconds??.45;
 }else if(kind==='transfer'){
   if(!e.destination||!g.nodes[e.destination]||e.destination!==e.to)return fail('destination');
   f.flags=after.flags;
   if(!f.settle(to))return fail('arrival');
   record(to,true);elapsed=.4;
 }else if(kind==='jump'){
   const result=jump(f,from,to,profile,e.sequence,tune,record);
   if(!result.ok)return fail(result.reason);
   margin=result.margin;elapsed=result.duration;
   if(!walk(to))return fail('landing room');
 }else if(kind==='drop'||kind==='grapple'){
   const h=from[2]-to[2],d=xy(from,to);
   if(h<=0||h>9.25||h>3.6&&!e.cushion&&kind!=='grapple')return fail('impact');
   const ledge=e.via?.[0]||from;
   if(!walk(ledge))return fail('lip');
   const t=Math.sqrt(2*h/GRAVITY),run=xy(ledge,to);
   if(run>t*SPEED+.25&&kind!=='grapple')return fail('drift');
   const start=p;
   const grab=.48+(tune.early||0);
   if(kind==='grapple'&&(!e.hook||grab<.24||grab>.72||!before.flags.has('skill.grapple')))return fail('hook');
   for(let i=1;i<=48;i++){
     const k=i/48,q=mix(start,to,k);q[2]=start[2]-h*k*k;
     if(kind==='grapple'&&k>=grab&&k-1/48<grab&&range(q,e.hook)>3.8)return fail('reach');
     if(!sweep(q))return fail(failReason);
   }
   elapsed=t+d/SPEED; margin=round(t*SPEED-run);
 }else if(kind==='slide'){
   const total=xy(from,to),steer=Math.abs(e.steer||0);
   if(steer>total*.63||to[2]>=from[2]||Math.abs(tune.early||0)>.25)return fail('turn');
   for(const q of [...e.via,to])if(!walk(q))return fail('slope');
   elapsed=length/5.2;
 }else if(kind==='ride'){
   const car=e.car;
   platform=boarding(car,tune.phase??0,tune.noWait);
   if(!platform||car.width<width*2+.55)return fail('carrier');
   const track=rideTrack(from,to,e.via);
   const cycles=Math.ceil(car.period*30);
   // Sweep the entire return as well as the selected displacement. The
   // traveller, cargo and guide stay inside the footprint while it is moving.
   for(let i=0;i<=cycles;i++){
     const point=position(track,car,i*car.period/cycles);
     const obstruction=clear(point,height,width+.06);
     if(obstruction)return fail('carrier:'+obstruction);
   }
   for(const q of track.slice(1))if(!sweep(q))return fail(failReason);
   elapsed=platform.wait+car.seconds;
   margin=round(car.width/2-width);
 }else if(kind==='climb'||kind==='swim'||kind==='fly'||kind==='hover'){
   const submerged=kind==='swim', speed=({ride:2,climb:1.7,swim:2.1,fly:3.8,hover:3.3})[kind];
   const skill=({swim:'swim',fly:'flight',hover:'hover'})[kind];
   if(skill&&!before.flags.has('skill.'+skill))return fail('skill.'+skill);
   if(kind==='climb'&&(!e.rail||Math.abs(to[2]-from[2])>e.rail+.04))return fail('rail');
   if(kind==='hover'&&to[2]>from[2]+.2)return fail('hover height');
   if(submerged&&!e.volume)return fail('no water');
   const a=mix(from,to,.5);
   const midA=mix(from,to,Math.min(.49,1.25/Math.max(xy(from,to),.05))),midB=mix(to,from,Math.min(.49,1.25/Math.max(xy(from,to),.05)));
   midA[2]=from[2];midB[2]=to[2];
   let sweepPoints=e.via;
   if(!sweepPoints.length&&Math.abs(from[2]-to[2])>.09){
     const top=Math.max(from[2],to[2])+.04;
     sweepPoints=[midA,[a[0],a[1],top],midB];
   }else if(submerged)sweepPoints=[midA,...e.via,midB];
   for(const q of [...sweepPoints,to]){
     if(submerged&&q!==to&&!q.every((v,i)=>v>=e.volume[0][i]&&v<=e.volume[1][i]))return fail('dry gap');
     if(!sweep(q,height,width,!submerged))return fail(failReason);
   }
   elapsed=length/speed;
   if(submerged){
     air=round(e.air-elapsed*2*(tune.effort||1));
     if(!Number.isFinite(air)||air<1)return fail('air');
   }
   if(kind==='hover'&&(elapsed>2.4||sweepPoints.some(p=>p[2]>from[2]+.32)))return fail('hover duration');
   if(kind==='hover')margin=round(2.4-elapsed);
   if(kind==='climb')margin=round(e.rail-Math.abs(to[2]-from[2]));
 }else if(kind==='shrink'){
   if(!before.flags.has('skill.shrink'))return fail('size');
   for(const q of [...e.via,to]){
     const a=p,n=Math.ceil(range(p,q)/.06);
     for(let i=1;i<=n;i++){
       const x=mix(a,q,i/n),floor=f.floor(x[0],x[1],x[2]+.13);
       if(Math.abs(floor.z-x[2])>.14||!sweep(x,.42,.12))return fail(failReason||'small footing');
     }
   }
 }else{
   for(const q of [...e.via,to])if(!walk(q))return fail(failReason);
 }
 if(e.contact&&!contact)return fail('missed support');
 if(e.exposure&&length>e.exposure&&!before.flags.has(e.protectedBy))return fail('exposure');
 f.flags=after.flags;
 if(!f.settle(to))return fail('end:'+f.last);
 if(!elapsed)elapsed=length/(SPEED*(cargo?.7:escort?.78:1));
 if(e.within){
   const reserve=before.time-elapsed-(tune.delay||0);
   if(reserve<.28)return fail('time');
   margin=Math.min(margin,round(reserve));
 }
 if(!tune.quick)record(to,true);
 return {ok:true,length:round(length),seconds:round(elapsed),trace,
   ...(platform?{platform}:{}),...(escort||cargo?{envelope:{height,width:round(width*2),companion:!!escort,cargo:!!cargo}}:{}),
   ...(air?{air}:{}),...(Number.isFinite(margin)?{margin,unit:e.within||kind==='hover'?'s':'H'}:{})};
}
// Remember the precise flag dependencies observed by a sweep. The editor
// can switch an unrelated remote lever without having to resweep every
// street. Both the build and an interactive counterfactual use this guard.
function sweeper(f,g){
 const memo=new Map();
 return function measure(e,st,next){
   const variants=memo.get(e.id)||[];
   const timed=e.within||e.kind==='rest'&&e.ticks;
   for(const old of variants)if((!timed||st.time===old.time)&&
     old.read.every(([after,key,v])=>(after?next:st).flags.has(key)===v))return {test:old.test,fresh:false};
   const watched=new Map();
   const watch=(state,after)=>({...state,flags:{has(key){
     const v=state.flags.has(key);watched.set(after+':'+key,[after,key,v]);return v;
   }}});
   const test=transfer(f,g,e,watch(st,false),watch(next,true),{quick:true});
   variants.push({test,read:[...watched.values()],time:st.time});
   memo.set(e.id,variants);
   return {test,fresh:true};
 };
}
function calibrate(f,g,e,st,next){
 let checks=0,minimum=Infinity;
 const trials=e.kind==='ride'?[0,.55,e.car.wait-.32,e.car.wait+.04,e.car.period*.5,e.car.period-.05].map(phase=>({phase})):
    e.kind==='swim'?[{effort:1},{effort:1.1}]:e.within?[{delay:0},{delay:.20}]:variations;
 for(const t of trials){
   const m=transfer(f,g,e,st,next,{...t,quick:true});checks++;
   if(!m.ok)return {ok:false,checks,t,reason:m.reason};
   if(m.margin!=null||m.air!=null)minimum=Math.min(minimum,m.margin??m.air);
 }
 return {ok:true,checks,margin:Number.isFinite(minimum)?round(minimum):null};
}
function solveVisit(base,e,st,opt={},assembled){
 const sector=base.exploration?.districts.find(s=>s.site===e.district&&s.nodes);
 if(!sector)return {ok:false,reason:'missing district'};
 // Enter the local graph in the *whole* scene. A regional shutter can
 // intersect a local landing. Start with the actual regional switch state.
 const f=assembled||field(base,base.exploration.main);
 const options={start:'street',finish:{...sector.finish,node:e.arrival||'street'},first:true,
   flags:[...st.flags].filter(k=>!sector.temporary.includes(k)),without:opt.without};
 // Cache only a candidate command sequence within this search. The
 // regional switches are tested afresh by replay. If they invalidate the
 // candidate the physical search below can still find an alternative.
 const key=JSON.stringify([sector.id,options.finish.node,options.flags
   .filter(k=>k.startsWith('skill.')||k.startsWith(sector.prefix)).sort(),[...opt.without||[]].sort()]);
 let steps=opt.visitPaths?.get(key);
 if(!steps){
   const {path,status}=S.run(sector,options);
   steps={path,status};
   if(status==='pass')opt.visitPaths?.set(key,steps);
 }
 if(steps.status!=='pass'||!steps.path)return {ok:false,reason:steps.status};
 const replayLocal=()=>S.play(sector,steps.path,options,(edge,b,a)=>transfer(f,sector,edge,b,a));
 let record=replayLocal();
 if(!record.ok){
   steps=S.run(sector,{...options,pass:(edge,b,a)=>transfer(f,sector,edge,b,a,{quick:true}).ok});
   if(steps.status!=='pass'||!steps.path)return {ok:false,reason:record.reason||steps.status};
   record=replayLocal();
 }
 const local={prefix:sector.prefix,flags:[...record.state.flags].filter(k=>k.startsWith(sector.prefix)&&!sector.temporary.includes(k))};
 return {ok:record.ok&&record.finished,reason:record.reason,steps:steps.path,frames:record.frames,
   local,trace:record.frames.flatMap(r=>r.action.trace||[]),length:record.distance,seconds:record.frames.reduce((n,r)=>n+r.action.seconds,0)};
}
function replay(base,g,path,opt={}){
 const f=field(base,g);
 return S.play(g,path,opt,(e,st,next)=>e.kind==='visit'?solveVisit(base,e,st,opt,f):transfer(f,g,e,st,next));
}
return {mix,plus,field,space,line,hearing,kit,jumpPlan,reach,jump,clearance,boarding,position,interpolate,rideTrack,transfer,sweeper,calibrate,replay,solveVisit,variations};
})(typeof module!=='undefined'?require('./motion'):Motion,typeof module!=='undefined'?require('./route-search'):RouteSearch);
if(typeof module!=='undefined')module.exports=RouteMotion;
