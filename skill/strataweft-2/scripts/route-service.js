'use strict';
// Bring a completed local circuit to the actual crossing control. Both
// landings already exist. This adds a possible exit, never an invented key,
// a teleport or permission to traverse the crossing from the other side.
const {move,vec,round,clone}=require('./core'),{xy,lerp}=require('./space');
const {arc,road,box}=require('./route-space'),{permission}=require('./route-planner');
const M=require('./route-motion'),S=require('./route-search');
function connection(s,sc,g){
 if(!permission(s,'actions')||!permission(s,'links')||g.site!==s.player.start)return null;
 const l=sc.links.find(l=>l.tier==='lower'&&!l.via&&[l.a,l.b].includes(g.site));
 if(!l)return null;
 const end=l.id+(l.a===g.site?'.a':'.b');
 if(!sc.nodes[end]||!sc.edges.some(e=>e.a===g.site+'.square'&&e.b===end&&!e.show&&!e.hide&&!e.needs?.length))return null;
 return {l,end,q:sc.nodes[end].at};
}
function candidates(g,q){
 const output=[];
 const starts=['a','c','b','d'].sort((a,b)=>xy(g.nodes[a],q)-xy(g.nodes[b],q));
 for(const from of starts){
   const p=g.nodes[from],sign=Math.sign(q[0]-p[0]),dx=Math.abs(q[0]-p[0]);
   if(dx<7||p[1]-q[1]<10)continue;
   // The inner bend follows the last terrace. Land the last few metres
   // along the side of the switch, clear of the public approach.
   for(const shift of [0,2.4,-2.4,5,-5]){
     const knee=[p[0]+sign*(dx*.65+shift),p[1]-(p[1]-q[1])*.36,p[2]+.84];
     const corner=[q[0]-sign*(2.8+shift*.36),q[1]+7,q[2]+1.65];
     const edge=[q[0]-sign*.4,q[1]+2.05,q[2]+.02];
     const points=[p,knee,corner,edge,q].map(vec);
     if(points.slice(1).some((v,i)=>Math.abs(v[2]-points[i][2])>xy(v,points[i])*.48))continue;
     output.push({from,points});
   }
 }
 return output;
}
function build(s,g,c,d){
 const {l,end,q}=c,{points,from}=d;
 const label=s.language==='ru'?'Служебный спуск к настилу':'Service ramp to the landing';
 const owner='route:'+g.site+':landing',exit='landing',width=1.65;
 g.elements[owner]={id:owner,slot:'landing',name:label,site:g.site,
   scope:'district',origin:l.from,why:{ru:l.reason,en:l.reason},connects:[l.owner]};
 g.nodes[exit]=vec(q);g.labels[exit]=label;
 road(g,owner,points,width,'timber',{},[1.43,.75,.73,.73,.71]);
 const a=points[0],b=points[1],angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
 const lock=lerp(a,b,.42);
 box(g,owner,move(lock,0,0,-.21),[.29,width+.36,2.18],'iron',{angle,hide:g.visit,physics:'barrier'});
 g.marks.push({at:lock,owner,kind:'gate',node:from,when:g.visit,label});
 for(const [i,p] of points.slice(1,-1).entries()){
   box(g,owner,move(p,0,0,-6.25),[.54,.59,5.99],'stone');
   if(i===2)continue;
   for(const side of [-1,1]){
     const v=move(p,-Math.sin(angle)*side*.98,Math.cos(angle)*side*.98,-.57);
     box(g,owner,v,[.19,.21,1.51],'wood');
     box(g,owner,move(v,0,0,1.51),[.23,.24,.18],'light');
   }
 }
 const e=arc(g,from,exit,{id:'service-exit',owner,need:[...g.finish.need],via:points.slice(1,-1),reverse:true});
 g.connection={node:end,local:exit,edge:e.id,from,link:l.id,length:round(e.length),label};
 return e;
}
function join(s,sc,g,verify){
 const c=connection(s,sc,g);
 if(!c)return g;
 let attempts=0;
 for(const proposal of candidates(g,c.q)){
   const q=clone(g),e=build(s,q,c,proposal);attempts++;
   const f=M.field(sc,q);
   const open=S.initial(q,{flags:[...q.initial,...e.need],start:e.from});
   if(!M.transfer(f,q,e,open,S.advance(q,open,e),{quick:true}).ok)continue;
   const sealed=S.initial(q,{start:e.from});
   if(M.transfer(f,q,e,sealed,sealed,{quick:true}).ok)continue;
   const report=verify(sc,q);
   if(report.status!=='pass'||report.unused.includes(e.id)||report.contrast.status!=='distinct')continue;
   // The closed gate never interrupts a pre-existing street or interior.
   if(sc.edges.some(leg=>{
     const a=sc.nodes[leg.a].at,b=sc.nodes[leg.b].at;
     const vertices=[a,...leg.via,b];
     if(!vertices.some(p=>xy(p,c.q)<14))return false;
     const flags=new Set([...leg.needs||[],...leg.show?[leg.show]:[]]);
     const state={flags,time:0};
     const edge={kind:'walk',from:leg.a,to:leg.b,via:leg.via};
     const spine={player:q.player,nodes:{[leg.a]:a,[leg.b]:b}};
     return !M.transfer(f,spine,edge,state,state,{quick:true}).ok&&
       M.transfer(M.field(sc,g),spine,edge,state,state,{quick:true}).ok;
   }))continue;
   q.connection.attempts=attempts;q.audit=report;
   return q;
 }
 g.attempts.push({repair:'keep-square',why:'no-safe-landing',attempts});
 return g;
}
module.exports={join};
