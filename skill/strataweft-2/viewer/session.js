const Session=(()=>{
'use strict';
const {active,range}=Motion;
function validate(w){
 const assert=(ok,why)=>{if(!ok)throw Error(why)};
 assert(w?.schema==='strataweft.world/2','Откройте *.world.json версии 2. Для мира 1.7 используйте strataweft-3d-1.7.html. / Unsupported format.');
 assert(w.phases?.length&&w.phases.length===w.snapshots?.length&&w.lock?.library&&w.cultures?.length,'Не хватает фаз или версий');
 const point=(p,n=3)=>Array.isArray(p)&&p.length===n&&p.every(x=>Number.isFinite(x)&&Math.abs(x)<1e6);
 const pt=p=>point(p),valid=x=>Number.isFinite(x)&&x>0;
 const has=(obj,key)=>!!obj&&typeof key==='string'&&Object.hasOwn(obj,key);
 assert(typeof w.title==='string'&&Array.isArray(w.walks)&&Array.isArray(w.cultures)&&Array.isArray(w.phases)&&
        Array.isArray(w.snapshots)&&w.unit==='H'&&w.layout&&Object.keys(w.layout).length,'Неполный мир / Incomplete world');
 for(const [id,v] of Object.entries(w.layout)){
   assert(id===v.id&&pt(v.center)&&point(v.bounds,4)&&v.bounds[0]<v.bounds[2]&&v.bounds[1]<v.bounds[3],'Участок · '+id);
 }
 for(const [i,s] of w.snapshots.entries()){
   assert(s?.phase?.id&&s.phase.id===w.phases[i]?.id&&s.entities?.world&&s.actions&&s.nodes&&s.samples&&s.player&&
     ['terrain','parts','accounts','sites','links','edges','issues','decisions','views'].every(k=>Array.isArray(s[k])),
     'Неполный срез / Incomplete phase '+(i+1));
   const known=key=>has(s.entities,key),node=key=>has(s.nodes,key);
   for(const [id,e] of Object.entries(s.entities)){
     assert(e.id===id&&pt(e.at)&&typeof e.name==='string'&&Array.isArray(e.children)&&e.children.every(n=>known(n)&&s.entities[n]?.parent===id)
        &&(!e.action||has(s.actions,e.action))&&(!e.variant||has(s.samples,e.variant)),'Связь · '+id);
     let q=e,depth=0;
     while(q.parent){assert(++depth<64&&known(q.parent),'Цикл владения · '+id);q=s.entities[q.parent]}
     assert(q.id==='world'&&(!e.parent||s.entities[e.parent].children.includes(id)),'Нет владельца · '+id);
   }
   for(const z of s.sites)assert(has(w.layout,z.id)&&pt(z.entry)&&known(z.owner),'Участок · '+z.id);
   for(const v of s.views)assert(known(v.owner)&&pt(v.at)&&valid(v.span)&&[v.yaw,v.pitch].every(Number.isFinite),'Ракурс');
   for(const t of s.terrain)assert(known(t.owner)&&point(t.p,2)&&Number.isFinite(t.base)&&Number.isInteger(t.cols)&&t.cols>0&&
     Number.isInteger(t.rows)&&t.rows>0&&valid(t.step)&&t.cut&&Array.isArray(t.heights)&&t.heights.length===(1+t.cols)*(1+t.rows)&&
     t.heights.every(Number.isFinite),'Рельеф / Invalid terrain');
   const permits=new Set([...Object.keys(s.actions),...s.links.map(l=>l.gate)]);
   for(const l of s.links)assert(known(l.owner)&&Array.isArray(l.path)&&l.path.length>1&&l.path.every(pt)&&valid(l.width),'Переход · '+l.id);
   for(const p of s.parts){
     const run=p.type==='run';
     assert(known(p.owner)&&pt(p.p)&&(run?pt(p.end)&&Motion.xy(p.p,p.end)>0&&valid(p.w)&&valid(p.d):pt(p.size)&&p.size.every(x=>x>=0))
       &&(!p.show||permits.has(p.show))&&(!p.hide||permits.has(p.hide))&&(p.angle===undefined||Number.isFinite(p.angle)),'Часть · '+p.owner);
     if(p.physics){
       assert(['barrier','water','solid','floor'].includes(p.physics),'Физика / Unknown contact · '+p.physics);
       const a=run?[Math.abs(p.p[0]-p.end[0])+p.w,Math.abs(p.p[1]-p.end[1])+p.w]:p.size;
       assert((4+a[0])*(4+a[1])<4e6&&Math.max(a[0],a[1])<20000,'Слишком большой объём / Invalid body extent');
     }
     if(p.n!==undefined)assert(Number.isInteger(p.n)&&p.n>1&&p.n<=128,'Число граней');
   }
   for(const [key,n] of Object.entries(s.nodes))assert(n.id===key&&known(n.owner)&&pt(n.at),'Точка пути · '+key);
   for(const e of s.edges)assert(node(e.a)&&node(e.b)&&known(e.owner)&&e.via?.every(pt)&&(!e.needs||e.needs.every(r=>permits.has(r))),'Путь · '+e.id);
   for(const [id,a] of Object.entries(s.actions))assert(a.id===id&&pt(a.at)&&node(a.node)&&known(a.owner)&&valid(a.range)&&
     a.requires?.every(k=>has(s.actions,k)),'Точка · '+id);
 }
 const last=w.snapshots.at(-1);assert(pt(last.nodes[last.start]?.at),'Нет точки входа');
 if(w.mission)assert(has(last.actions,w.mission.goal),'Неизвестная цель');
 for(const walk of w.walks)assert(walk.trace?.length&&walk.trace.every(a=>pt(a.at)&&(!a.action||has(last.actions,a.action)))
   &&(walk.closed===null||last.links.some(l=>l.id===walk.closed))&&valid(walk.length),'Повтор · '+walk.name);
 return w;
}
function difference(left,right){
 const plus=new Map(),minus=new Map(),result={added:[],removed:[],changed:[],kept:[],plus,minus};
 const group=s=>{
   const d=new Map();for(const p of [...s.parts,...s.terrain]){
     if(!d.has(p.owner))d.set(p.owner,[]);d.get(p.owner).push(p);
   }return d;
 };
 const a=group(left),b=group(right);
 const signature=(v,group)=>JSON.stringify([v.name,v.why,v.at,v.properties,v.parent,v.origin,v.creator,v.users,v.availableFrom,v.condition,v.variant,v.children,group.get(v.id)]);
 for(const e of Object.values(right.entities)){
   const old=left.entities[e.id];
   if(!old){plus.set(e.id,0x36cdbd);result.added.push(e)}
   else if(signature(old,a)!==signature(e,b)){plus.set(e.id,0xe4a436);minus.set(e.id,0xe4a436);result.changed.push(e)}
   else result.kept.push(e);
 }
 for(const e of Object.values(left.entities))if(!right.entities[e.id]){minus.set(e.id,0xf06f50);result.removed.push(e)}
 return result;
}
function bounds(w){
 const all=Object.values(w.layout);
 const x=Math.min(...all.map(a=>a.bounds[0])),X=Math.max(...all.map(a=>a.bounds[2]));
 const y=Math.min(...all.map(a=>a.bounds[1])),Y=Math.max(...all.map(a=>a.bounds[3]));
 const z=all.map(a=>a.center[2]);
 return {target:[(x+X)/2,(y+Y)/2-2.7,(Math.min(...z)+Math.max(...z))/2],width:X-x,depth:Y-y};
}
function camera(view,mode='orbit'){
 let {target,yaw,pitch,span}=view;
 const d=Math.max(110,span*1.5);
 const p=mode==='orbit'?[target[0]-Math.sin(yaw)*Math.cos(pitch)*d,target[1]+Math.cos(yaw)*Math.cos(pitch)*d,target[2]-Math.sin(pitch)*d]:target;
 return {p,mode,yaw,pitch,span};
}
const delta=(p,q)=>p.map((x,i)=>q[i]-x);
function follow(path){
 const frames=[],log=[];let duration=0;
 for(const a of path){
   const last=frames.at(-1);
   if(last)duration+=range(a.at,last.at)/6.7;
   if(a.action)log.push({t:duration,id:a.action});
   frames.push({at:a.at,t:duration,action:a.action});if(a.action)duration+=1;
 }
 function to(t){
   const i=Math.max(0,frames.findLastIndex(a=>a.t<=t)),a=frames[i],b=frames[i+1]||a;
   const v=delta(a.at,b.at),f=b===a||a.action?0:(t-a.t)/(b.t-a.t||1);
   return {pos:a.at.map((x,i)=>x+v[i]*f),action:a.action,flags:log.filter(a=>a.t<=t).map(x=>x.id)};
 }
 return {duration,to};
}
return {validate,difference,bounds,camera,follow};
})();
