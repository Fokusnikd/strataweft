'use strict';
const {check}=require('./core');
const {jumpPlan,reach}=require('./route-motion');
// Earn an actual return trip with a newly acquired movement ability. The
// landing is part of the same district. A book-keeping flag is insufficient.
function course(d,grant,index){
 const {g,tr}=d,{id}=grant;
 d.useSlot('trial.'+id);
 const label=d.L.topology.traits['skill.'+id][d.lang];
 g.elements[d.owner].name=tr('Практика · ','Practice · ')+label;
 const flag='skill.'+id;
 const y=index===0?0:(index%2?1:-1)*Math.ceil(index/2)*4.4;
 const x=29+Math.abs(y)*.53,tag='skill.'+id;
 const a=tag+'.takeoff',b=tag+'.landing',entry=tag+'.access';
 d.node(a,x,y,0,tr('Старт · ','Start · ')+label,[1.01,1.14]);
 const need=[flag], jump=['jump2','jump3','dash','dash2'].includes(id);
 const opts={need,skill:id,reverse:true};
 if(index>0){
   d.node(entry,26.9,y,0,tr('Подход · ','Approach · ')+label,.98);d.go('out',entry,{w:1.54});d.go(entry,a);
 }else d.go('out',a);
 const span=jump?reach(jumpPlan(id)):id==='grapple'?4.4:7.1;
 const end=x+span;
 d.node(b,end,y,id==='grapple'?-3.78:0,tr('Площадка · ','Landing · ')+label,[1.01,1.14]);
 if(jump){
   d.edge(a,b,{...opts,kind:'jump',sequence:jumpPlan(id)});
 }else if(id==='swim'){
   const via=[d.point(x+2.47,y,-1.81),d.point(end-2.47,y,-1.81)];
   const poly=[...via,d.at(a),d.at(b)];
   const volume=[Math.min,Math.max].map((fn,i)=>[0,1,2].map(j=>fn(...poly.map(p=>p[j]))+(i?1:-1)*1.5));
   d.block(x+span/2,y,-2.37,span,2.7,2.27,'water',{physics:'water'});
   d.block(x+span/2,y,-.62,1.6,2.83,2.14,'stone',{physics:'solid'});
   d.edge(a,b,{...opts,kind:'swim',via,air:13,volume});
 }else if(id==='grapple'){
   d.edge(a,b,{...opts,kind:'grapple',hook:d.point(x+2,y+1,0),via:[d.point(x+1.01,y,0)],reverse:false});
   d.edge(b,a,{kind:'climb',rail:4.3,need});
   d.post(x+2,y+1,-4,.45,'brass',.11);
 }else if(id==='shrink'){
   d.go(a,b,{...opts,kind:'shrink'});d.block(x+3,y,.51,1.5,1.66,1.72,'iron',{physics:'solid'});
 }else{
   check(id==='flight'||id==='hover',id,'Unsupported skill');
   d.edge(a,b,{...opts,kind:id==='flight'?'fly':'hover',via:[d.point(x+3.5,y,id==='flight'?2.5:.06)]});
   if(id==='flight')d.block(x+3.5,y,-3,1.88,2.8,4.52,'rock',{physics:'solid'});
 }
 d.take(b,'proved.'+id,'Закрепить опору · '+label,'Secure the support · '+label,{need});
 if(grant.required)(g.required??=[]).push('proved.'+id);
 g.training??=[];g.training.push({id,required:grant.required,edge:g.edges.find(e=>e.from===a&&e.to===b).id,point:b});
}
module.exports={course};
