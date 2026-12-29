'use strict';
const assert=require('node:assert/strict');
const base='../skill/strataweft-2/scripts/';
const {clone,digest}=require(base+'core');
const {library}=require(base+'library');
const {checkStory,stateAt}=require(base+'contract');
const {compile}=require(base+'compile');
const {verifyAccess,specimen}=require('./coverage');
const L=library();
function testHost(fact){
 const type=Object.keys(L.members).filter(k=>fact.rooms.includes(L.cards[k].group))
  .sort((a,b)=>{
    const score=k=>Number(fact.prefer.includes(L.family(k).pattern))*3+Number(L.briefs[k].unit==='building')*2;
    return score(b)-score(a);
  })[0];
 assert.ok(type,fact.ref+' has no compatible place');
 const s=specimen(type),z=s.sites[0],h=z.history[0];
 if(fact.chapter==='layers'){
   s.phases.push({...s.phases[0],id:'after',event:'Здание меняет службу'});
   z.history.push({...h,from:'after',change:'reuse'});
 }
 const current=z.history.at(-1);
 const source={ref:fact.ref,decision:'adopt',why:fact.title};
 if(fact.chapter==='technology')source.mode='make';
 if(fact.chapter==='mythology')current.myth='account';
 if(fact.chapter==='beliefs')current.belief='local';
 current.patron='community';
 current.influences=[source];
 return s;
}
function visible(g){
 return digest(g.parts.map(({type,p,end,size,w,d,angle,model,mat})=>({type,p,end,size,w,d,angle,model,mat})));
}
function matrix(){
 const all=[],bad=[],last=s=>compile(s,L).snapshots.at(-1);
 for(const a of Object.values(L.hands)){
  try{
   const s=testHost(a),h=s.sites[0].history.at(-1);
   const on=last(s),rec=on.entities['building:base'].applications.find(w=>w.refs.includes(a.ref));
   assert.ok(rec?.entity,a.ref+' placement');assert.equal(rec.mark,a.mark);
   const shown=on.entities[rec.entity];
   assert.ok(shown.site==='base'&&shown.evidenceRefs.includes(a.ref));
   assert.ok(on.parts.some(p=>p.owner===shown.id&&p.layer!=='collision'));
   assert.ok(on.entities['zone:base'].effects.some(x=>x.key==='mark.'+a.ref&&x.entity===shown.id));
   verifyAccess(on,a.ref);
   const no=clone(s);no.sites[0].history.at(-1).influences[0].decision='reject';
   const off=last(no);
   assert.ok(!off.entities[shown.id]);
   assert.ok(off.entities['zone:base'].effects.some(x=>x.key==='mark.'+a.ref&&x.mode==='excluded'));
   assert.notEqual(visible(off),visible(on));
   const checkWith=q=>stateAt(q,checkStory(q),q.sites[0],q.phases.length-1).ctx.practices.at(-1);
   assert.ok(!checkWith(s).omit);
   const unavailable=clone(s),badRecord=unavailable.sites[0].history.at(-1);
   if(a.chapter==='layers'){
     unavailable.sites[0].history=[{...badRecord,change:'found'}];
   }else if(a.chapter==='technology')delete badRecord.influences[0].mode;
   else if(a.chapter==='beliefs')badRecord.belief='none';
   else if(a.chapter==='mythology')delete badRecord.myth;
   else if(['material','society'].includes(a.chapter))delete badRecord.patron;
   else badRecord.purpose='science'===badRecord.purpose?'burial':'science';
   const excluded=checkWith(unavailable);
   assert.ok(excluded.omit,a.ref+' missing exception');
   const trace=on.entities['zone:base'].decisions.find(d=>d.rule==='practice.'+a.ref);
   assert.ok(trace?.reason&&!trace.omitted);
   assert.deepEqual(Object.keys(trace.receivers).sort(),Object.keys(a.set).sort());
   all.push({id:a.ref,chapter:a.chapter,host:h.type,operation:a.operation,mark:a.mark,mode:rec.status,slot:rec.actual,
    target:a.target,applied:trace.applied,overridden:Object.keys(trace.overridden),excluded:excluded.omit,
    placement:rec.entity,parts:on.parts.filter(p=>p.owner===shown.id).length});
  }catch(e){bad.push([a.ref,e.message.slice(0,150)])}
 }
 assert.equal(bad.length,0,bad.length+' '+JSON.stringify(bad.slice(0,12)));
 assert.equal(all.length,371);
 const effects=new Set(all.map(c=>c.operation)),marks=new Set(all.map(c=>c.mark));
 assert.equal(effects.size,Object.keys(L.approaches).length);
 assert.equal(marks.size,Object.keys(L.markers).length);
 return {tested:all.length,operations:effects.size,marks:marks.size,excluded:all.length,
    exact:all.filter(x=>x.mode==='exact').length,adapted:all.filter(x=>x.mode==='adapted').length,results:all};
}
if(require.main===module){const {results,...summary}=matrix();console.log(summary)}
module.exports={matrix,testHost,visible};
