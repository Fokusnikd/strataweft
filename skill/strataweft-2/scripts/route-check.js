'use strict';
const S=require('./route-search'),M=require('./route-motion'),{range,xy}=require('./motion');
const {sight}=require('./route-signs');
const {round,digest}=require('./core');
function trial(g,opt={}){
 const result=S.run(g,{...opt,first:true,explain:true});
 return {status:result.status,path:result.path,states:result.states,...(!result.path?{stops:result.blocks}:{})};
}
// Names are translations. Distinguish the operation and the rights changed
// by it. Two plates for one latch are one method, two different keys are two.
function operation(e){
 if(e.kind==='walk')return [];
 if(!['use','rest'].includes(e.kind))return [e.kind];
 const changes=['set','clear','flip','need','not'].flatMap(field=>
   (e[field]||[]).map(key=>field+'='+key)).sort();
 return [[e.kind,e.method||'',e.timer?'time':'',e.aim?'aim':'',...changes].filter(Boolean).join(':')];
}
function compare(g,flags=g.initial,excludeFound=true){
 const rows=[];
 for(const start of ['a','c']){
   const block=g.edges.filter(e=>e.from==='in'&&e.to!=='in'&&e.to!==start&&!(e.to==='west'&&start==='a')
       &&!(g.plan.threshold==='distributed-signal'&&e.to==='a')).map(e=>e.id);
   // A named branch must actually reach the goal down its own side. A return
   // gate or ladder acquired on a prior visit cannot count as an alternative.
   for(const e of g.edges){
     if(e.found&&excludeFound)block.push(e.id);
     if(e.owner===Object.keys(g.elements).find(id=>g.elements[id].slot==='exit')&&e.to==='out')block.push(e.id);
     if(e.from===(start==='a'?'d':'b')&&['merge','out'].includes(e.to))block.push(e.id);
   }
   const result=trial(g,{ban:new Set(block),flags,finish:{node:'out'}});
   const path=(result.path||[]).map(id=>g.edges.find(e=>e.id===id));
   rows.push({side:start,block,...result,length:round(path.reduce((n,e)=>n+e.length,0)),
     conditions:[...new Set(path.flatMap(e=>e.need||[]))],
     actions:path.filter(e=>e.kind==='use').map(e=>e.label),
     controls:path.filter(e=>e.kind==='use'||e.kind==='rest').map(e=>e.id),
     operations:[...new Set(path.flatMap(operation))],
     nodes:['in',...path.map(e=>e.to)],
     techniques:[...new Set(path.flatMap(e=>[g.elements[e.owner]?.pattern||e.kind,e.kind]))],
     rise:round(path.reduce((n,e)=>n+Math.max(0,g.nodes[e.to][2]-g.nodes[e.from][2]),0))});
 }
 return rows;
}
function contrast(rows){
 const [a,b]=rows;
 if(!a?.path||!b?.path)return {status:'unavailable'};
 const unique=(x,y)=>x.filter(k=>!y.includes(k));
 const left=unique(a.operations,b.operations),right=unique(b.operations,a.operations);
 const segments=t=>t.nodes.slice(1).flatMap((n,i)=>n===t.nodes[i]?[]:[[n,t.nodes[i]].sort().join('/')]);
 const separated=unique(segments(a),segments(b)).length>0&&unique(segments(b),segments(a)).length>0;
 const shared=a.conditions.filter(k=>b.conditions.includes(k));
 return {status:!separated?'same-path':!left.length&&!right.length?'same-method':'distinct',
   fork:'in',join:a.nodes.findLast(k=>k!=='out'&&b.nodes.includes(k)&&k!=='in')||'out',
   unique:[left,right],shared};
}
// Cache a successful sweep only when all switches actually read during that
// sweep agree. This retains accidental interference from other mechanisms.
function physical(base,g,settings={}){
 const f=M.field(base,g),memo=new Map(),tests=[],errors=[],calibrated=new Map(),visitPaths=new Map();
 const measure=M.sweeper(f,g);
 let count=0;
 function pass(e,st,next){
   if(e.kind==='visit'){
     // Each legal prefix is a different loadout. Verify the local excursion
     // once per loadout before admitting its completion in the parent graph.
     const key='visit:'+e.district+':'+S.stateKey(st);
     if(!memo.has(key)){
       const visit=M.solveVisit(base,e,st,{visitPaths},f);
       if(!visit.ok)errors.push({edge:e.id,owner:e.owner,reason:visit.reason});
       memo.set(key,visit.ok);count++;
     }
     return memo.get(key);
   }
   const {test,fresh}=measure(e,st,next);
   if(!fresh)return test.ok;
   count++;
   if(!test.ok){errors.push({edge:e.id,from:e.from,to:e.to,owner:e.owner,at:test.at,reason:test.reason,flags:[...st.flags]});return false}
   if(!tests.some(x=>x.id===e.id&&x.envelope?.cargo===test.envelope?.cargo&&x.envelope?.companion===test.envelope?.companion))
     tests.push({id:e.id,length:test.length,seconds:test.seconds,air:test.air,
     platform:test.platform,envelope:test.envelope,margin:test.margin,unit:test.unit});
   if((['jump','grapple','swim','ride'].includes(e.kind)||e.within)&&!calibrated.has(e.id)){
     const ok=M.calibrate(f,g,e,st,next);calibrated.set(e.id,ok);
     if(!ok.ok)errors.push({edge:e.id,owner:e.owner,reason:'precision',at:ok.t});
   }
   return true;
 }
 const solution=S.run(g,{pass,limit:settings.limit,strict:settings.strict!==false,explain:true});
 f.flags=new Set(g.initial);
 const signals=sight(g,f,solution);
 const pathTo=(key)=>solution.toEdge(g.edges.find(e=>e.set?.includes(g.prefix+key))?.id);
 const unlock=g.plan?.exit==='round-trip'?'parcel':'home';
 const opened=g.plan?.exit&&pathTo(unlock);
 let savings;
 if(opened){
    const state=S.play(g,opened).state,before=new Set(state.flags);
    before.delete(g.prefix+unlock);
    const initial=S.distance(g,'out','in',before),post=S.distance(g,'out','in',state.flags);
    if(initial!==null&&post!==null)savings={before:round(initial),after:round(post),saved:round(initial-post),unlock:opened.at(-1)};
 }
 const absent=g.edges.filter(e=>!solution.moves.includes(e.id));
 const summary={status:solution.status,states:solution.states,arcs:solution.arcs,unsafe:solution.unsafe,
   ...solution.status!=='pass'?{stops:solution.blocks}:{},
   failure:solution.failure,checks:count,path:solution.path,signals,savings,calibration:Object.fromEntries(calibrated),
   unused:absent.map(e=>e.id),errors:errors.slice(0,5),measurements:tests};
 return {summary,solution};
}
// These costs are upper bounds in whole seconds. Include late additions
// (service streets, lessons and discovered landings) and the worst wait
// after missing a lift. A new budget changes reachable switch states.
function overruns(g,measurements){
 if(!g.temporary?.length)return [];
 const cost=new Map();
 for(const m of measurements){
   const seconds=m.platform?m.platform.period+.35+m.platform.travel:m.seconds;
   cost.set(m.id,Math.max(cost.get(m.id)||1,Math.ceil(seconds)));
 }
 return g.edges.flatMap(e=>cost.get(e.id)>(e.ticks??1)?[{e,ticks:cost.get(e.id)}]:[]);
}
function certify(base,g){
 for(;;){
   const report=verify(base,g);
   const debts=overruns(g,report.measurements);
   if(!debts.length)return report;
   for(const {e,ticks} of debts)e.ticks=ticks;
 }
}
function verify(base,g,opt={}){
 const {solution,summary}=physical(base,g,opt);
 const debt=overruns(g,summary.measurements)[0];
 if(debt)summary.errors.push({reason:'countdown',edge:debt.e.id,minimum:debt.ticks,owner:debt.e.owner});
 const undemonstrated=[];
 const proofs=Object.create(null);
 for(const [owner,row] of Object.entries(g.elements)){
    if(!row.pattern)continue;
    const moves=g.edges.filter(e=>e.owner===owner&&solution.moves.includes(e.id));
    const primary=moves.find(e=>e.kind!=='use'&&e.need?.length)||
      moves.find(e=>!['walk','use'].includes(e.kind))||moves.find(e=>e.kind==='use')||moves[0];
    const evidence=(g.marks||[]).filter(m=>m.owner===owner&&solution.observed.includes(m.node));
    const solids=g.parts.filter(p=>p.owner===owner);
    const cues=summary.signals.filter(s=>s.kind==='cue'&&s.owner===owner);
    const measured=cues.length>0&&cues.every(s=>solution.observed.includes(s.from)&&(s.visible||s.volume>.2));
    const physical=row.slot==='cue'?measured:!!(primary&&(primary.length>0||primary.set?.length||primary.flip?.length||primary.clear?.length)||measured);
    const record=proofs[row.pattern]={effects:solids.length,transitions:moves.length,signals:evidence.length,
      path:primary?solution.toEdge(primary.id):evidence[0]?solution.toNode(evidence[0].node):null,
      effect:digest([solids,moves,evidence]).slice(0,16),tested:physical};
    if(!record.tested)undemonstrated.push(row.pattern);
 }
 const approaches=g.plan?compare(g):[];
 if(summary.status==='pass'&&(summary.errors.length||undemonstrated.length))summary.status='invalid';
 return {...summary,undemonstrated,proofs,approaches,contrast:contrast(approaches)};
}
module.exports={trial,physical,compare,contrast,verify,certify};
