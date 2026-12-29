'use strict';
// The sealed prose rubric is translated into observable predicates here.
// This file is never imported by the generator or the reader.
const rubric=require('./expectations.json');
const {route,Walk}=require('../../skill/strataweft-2/scripts/proof');
const programs={idyll:'knowledge',riverbank:'knowledge',ferry:'knowledge',hall:'council',
 orchard:'trade',shelter:'burial',beds:'store',press:'knowledge',remnant:'worship',
 furnace:'work',permit:'knowledge',voice:'work'};
function grade(result){
 const {facts,sites,id,mode,w,meshes}=result;
 const decoded=[],missing=[],extra=[],violations=[],observed=[];
 const expect=(value,key)=>{if(!value)decoded.push(key)};
 const has=(t,role,stance='stated')=>facts.some(f=>f.stance===stance&&(!role||f.role===role)&&f.tags.includes(t));
 const ability=(m,neg=false)=>facts.some(f=>f.role==='skill'&&f.mode===m&&f.stance===(neg?'denied':'stated'));
 const access=x=>facts.some(f=>f.role==='access'&&f.access===x&&f.stance==='stated');
 const noService=k=>facts.some(f=>f.role==='service'&&f.purpose===k&&f.stance==='denied');
 const primary=programs[id];
 expect(sites.length===1&&sites[0].history[0].purpose===primary,'primary');
 switch(id){
 case 'idyll':case 'riverbank':case 'ferry':
   expect(has('copy')&&has('manuscript')&&has('teach'),'copy');
   expect(has('storage')||has('preserve')||has('duplicate'),'storage');
   expect(id==='ferry'?has('crossing','service'):noService('transport'),'crossing');break;
 case 'hall':expect(has('assembly')&&has('public')&&has('judgment'),'public');expect(noService('supply'),'supply');break;
 case 'orchard':expect(has('measure')&&has('public'),'measure');expect(noService('knowledge')||has('school','activity','denied'),'school');break;
 case 'shelter':expect(has('stone','belief','tradition')&&ability('make',true),'tradition');break;
 case 'beds':expect(has('grain')&&has('dry'),'grain');expect(access('permit'),'pass');expect(noService('transport'),'crossing');break;
 case 'press':expect(has('teach')&&has('print')&&has('movable'),'print');break;
 case 'remnant':expect(has('sun','belief','tradition')&&ability('make',true),'tradition');expect(has('offering','practice'),'offering');break;
 case 'furnace':expect(has('smelt','skill')&&has('apprentice'),'smelt');expect(!has('market','activity'),'market');break;
 case 'permit':expect(access('permit')&&access('public')&&new Set(facts.filter(f=>f.role==='access').map(f=>f.from)).size>1,'periods');break;
 case 'voice':expect(has('machine','belief','tradition'),'tradition');expect(ability('make',true)&&ability('repair',true)&&facts.some(f=>f.mode==='use'&&f.right),'permission');break;
 default:throw new Error(id);
 }
 const grade={id,mode,decoded,missing,extra,violations,observed,changes:[],conflicts:[],built:!!w};
 if(!rubric[id])throw new Error(id);
 if(!w){grade.conflicts.push(result.error||result.conflicts?.[0]?.why||'review');return grade}
 const sc=w.snapshots.at(-1),before=w.snapshots[0],site=sc.sites[0].id,z=sc.entities['zone:'+site],building=sc.entities['building:'+site];
 const first=before.entities['zone:'+site];
 const all=Object.values(sc.entities),visible=all.filter(e=>meshes.at(-1).includes(e.id));
 const items=visible.filter(e=>['machine','item'].includes(e.kind));
 const role=k=>items.filter(e=>e.role===k);
 const designed=k=>role(k).some(e=>e.causes?.length);
 const connected=k=>all.some(e=>e.kind==='service'&&e.properties.function===k||
   e.kind==='zone'&&e.history.at(-1).purpose===k);
 const need=(ok,key)=>{if(!ok)missing.push(key)};
 const forbid=(present,key)=>{if(present)violations.push(key)};
 const forbidWater=()=>forbid(connected('supply')||connected('transport')||role('jetty').length,'unasked-water');
 const extraIf=(ok,key)=>{if(ok)extra.push(key)};
 const permit=()=>{
   const key=site+'.credential',token=sc.actions[key],gate=sc.edges.find(e=>e.needs?.includes(key));
   if(!token||!gate||token.kind!=='permit'||!visible.some(e=>e.action===key))return false;
   if(z.authority?.access!=='permit'||(token.requires||[]).length)return false;
   return !!route(sc,sc.start,token.node,new Set())&&!route(sc,sc.start,gate.b,new Set())&&
     !!route(sc,sc.start,gate.b,new Set([key]));
 };
 const machine=items.find(e=>e.kind==='machine');
 const tech=machine?.properties;
 const jobs=w.decisions.filter(x=>x.phase===sc.phase.id&&x.site===site).flatMap(x=>x.activities.map(a=>a.key));
 need(z.history.at(-1).purpose===primary,'primary');
 extraIf(sc.sites.length>(id==='ferry'?2:1),'unasked-site');
 extraIf(!!machine&&id!=='voice','unasked-mechanism');
 switch(id){
 case 'idyll':case 'riverbank':case 'ferry':{
   need(jobs.includes('copy')&&role('desk').length,'copy');
   const shelves=role('shelf');
   need(shelves.some(e=>e.parent.startsWith('room:')),'storage');extraIf(shelves.length>1,'duplicate');
   if(id!=='ferry'){forbidWater();break}
   const landing=all.flatMap(e=>e.services||[]).find(f=>f.water&&f.shore&&f.receiver!==site);
   const end=landing&&sc.nodes[landing.shore],water=landing&&sc.entities['shore:'+landing.receiver]?.properties.waterline;
   const path=end&&route(sc,sc.start,end.id,new Set());
   const reached=path?.some(q=>q.e.link)&&end.at[2]-water>.2&&end.at[2]-water<.4&&
       visible.some(v=>v.id==='landing:'+landing.id)&&role('jetty').length;
   need(reached,'crossing');
   if(reached){const walk=new Walk(sc);walk.go(end.id);walk.go(sc.start)}
   break;
 }
 case 'hall':need(role('seats').length&&z.authority.access==='public','public');forbidWater();break;
 case 'orchard':need(role('balance').length,'measure');forbid(connected('knowledge'),'school');break;
 case 'shelter':forbid(machine||role('device.manufacture').length,'resurrection');break;
 case 'beds':need(jobs.includes('grain')&&role('crate').length,'grain');need(permit(),'pass');forbid(connected('transport'),'crossing');break;
 case 'press':need(role('press').length&&designed('bench'),'print');forbid(role('device.manufacture').length,'unasked-production');break;
 case 'remnant':need((designed('niche')||designed('table')||designed('plinth'))&&jobs.includes('offering'),'offering');forbid(machine,'industrial');break;
 case 'furnace':need(role('flame').length,'smelt');need(designed('bench')||designed('desk'),'apprentice');forbid(connected('trade'),'market');extraIf(jobs.includes('wash')&&!has('wash'),'unasked-wash');break;
 case 'permit':
   need(w.snapshots.length===2&&first?.authority?.access==='public'&&!before.actions[site+'.credential']&&permit(),'periods');
   need(before.sites[0].type===building.type&&first?.id===z.id,'same-archive');break;
 case 'voice':
   need(tech?.right&&tech?.operate&&tech?.custodian&&role('device.controls').length,'permission');
   need(tech?.interpretations?.length&&role('device.veneration').length,'tradition');
   forbid(tech?.repair||tech?.produce||connected('trade'),'unasked-production');
   extraIf(jobs.includes('grain')&&!has('grain'),'unasked-grain');break;
 }
 grade.changes=w.resolutions.map(r=>[r.requested,r.actual]);
 grade.observed={sites:sc.sites.map(q=>q.type),periods:w.snapshots.length,items:items.map(e=>e.role),applied:w.contribution.direct};
 return grade;
}
const fields=['decoded','missing','extra','violations','conflicts'];
const passed=(row,keys=fields)=>keys.every(k=>!row[k].length);
function total(rows){
 const n=key=>rows.reduce((v,r)=>v+r[key].length,0);
 return {stories:rows.length,extraction:rows.filter(r=>passed(r,['decoded'])).length,
  built:rows.filter(r=>r.built).length,physical:rows.filter(r=>passed(r,fields.slice(1))).length,
  clean:rows.filter(r=>passed(r)).length,...Object.fromEntries([...fields,'changes'].map(k=>[k,n(k)]))};
}
module.exports={grade,total,passed,fields};
