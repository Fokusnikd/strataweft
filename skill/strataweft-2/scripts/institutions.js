'use strict';
const {check,own,index,lintKeys,isText,clone}=require('./core');
const {checkEvidence}=require('./knowledge');
const choice=(value,keys,name)=>check(keys.includes(value),name,'Ожидается / Expected '+keys.join(', '));
function audit(s,L){
 const sites=index(s.sites,'sites'),cultures=index(s.cultures,'cultures'),claims=index(s.accounts||[],'accounts');
 const order=Object.fromEntries(s.phases.map((p,i)=>[p.id,i]));
 index(s.charters||[],'charters');
 const taken=new Set();
 for(const c of s.charters||[]){
  lintKeys(c,['id','from','claim','sponsor','sites','belief','institution','teaches','access','funding','symbol','why','influences'],c.id);
  const claim=claims[c.claim];
  check(own(cultures,c.sponsor)&&own(order,c.from)&&claim&&(!claim.from||order[claim.from]<=order[c.from])&&
    !['proposal','unknown'].includes(claim.kind),c.id,'Заказчик, рассказ и период должны быть известны к моменту вклада');
  check(isText(c.why)&&isText(c.institution)&&isText(c.teaches)&&isText(c.belief),c.id,'Уточните учение, практику, учреждение и цель расходов');
  choice(c.funding,['maintenance','ordinary','monumental'],c.id);choice(c.access,['public','key','permit'],c.id);
  check(Array.isArray(c.sites)&&c.sites.length,c.id,'К каким местам относится решение?');
  for(const k of c.sites){
    check(own(sites,k)&&order[sites[k].history[0].from]<=order[c.from],k,'Вклад сделан до появления места');
    const key=k+'/'+c.from;check(!taken.has(key),key,'Два несогласованных решения заказчика');taken.add(key);
  }
  checkEvidence(c,L,c.id,claims);
 }
 index(s.knowledge||[],'knowledge');
 const occupied=new Set();
 for(const rule of s.knowledge||[]){
   lintKeys(rule,['id','site','name','skills','purpose'],rule.id);
   check(own(sites,rule.site)&&isText(rule.name)&&isText(rule.purpose)&&!occupied.has(rule.site)&&rule.site!==s.machine?.site,rule.id,'Уточните уникальный объект знания, место и назначение');
   occupied.add(rule.site);
   check(Array.isArray(rule.skills)&&rule.skills.length,rule.id,'Укажите знания и права по периодам');
   let last=-1;
   for(const q of rule.skills){
    lintKeys(q,['from','group','access','operate','understand','service','produce','teach','right','notes'],rule.id);
    check(own(cultures,q.group)&&order[q.from]>last,rule.id,'Нужен носитель и последовательная дата навыка');
    last=order[q.from];choice(q.service,['full','parts','none'],rule.id);
    for(const v of ['access','operate','understand','produce','teach','right'])check(typeof q[v]==='boolean',rule.id+'.'+v,'Умение следует указать отдельно');
   }
 }
}
// A patron can act on a legend without making the legend true. An uninterrupted
// handover preserves the host. A demolition ends the old commission.
function enter(z,from,dates,why){
 const hit=z.history.find(q=>q.from===from);if(hit)return hit;
 const last=z.history.filter(q=>dates.indexOf(q.from)<dates.indexOf(from)).at(-1);
 if(!last)return null;
 const h={...clone(last),change:'restore',from,reason:why,confidence:'reconstruction'};
 for(const k of ['access','rights','mandate','skillRecord'])delete h[k];
 z.history.push(h);z.history.sort((u,v)=>dates.indexOf(u.from)-dates.indexOf(v.from));
 return h;
}
function prepare(s,L,decisions){
 if(!s.charters&&!s.knowledge)return;
 audit(s,L);
 const dates=s.phases.map(p=>p.id);
 for(const z of s.sites){
   const info=s.knowledge?.find(x=>x.site===z.id);
   const orders=(s.charters||[]).filter(a=>a.sites.includes(z.id)).sort((a,b)=>dates.indexOf(a.from)-dates.indexOf(b.from));
   for(const a of orders)enter(z,a.from,dates,a.why);
   for(const skill of info?.skills||[])enter(z,skill.from,dates,info.purpose);
   let mandate=null;
   for(const h of z.history){
     if(['replace','clear','over'].includes(h.change))mandate=null;
     mandate=orders.find(a=>a.from===h.from)||mandate;
     if(mandate){
       if(s.meaning&&h.confidence==='reconstruction'&&h.change==='restore'&&mandate.from===h.from){
         for(const key of ['myth','patron','institution','belief','access','symbol','public'])delete h[key];
       }
       h.mandate=mandate.id;
       h.myth??=mandate.claim;h.patron??=mandate.sponsor;h.institution??=mandate.institution;
       h.belief??=mandate.belief;h.access??=mandate.access;
       if(mandate.symbol)h.symbol??=mandate.symbol;
       h.public??=h.access==='public';
       decisions.push({id:mandate.id,kind:'charter',site:z.id,from:h.from,owner:mandate.sponsor,
         claim:mandate.claim,why:mandate.why,teaches:mandate.teaches,access:h.access});
     }
     if(h.use!=='stewardship'||!info)continue;
     const skill=info.skills.filter(t=>dates.indexOf(t.from)<=dates.indexOf(h.from)).at(-1);
     check(skill,z.id,'Отдельно установите, какие возможности пережили утрату сети.');
     const active=skill.access&&skill.right;
     const canRepair=active&&skill.service!=='none',mayUse=active&&skill.operate;
     const holder=skill.group;
     h.skillRecord=info.id;h.patron??=holder;
     h.purpose=canRepair?'repair':'store';
     if(canRepair)h.rights??=skill.teach?'school':'open';
     if(!active)h.rights='closed';
     h.activities??=canRepair?['repair',skill.teach?'study':'craft']:['reserve',mayUse?'license':'memory'];
     if(!canRepair&&mayUse&&h.access===undefined)h.access='permit';
     if(h.access===undefined&&active)h.access='public';
     if(!canRepair&&h.confidence==='proposal')h.name=info.name;
     decisions.push({id:info.id,site:z.id,from:h.from,kind:'capability',owner:holder,skills:skill,chosen:h.purpose,access:h.access,
       why:info.purpose,facilities:[canRepair?(skill.service==='full'?'overhaul':'spares'):'preservation',mayUse?'control':'inert',
         skill.understand?'explanation':'unknown',skill.produce?'manufacture':'inherited',skill.teach?'instruction':'noClass']});
   }
 }
}
module.exports={audit,prepare};
