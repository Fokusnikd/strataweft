'use strict';
const {move,round,vec,sample,check}=require('./core');
const {graph,arc,box,road}=require('./route-space');
const {permission}=require('./route-planner');
const {lerp,xy}=require('./space');
const {trial,physical}=require('./route-check');
const M=require('./route-motion'),S=require('./route-search');
function addCrossing(g,sc,link,action,name,style){
 const edge=g.edges.find(e=>e.link===link.id);
 if(!edge)return;
 const lock=action.set[0],owner=link.owner;
 const q=[g.nodes[edge.from],...edge.via,g.nodes[edge.to]];
 const i=Math.max(0,Math.min(q.length-2,Math.floor((q.length-1)*.36)));
 const a=q[i],b=q[i+1],t=lerp(a,b,.46);
 const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
 for(const row of g.edges.filter(e=>e.link===link.id))row.need=[...new Set([...row.need||[],lock])];
 const length=link.width+.73;
 box(g,owner,move(t,0,0,-.27),[.35,length,2.78],style,{hide:lock,physics:'barrier',angle});
 for(const sign of [-1,1]){
   const p=move(t,-Math.sin(angle)*length*.5*sign,Math.cos(angle)*length*.5*sign,-.27);
   box(g,owner,p,[.44,.45,3.1],'stone',{angle});
   box(g,owner,move(p,0,0,3.1),[.68,.68,.29],'brass',{angle});
 }
 box(g,owner,move(t,0,0,2.57),[.49,length+.73,.44],'stone',{angle});
 g.marks.push({at:t,node:edge.from,kind:'gate',when:lock,owner,label:name,link:link.id});
}
// Keep both ends of a crossing distinct in the destination list. A room
// belongs to its own site even if several sites use the same room type.
function destinations(sc,g,tr){
 const sides=new Map();
 for(const link of sc.links)for(const key of ['a','b'])sides.set(link.id+'.'+key,link[key]);
 for(const n of Object.values(sc.nodes)){
   if(g.labels[n.id])continue;
   const o=sc.entities[n.owner],site=sides.get(n.id)||o?.site;
   const parent=g.labels[site+'.square'];
   let name=o?.name;
   if(n.role==='stop'&&site&&n.id.startsWith(site+'.')){
     const part=n.id.slice(site.length+1).split('.')[0];
     name=({low:tr('Нижняя площадка','Lower stop'),high:tr('Верхняя площадка','Upper stop'),
       base:tr('Основание','Base'),terrace:tr('Терраса','Terrace')})[part]||name;
   }
   if(name)g.labels[n.id]=parent&&!name.includes(parent)?name+' · '+parent:name;
 }
}
function region(s,sc,sections,progression,options={}){
 const tr=(ru,en)=>s.language==='ru'?ru:en;
 const automatic=permission(s,'actions'),procedural=permission(s,'links');
 const g=graph('$world',sc.start,s.player,progression.initial.map(k=>'skill.'+k));
 g.name=s.title;g.initial.push(...options.initial||[]);
 const compulsory=[],destination=s.journey?.destination;
 for(const n of Object.values(sc.nodes))g.nodes[n.id]=n.at;
 for(const a of Object.values(sc.actions))g.labels[a.node]=a.name;
 for(const site of s.sites)g.labels[site.id+'.square']=site.name;
 destinations(sc,g,tr);
 // Existing authored edges form the spine. Direction, shutters, switches and
 // the on-screen volumes are read from the same scene as ordinary walking.
 for(const e of sc.edges){
   const need=[...e.needs||[],...e.show?[e.show]:[]],not=e.hide?[e.hide]:[];
   arc(g,e.a,e.b,{id:'base:'+e.id,need,not,owner:e.owner,via:e.via,reverse:!e.oneWay,
     ...(e.link?{link:e.link,contact:'link:'+e.link}:{})});
 }
 for(const a of Object.values(sc.actions)){
   const rev=a.toggle&&!a.permanent;
   arc(g,a.node,a.node,{id:'use:'+a.id,kind:'use',action:a.id,owner:a.owner,label:a.name,need:[...a.requires],
     ...(rev?{flip:[a.id]}:{set:[a.id],not:[a.id]})});
 }
 for(const [i,item] of progression.order.entries()){
   const node=item.at+'.square',skill='skill.'+item.id,owner='zone:'+item.at;
   const label=tr('Освоить ','Learn ')+options.traits[skill][s.language];
   const position=move(g.nodes[node],.48*(i%2?-1:1),.41,.62);
   arc(g,node,node,{id:'learn:'+item.id,label,owner,kind:'use',skill:item.id,
     set:[skill],not:[skill],need:item.after.map(k=>'skill.'+k),handle:position});
   box(g,owner,move(position,0,0,-.51),[.18,.18,.56],'brass',{hide:skill});
   box(g,owner,position,[.33,.23,.21],'light',{hide:skill});
   g.marks.push({node,at:position,owner,kind:'ability',when:skill,label,edge:'learn:'+item.id});
 }
 // A local circuit must begin and end on the same actual public landing.
 // Only its completion token can affect the wider mission. Reversible local
 // switches do not multiply independent states in other districts.
 for(const room of sections.filter(r=>r.nodes)){
   const id=room.site+'.square',award='@visit/'+room.site;
   const mandatory=(room.training||[]).filter(t=>t.required).map(t=>'skill.'+t.id);
   const serves=sc.links.some(l=>l.tier==='lower'&&(l.a===room.site||l.b===room.site));
   if(mandatory.length||serves&&room.site===s.player.start&&automatic&&procedural){
     const exit=room.connection;
     arc(g,id,exit?.node||id,{id:'visit:'+room.site,kind:'visit',need:mandatory,not:[award],set:[award,room.visit],
       district:room.site,arrival:exit?.local||'street',owner:'zone:'+room.site,
       label:exit?.label||tr('Обойти участок · ','Complete circuit · ')+room.name});
     if(mandatory.length)compulsory.push(award);
   }
 }
 if(automatic&&procedural&&!options.noGates){
   for(const link of sc.links){
     if(link.via||!['lower','rim'].includes(link.tier)&&!sc.links.some(l=>l!==link&&l.tier==='lower'&&l.a===link.a&&l.b===link.b))continue;
     const high=!link.tier;
     const id='@open/'+link.id,stamp=g.edges.find(e=>e.kind==='visit'&&e.district===s.player.start);
     const useStamp=link.tier==='lower'&&stamp&&[link.a,link.b].includes(s.player.start);
     const name=high?tr('Получить знак на переправу','Obtain a crossing pass'):
       link.tier==='rim'?tr('Отпереть обход','Release the outer path'):tr('Опустить служебный настил','Lower the service span');
     const side=link.a===s.player.start||link.b!==s.player.start?'a':'b';
     const control=high?s.player.start+'.square':link.id+'.'+side;
     if(!g.nodes[control])continue;
     const owner=link.owner,handle=move(g.nodes[control],.23,-.31,.73);
     const e=arc(g,control,control,{id:'open:'+link.id,kind:'use',owner,label:name,not:[id],set:[id],handle,
       need:useStamp?[stamp.set[0]]:[],method:high?'permit':'winch'});
     box(g,owner,move(handle,0,0,-.61),[.19,.22,.63],high?'ivory':'iron');
     box(g,owner,handle,[.32,.31,.24],high?'light':'brass',{hide:id});
     g.marks.push({edge:e.id,at:handle,node:control,owner,when:id,kind:'handle',label:name});
     // Also provide a working crank from the opposite landing when the
     // player approaches from a third site.
     if(!high&&link.tier==='rim'){
       const back=link.id+'.'+(side==='a'?'b':'a');
       if(g.nodes[back])arc(g,back,back,{kind:'use',id:'back:'+link.id,owner,label:name,not:[id],set:[id],method:'winch'});
     }
     addCrossing(g,sc,link,e,name,high?'oak':'iron');
   }
 }
 const goal=s.mission?.goal;
 if(goal){
    g.finish={need:[...compulsory,goal],...(s.mission.return===false?{}:{node:g.start})};
    g.goal=goal;g.targetName=s.mission.name;
    const final=g.edges.find(e=>e.action===goal);
    if(final)final.need.push(...compulsory);
 }else{
    const last=sc.sites.filter(z=>z.id!==s.player.start).at(-1);
    g.target=last?last.id+'.square':Object.keys(g.nodes).find(k=>k!==g.start)||g.start;
    g.targetName=g.labels[g.target]||tr('Осмотр участка','Survey');
    if(g.target===g.start)g.initial.push('$visited');
    g.finish={node:g.start,need:['$visited',...compulsory]};
 }
 g.bindings=sections.filter(r=>r.nodes).map(r=>({site:r.site,node:r.site+'.square',child:'street'}));
 for(const r of sections)if(r.connection)g.bindings.push({site:r.site,node:r.connection.node,child:r.connection.local});
 const read=new Set([...g.finish.need,...progression.available.map(k=>'skill.'+k)]);
 for(const e of g.edges){
   for(const k of [...e.need||[],...e.not||[]])if(k!==e.action||!e.action)read.add(k);
 }
 for(const p of [...sc.parts,...g.parts])if(p.physics)for(const k of [p.show,p.hide])if(k)read.add(k);
 g.observed=[...read];
 return g;
}
function audit(s,sc,g,rooms,opts={}){
 const {summary:a,solution}=physical(sc,g,opts);
 if(a.status==='pass'&&a.errors.length)a.status='invalid';
 const examples=[];
 for(const t of s.mission?.trials||[]){
    const flags=[...g.initial,'close:'+t.closed];
    const {status,path,states,unsafe,failure}=S.run(g,{flags,strict:true});
    const test={status,path,states,unsafe,failure};
    const labels=test.path?.map(k=>g.edges.find(e=>e.id===k))||[];
    const controls=labels.filter(e=>e.kind==='use'||e.kind==='visit').map(e=>e.id);
    const touched=[...new Set(labels.map(e=>e.link).filter(Boolean))];
    const missing=(t.path||[t.via]).filter(id=>!touched.includes(id));
    if(touched.includes(t.closed)||test.status!=='pass'||!test.path||missing.length)a.status=test.status==='unknown'?'unknown':'blocked';
    examples.push({id:t.via,name:t.name,closed:t.closed,flags,touched,controls,missing,...test});
 }
 const common=examples.length>1?examples[0].controls.filter(k=>examples.every(t=>t.controls.includes(k))&&k!=='use:'+g.goal):[];
 const lost=common.map(control=>({control,...trial(g,{ban:new Set([control])})}));
 const shared=lost.filter(r=>r.status==='blocked').map(r=>r.control);
 if(lost.some(e=>e.status==='unknown'))a.status='unknown';
 for(const t of examples)t.distinct=t.controls.filter(k=>!common.includes(k)&&k!=='use:'+g.goal);
 let comparison=null;
 if(examples.length>1){
   const distinctWays=examples.every(t=>t.touched.some(l=>examples.filter(u=>u!==t).every(u=>!u.touched.includes(l))));
   const modes=examples.map(t=>[...new Set(t.distinct.map(k=>actionMethod(g,k)))]);
   const different=modes.some((m,i)=>m.some(k=>modes.every((n,j)=>i===j||!n.includes(k))));
   const why=!distinctWays?'same-path':!different?'same-method':'distinct';
   comparison={status:why,methods:modes,common,shared,from:g.start,to:g.goal||g.target};
 }
 const results=rooms.map(({site,nodes,exception,audit})=>({site,status:audit?.status||exception,reachable:nodes?solution.observed.includes(site+'.square'):null}));
 const order=s.exploration?.abilities||[];
 const missing=order.filter(item=>!solution.flags.includes('skill.'+item.id)).map(item=>item.id);
 if(results.some(o=>o.reachable===false)||missing.length)a.status='blocked';
 return {...a,sections:results,shared,lost,examples,missing,comparison};
}
function actionMethod(g,id){
 const e=g.edges.find(r=>r.id===id);
 return e?.method||e?.action||e?.kind;
}
module.exports={region,audit};
