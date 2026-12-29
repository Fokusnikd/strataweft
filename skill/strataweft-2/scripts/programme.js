'use strict';
const {check}=require('./core');
const {goals}=require('./partition');
const roles=['entry','heart','service','inner','side'];
const captions={entry:'порог',heart:'основное занятие',service:'обслуживание',inner:'защищённое место',side:'боковой участок'};
function specify(f,b,scope){
 const policy=goals[b.policy],land=b.unit==='land',ensemble=b.unit==='ensemble';
 check(policy&&f.rooms.length===roles.length,f.id,'Missing circulation policy');
 const pair=key=>key.split('').map(k=>roles[Number(k)]);
 return {
   unit:scope||b.unit,functions:roles.map((role,i)=>({role,ru:f.rooms[i][0],en:f.rooms[i][1]})),
   entrance:b.shape==='roof'?'roof':land?'boundary':ensemble?'forecourt':f.pattern==='tower'?'separate-levels':'threshold',
   adjacency:{requiredWhenTouching:policy.prefer.map(pair),prohibited:policy.avoid.map(pair),extraLoops:policy.loops,
      applicability:land?'district':ensemble?'wings':'partition',policy:b.policy,why:policy.why},
   use:b.jobs,place:b.land,street:land?'perimeter':b.policy==='filter'?'controlled':'front',
   cargo:land?'station':b.policy==='service'||b.policy==='work'?'supply':'secondary',
   height:land?'terrain':b.shape==='roof'?'roof-crossing':f.pattern==='tower'?'external-stair':
      f.pattern==='terrace'?'terraced':b.shape==='round'?'single-volume':'upper-if-clear',
   envelope:{basis:f.span,rise:f.rise},focalObject:{role:roles[b.slot],mark:b.mark}
 };
}
// Record only the hosts, heights, endpoints and working controls actually
// present in the materialized scene. Keep intentions available separately.
function measure(B,states){
 const s=B.s;
 for(const [k,r] of Object.entries(states)){
   const b=s.entities['building:'+k],z=s.entities['zone:'+k],onSite=Object.values(s.entities).filter(x=>x.site===k);
   const need=new Set(r.ctx.needs||[]),hosts={};
   for(const role of [...roles,'roof','square','door','landing','valve','desk']){
     const a=B.anchors.get(k+'.'+role);if(!a)continue;
     const n=s.nodes[a.node];check(n&&s.entities[a.owner],k,'Точка назначения не подключена · '+role);
     hosts[role]={entity:a.owner,node:a.node,at:n.at,title:captions[role]||role};
   }
   const edges=s.edges.filter(e=>s.entities[e.owner]?.site===k);
   const paths=edges.filter(e=>e.needs?.length).map(e=>({edge:e.id,needs:e.needs,barriers:s.parts.filter(p=>
     p.physics&&e.needs.includes(p.hide)).map(p=>p.owner)}));
   const section=onSite.filter(e=>e.kind==='level').map(x=>({entity:x.id,level:x.level??0,z:x.at[2]}));
   const roleFor=key=>hosts[key]?.entity;
   const actions=Object.values(s.actions).filter(a=>s.entities[a.owner].site===k);
   const guard=paths.find(e=>e.barriers.length&&e.needs.some(n=>['permit','key'].includes(s.actions[n]?.kind)));
   if(['key','permit'].includes(r.ctx.access))need.add('locked');
   const interiors=onSite.filter(c=>c.kind==='room'||c.kind==='sector');
   const functions={
    inside:b.area.floors>0&&(interiors[0]?.id||roleFor('heart')),outdoor:r.brief.unit==='land'&&!b.area.floors&&b.id,
    service:roleFor('service'),archive:roleFor('inner'),relic:roleFor('inner'),
    locked:guard?.barriers[0],roofEntry:b.access?.via,view:s.entities['lookout:'+k]?.id,
    secret:actions.find(a=>a.kind==='secret'&&paths.some(q=>q.needs.includes(a.id)&&q.barriers.length))?.owner,
    procession:(b.plan?.policy==='ritual'||r.values.clearAxis)&&roleFor('door')
   };
   const requirements=[];
   for(const label of need){
     const entity=functions[label];
     check(entity&&s.entities[entity],k,'Не выполнено обязательное условие · '+label,
       ['Открыть подходящее помещение','Снять несовместимое ограничение или выбрать другой тип']);
     requirements.push({label,entity});
   }
   b.realized={hosts,requirements,section,paths,rooms:interiors.length,doors:onSite.filter(x=>x.kind==='door'||x.kind==='portal').length,
     street:'street:'+k,terrain:'terrain:'+k,significance:r.significance,links:s.links.filter(x=>x.a===k||x.b===k).map(x=>x.id)};
   z.realized={building:b.id,requirements,links:b.realized.links};
 }
}
module.exports={specify,measure};
