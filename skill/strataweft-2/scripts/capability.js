'use strict';
// The state of a machine, a user's permission and the user's knowledge
// represent three different claims. No upward closure of these abilities.
const {digest}=require('./core');
const distinct=xs=>[...new Set(xs)];
const names={use:'operate',repair:'repair',teach:'teach',make:'produce',understand:'understand'};
const subject=f=>f.subject||(f.tags.includes('machine')?'machine':null);
function tools(h,facts,live,d){
 const items=[];
 const skills=live.filter(f=>f.role==='skill'&&f.stance==='stated');
 for(const key of distinct(skills.map(subject).filter(Boolean)).sort()){
   const current=skills.filter(f=>subject(f)===key).sort((a,b)=>d.indexOf(b.from)-d.indexOf(a.from));
   // A stable subject can be a craft or a process as well as a device.
   // Typesetting or firing a kiln does not imply a working ancient machine.
   if(!current.some(f=>f.state||f.tags.includes('machine')))continue;
   const voices=live.filter(f=>['practice','memory','belief'].includes(f.role)&&subject(f)===key);
   const active=current.find(f=>f.state),access=current.find(f=>f.right!==undefined);
   const know=Object.fromEntries(Object.entries(names).map(([k,v])=>[v,current.some(f=>f.mode===k)]));
   const sources=[...current,...voices];
   const denied=facts.filter(f=>f.role==='skill'&&f.stance==='denied'&&subject(f)===key&&!know[names[f.mode]]);
   const assumed=current.some(f=>f.mode==='use')?'operable':'unverified';
   items.push({id:key,from:current.at(-1).from,state:active?.state||assumed,right:access?.right??null,
    ...know,custodian:access?.actor||current.find(f=>f.actor)?.actor||h.patron||null,
    interpretations:voices.map(f=>f.id),facts:sources.map(f=>f.id),denials:denied.map(f=>f.id),
    basis:Object.fromEntries(current.map(f=>[f.mode,current.filter(a=>a.mode===f.mode).map(a=>a.id)]))});
 }
 return items;
}
function requests(r,k,lang){
 const en=lang==='en',list=[];
 for(const t of r.ctx.reading?.devices||[]){
  if(r.ctx.system||r.ctx.skillRecord)continue; // already hosted, keep the actual controls
  const uid='device.'+digest([k,t.id]).slice(0,13),dead=['broken','remnant'].includes(t.state);
  const part=(key,mark,role,ru,english,facts)=>list.push({
     ref:uid+'.'+key,role,device:t,part:key,by:t.custodian||r.ctx.culture,
     target:'equipment',mark,mode:dead&&key==='body'?'trace':'use',refs:[],causes:facts,
     why:en?english:ru,label:en?english:ru});
  part('body','wheel','heart','Сохранившийся механизм','Surviving mechanism',t.facts);
  if(!dead&&t.operate&&t.right!==false)
    part('controls','dial','entry','Управление приводом','Drive controls',t.basis.use);
  if(t.repair)part('repair','rack','service','Инструменты для ремонта','Maintenance tools',t.basis.repair);
  if(t.produce)part('manufacture','press','service','Оснастка для изготовления','Production tooling',t.basis.make);
  if(t.teach)part('teach','bench','inner','Учебный образец','Teaching station',t.basis.teach);
  if(t.understand)part('explanation','desk','inner','Схема действия','Operating diagram',t.basis.understand);
  if(t.interpretations.length)part('veneration','niche','side','Знак предания о машине','Memorial to the machine',t.interpretations);
 }
 return list;
}
function annotate(entity,row){
 if(!row.device)return;
 const t=row.device;
 Object.assign(entity,{role:'device.'+row.part,causes:row.causes,device:t.id});
 if(row.part==='body'){
   entity.origin=t.from;entity.properties={...entity.properties,...t};
   entity.kind='machine';
   entity.users=t.custodian||entity.users;
 }
}
module.exports={tools,requests,annotate,subject};
