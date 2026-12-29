'use strict';
// A plainly requested activity can need its own equipment even if no
// culture-specific precedent applies. Do not count these as observations.
const provisionSets=[
 {name:'printing',purposes:['knowledge','work','industry'],roles:['activity','skill'],target:'service',mark:'press',
   keywords:[['press'],['print','movable']],ru:'Печатный стан',en:'Printing press',jobs:['press']},
 {name:'apprenticeship',purposes:['work','knowledge','repair','industry'],roles:['practice','activity','skill'],
   target:'side',mark:'bench',keywords:[['apprentice','master'],['apprentice','teach'],['teach','craft']],
   ru:'Верстак ученика',en:'Apprentice workbench',jobs:['training','study']},
 {name:'reserve',purposes:['store'],roles:['activity','practice'],target:'inner',mark:'crate',
   keywords:[['storage','grain'],['reserve','grain'],['storage','food']],ru:'Ларь с запасами',en:'Reserve bin',jobs:['reserve']},
 {name:'hearing',purposes:['council'],roles:['activity','practice'],target:'heart',mark:'seats',
   keywords:[['judgment','listen'],['dispute','listen']],ru:'Места для слушателей',en:'Public seating',jobs:['assembly']},
 {name:'offering',purposes:['worship','burial'],roles:['practice','activity'],target:'side',mark:'niche',
   keywords:[['shrine','offering'],['offering','ritual'],['offering','prayer']],ru:'Ниша для подношений',en:'Offering niche',jobs:['offering']}
];
function provision(r,rows,lang){
 const c=r.ctx,reading=c.reading;
 if(!reading||['closed','ruin'].includes(c.status))return;
 for(const rule of provisionSets){
  if(!rule.purposes.includes(c.purpose))continue;
  const facts=reading.support.filter(f=>rule.roles.includes(f.role));
  const keys=rule.keywords.find(set=>set.every(k=>facts.some(f=>f.tags.includes(k))));
  if(!keys)continue;
  const causes=facts.filter(q=>keys.some(k=>q.tags.includes(k)));
  // Do not add a generic stand-in when a specific option was declined.
  if(c.practices.some(q=>q.mark===rule.mark&&q.omit))continue;
  const existing=rows.find(row=>row.mark===rule.mark&&row.mode!=='trace'&&
    (row.target!=='programme'||rule.name!=='apprenticeship')&&!row.device);
  const label=lang==='en'?rule.en:rule.ru;
  const row=existing||{ref:'equipment.'+rule.name,mark:rule.mark,role:rule.target,target:'equipment',
    by:causes.find(q=>q.actor)?.actor||c.patron||c.culture,why:label,refs:[]};
  row.label=label;row.function=rule.name;
  row.causes=[...new Set([...(row.causes||[]),...causes.map(x=>x.id)])].sort();
  row.skills=[...new Set([...(row.activity||[]),...rule.jobs])];
  if(!existing)rows.push(row);
 }
}
module.exports={provision,provisionSets};
