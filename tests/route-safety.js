'use strict';
const assert=require('node:assert/strict');
const mod=k=>require('../skill/strataweft-2/scripts/'+k);
const W=mod('world'),R=mod('review'),C=mod('route-compile'),P=mod('route-planner');
const M=mod('route-motion'),S=mod('route-search'),X=mod('route-lab');
const {digest,clone}=mod('core');
const scene=w=>w.snapshots.at(-1),exp=w=>w.exploration;
const base=(w,q)=>X.base(scene(w),exp(w),q);
const area=(w,id)=>exp(w).districts.find(g=>g.id===id);
const belongs=(g,k)=>g.edges.filter(e=>g.elements[e.owner]?.pattern===k);
const route=(g,e)=>{const path=S.run(g).toEdge(e.id);assert.ok(path,e.id);return path};
function exercise(w,g,e,tune={},patch={}){
 const script=route(g,e),st=S.play(g,script.slice(0,-1)).state;
 const next=S.advance(g,st,e);assert.ok(next);
 return M.transfer(M.field(base(w,g),g),g,{...e,...patch},st,next,tune);
}
function world(id){
 const w=W.demos(id)[0];
 X.validate(w);R.checkWorld(w);
 return w;
}
function choices(w){
 const x=exp(w),g=x.main,baseline=digest(w);
 assert.deepEqual(g.audit.shared,['use:sluice']);
 assert.equal(g.audit.comparison.status,'distinct');
 const views=X.examine(w).rows;
 assert.ok(views.every(r=>r.status==='pass'&&!r.unsafe));
 const closure=X.examine(w,{ban:['use:sluice']});
 assert.ok(closure.rows.every(r=>r.status==='blocked'&&r.why.id==='use:sluice'));
 for(const [side,other] of [['bridge','channel'],['channel','bridge']]){
   const {rows,primary}=X.examine(w,{ban:['open:'+side]});
   assert.ok(primary.status==='pass'&&primary.path.includes('open:'+other));
   assert.equal(rows.find(r=>r.id==='link:'+side).status,'blocked');
   assert.equal(rows.find(r=>r.id==='link:'+other).status,'pass');
 }
 const b=views.find(r=>r.id==='link:channel');
 assert.ok(b.path.includes('visit:city'));
 const entry=area(w,'city'),landing=entry.connection;
 assert.equal(landing.node,'channel.a');
 const visit=b.steps.find(a=>a.id==='visit:city');
 assert.equal(visit.end,landing.node);
 assert.deepEqual(entry.nodes[landing.local],g.nodes[landing.node]);
 assert.ok(visit.action.frames.some(a=>a.id===landing.edge));
 const sealed=entry.edges.find(k=>k.id===landing.edge);
 assert.ok(!S.advance(entry,S.initial(entry,{start:sealed.from}),sealed));
 const timeline=X.sequence(x,g,b);
 assert.ok(timeline.steps.some(r=>r.model==='city'));
 const final=timeline.steps.findIndex(r=>r.parentEnd);
 assert.ok(visit.action.local.flags.includes('@city/crossing'));
 assert.ok(timeline.steps[final+1].before.includes('@city/crossing'));
 assert.ok(b.result.state.flags.has('@city/crossing'));
 const alteredScene=clone(x),q=alteredScene.main;
 const portal=q.edges.find(e=>e.id==='visit:city'),p=entry.nodes[landing.local];
 q.parts.push({owner:portal.owner,type:'box',p:[p[0],p[1],p[2]-.1],size:[2,2,4],physics:'barrier',hide:'open-local'});
 const gate=X.base(scene(w),alteredScene,q);
 const opts={visitPaths:new Map()};
 assert.ok(!M.solveVisit(gate,portal,S.initial(q),opts).ok);
 assert.ok(M.solveVisit(gate,portal,S.initial(q,{flags:[...q.initial,'open-local']}),opts).ok);
 assert.equal(opts.visitPaths.size,1);
 assert.ok(!M.solveVisit(gate,portal,S.initial(q),opts).ok);
 // No graph edge changes. A real obstacle from the outer scene must
 // remove the affected landing, leaving a verified route on the other side.
 const side=entry.nodes.c,worldCopy={...w,exploration:alteredScene};
 q.parts.pop();
 q.parts.push({owner:portal.owner,type:'box',p:[side[0],side[1],side[2]-.1],size:[2,2,3],physics:'barrier',hide:'restore'});
 const access=restore=>X.examine(worldCopy,{model:'city',goal:'out',switches:{restore}}).primary;
 const longer=access(false),direct=access(true);
 assert.ok(longer.result.finished&&direct.result.finished&&longer.distance>direct.distance);
 assert.ok(longer.unreachable.includes('c')&&!direct.unreachable.includes('c'));
 assert.equal(timeline.at(timeline.total).node,g.start);
 const partial=b.path.slice(0,b.path.indexOf('use:sluice')),state=S.play(g,partial,b.opt).state;
 const replay=X.examine(w,{start:state.node,flags:[...state.flags],time:state.time});
 assert.ok(replay.primary.result.finished&&replay.primary.path.includes('use:sluice'));
 assert.equal(X.examine(w,{start:state.node,flags:[...state.flags],ban:['use:sluice']}).primary.status,'blocked');
 for(const d of x.districts){
   assert.ok(d.audit.savings.before>d.audit.savings.after);
   const after=S.play(d,S.run(d).toEdge(d.audit.savings.unlock)).state;
   assert.ok(S.run(d,{start:after.node,flags:after.flags,strict:true}).unsafe===0);
 }
 const y=area(w,'yard'),open=belongs(y,'drain').find(e=>e.kind==='use');
 const channel=belongs(y,'drain').find(e=>e.need?.includes(open.set[0])&&e.from===open.from);
 const initial=S.initial(y,{start:open.from});
 assert.equal(S.advance(y,initial,channel),null);
 const drained=S.advance(y,initial,open);
 assert.ok(S.advance(y,drained,channel));
 assert.equal(S.advance(y,drained,open),null);
 assert.ok(y.parts.some(p=>p.hide===open.set[0]||p.show===open.set[0]));
 assert.equal(digest(w),baseline,'An experiment must not change the authored world');
 assert.equal(X.examine(w,{limit:1}).primary.status,'unknown');
 const copy=clone(x),d=copy.districts[0],target=d.nodes.a;
 d.parts.push({owner:Object.keys(d.elements)[0],type:'box',p:[target[0],target[1],target[2]-.05],size:[4,4,4],mat:'stone',physics:'solid'});
 assert.throws(()=>C.recheck(scene(w),copy),/movement|replay/);
 const altered=clone(x);
 altered.districts[0].audit.proofs[Object.keys(d.audit.proofs)[0]].path=['invented'];
 assert.throws(()=>C.recheck(scene(w),altered),/movement/);
 return {common:g.audit.shared,distances:g.audit.examples.map(e=>e.distance),shorter:x.districts.map(d=>d.audit.savings.saved)};
}
function failures(){
 const g={nodes:{start:[],hub:[],end:[],inside:[]},initial:[],start:'start',finish:{node:'start',need:['reward']},
   edges:[{id:'go',from:'start',to:'hub'},{id:'home',from:'hub',to:'start'},
      {id:'win',from:'hub',to:'end',set:['reward']},{id:'return',from:'end',to:'hub'},
      {id:'break',from:'hub',to:'inside',set:['collapse']},{id:'exit',from:'inside',to:'hub',not:['collapse']}]};
 const f=S.run(g);
 assert.equal(f.status,'trap');assert.ok(f.path,'An initial solution does not imply safety');
 assert.deepEqual(f.failure.steps,['go','break']);
 assert.equal(S.run(g,{limit:2}).status,'unknown');
 g.edges.push({id:'climb',from:'inside',to:'hub',need:['collapse']});
 assert.equal(S.run(g).status,'pass');
 const plate=(v,name)=>({side:v,path:['y'],nodes:['in',v,'out'],operations:[name],conditions:[]});
 const {contrast}=mod('route-check');
 assert.equal(contrast([plate('a','turn'),plate('c','turn')]).status,'same-method');
 assert.equal(contrast([plate('a','turn'),plate('a','jump')]).status,'same-path');
 const invalid=W.example('cups');
 invalid.exploration={abilities:[{id:'jump2',after:['dash']},{id:'dash',after:['jump2']}]};
 assert.match(R.review(invalid).conflicts[0].why,/Cyclic/);
 invalid.exploration={abilities:[{id:'flight',at:'missing'}]};
 assert.throws(()=>R.review(invalid),/Unknown skill site/);
 invalid.exploration={facts:[{site:'city',traits:['tide'],absent:['tide'],reason:'contradictory'}]};
 assert.throws(()=>R.review(invalid),/Conflicting facts/);
 invalid.exploration={facts:[{site:'city',traits:['tide'],reason:'prior',account:'prior'},
   {site:'city',absent:['tide'],reason:'vow',from:'vow'}]};
 assert.throws(()=>R.review(invalid),/Conflicting facts/);
 invalid.actions=[];invalid.exploration={abilities:[{id:'swim'}]};
 assert.throws(()=>R.review(invalid),/Fixed action list/);
 const fixed=W.example('quarry'),before=digest(fixed),w=world('quarry');
 assert.ok(exp(w).districts.every(d=>d.exception==='authored'));
 assert.ok(exp(w).main.edges.every(e=>!e.id.startsWith('learn:')&&!e.id.startsWith('open:')));
 assert.equal(digest(fixed),before);
 return {trap:f.failure.steps,unknown:'limit',manual:exp(w).summary.exceptions.length};
}
function tide(w){
 const gate=area(w,'port'),facility=area(w,'archive');
 const edges=belongs(gate,'timed-gate'),start=edges.find(q=>q.timer),passage=edges.find(e=>e.within&&e.from===start.from);
 const wait=edges.find(q=>q.kind==='rest'&&q.from===start.from);
 const deadline=S.initial(gate,{start:start.from,time:1,flags:start.set});
 assert.equal(S.explain(passage,deadline),'expired');
 const expired=S.advance(gate,deadline,wait);
 assert.equal(expired.time,0);assert.ok(!expired.flags.has(start.set[0]));
 const again=S.advance(gate,expired,start);assert.ok(S.advance(gate,again,passage));
 const path=X.examine(w,{model:gate.id,start:start.from,goal:passage.to,time:1,flags:start.set,remaining:[passage.id]}).primary;
 assert.equal(path.status,'pass');assert.ok(path.path.includes(start.id));
 assert.equal(path.why.reason,'expired');assert.ok(path.changed);
 assert.equal(path.steps[0].action.seconds,1);
 for(const m of gate.audit.measurements){
   assert.ok((gate.edges.find(x=>x.id===m.id).ticks??1)>=m.seconds,'short clock on '+m.id);
 }
 const exit=gate.edges.find(e=>e.id==='service-exit');
 assert.ok(exit.ticks>6);
 const open=S.initial(gate,{start:exit.from,time:6,flags:[...exit.need,...start.set]});
 const arrival=S.advance(gate,open,exit);
 assert.equal(arrival.time,0);
 assert.ok(!arrival.flags.has(start.set[0]));
 const invalid=clone(gate);
 invalid.edges.find(e=>e.id===exit.id).ticks=1;
 assert.ok(mod('route-check').verify(base(w,gate),invalid).errors.some(e=>e.reason==='countdown'));
 const reset=new X.Controls(w,X.project(w),{field:{flags:open.flags}});
 assert.ok(!reset.flags.has(start.set[0]));
 const v=exercise(w,gate,passage);
 assert.ok(v.ok&&v.margin>.28);
 assert.equal(exercise(w,gate,passage,{delay:100}).reason,'time');
 const e=facility.edges.find(e=>e.kind==='swim'),a=exercise(w,facility,e,{effort:1.1});
 assert.ok(a.ok&&a.air>=1);
 assert.equal(exercise(w,facility,e,{},{air:1}).reason,'air');
 assert.equal(exercise(w,facility,e,{},{volume:null}).reason,'no water');
 assert.equal(X.examine(w,{without:['swim']}).primary.status,'blocked');
 assert.ok(X.examine(w,{without:['dash']}).primary.result.finished,'optional dash');
 // A sign used to intersect the diagonal connecting path here.
 assert.ok(!exp(w).main.audit.errors.length);
 return {wait:path.path,air:a.air,time:v.margin};
}
function height(w){
 const [crane,bay]=exp(w).districts;
 for(const skill of ['jump2','flight']){
   const result=X.examine(w,{without:[skill]});
   assert.equal(result.primary.status,'blocked');assert.equal(result.primary.why.reason,'skill.'+skill);
 }
 assert.ok(exp(w).progression.order.every(x=>x.required));
 for(const group of [crane,bay])for(const stage of group.stages){
   assert.equal(stage.unsafe,0);assert.equal(stage.contrast.status,'distinct');
   if(stage.requiredReady)assert.equal(stage.status,'pass');
 }
 const ride=crane.edges.find(e=>e.kind==='ride');
 const car=ride.car;
 assert.ok(exercise(w,crane,ride,{phase:.1}).ok);
 const phase=car.wait+.02;
 const miss=exercise(w,crane,ride,{phase});
 assert.ok(miss.ok&&miss.platform.missed&&miss.platform.wait>car.wait);
 assert.equal(exercise(w,crane,ride,{phase,noWait:true}).reason,'carrier');
 assert.equal(exercise(w,crane,ride,{},{car:{...car,width:.2}}).reason,'carrier');
 assert.equal(crane.audit.calibration[ride.id].checks,6);
 const fly=bay.edges.find(e=>e.kind==='fly');
 const block=clone(bay),at=fly.via[0];
 block.parts.push({owner:fly.owner,type:'box',p:at,size:[1,1,1.8],mat:'stone',physics:'solid'});
 const before=S.play(bay,route(bay,fly).slice(0,-1)).state;
 assert.equal(M.transfer(M.field(base(w,bay),block),block,fly,before,S.advance(bay,before,fly)).ok,false);
 assert.ok(bay.audit.measurements.some(m=>m.length>0&&m.envelope?.companion),'walk with companion');
 const turn=belongs(bay,'escort').find(e=>e.clear?.includes(bay.escort));
 const escort=M.replay(base(w,bay),bay,route(bay,turn));
 assert.ok(escort.ok&&escort.frames.some(k=>k.action.envelope?.companion&&k.action.length>0));
 assert.ok(!escort.state.flags.has(bay.escort));
 const prisoner=belongs(bay,'escort').find(e=>e.set?.includes(bay.escort));
 assert.equal(S.advance(bay,{...escort.state,node:prisoner.from},prisoner),null,'cannot free the same person twice');
 const roof=bay.discovery.registered.find(r=>r.mode==='roof');
 assert.ok(roof&&roof.prior.length&&roof.route.length>1&&roof.needs.includes('skill.flight'));
 const cfg={start:roof.from,finish:{node:roof.to}};
 const old=M.replay(base(w,bay),bay,roof.prior,cfg),newer=M.replay(base(w,bay),bay,roof.route,cfg);
 assert.ok(old.finished&&newer.finished&&old.distance>newer.distance);
 assert.equal(+((old.distance-newer.distance).toFixed(4)),roof.saving);
 assert.equal(M.replay(base(w,bay),bay,roof.route,{...cfg,without:['flight']}).ok,false);
 assert.equal(M.replay(base(w,bay),bay,roof.route,{...cfg,flags:[...bay.initial,bay.escort]}).ok,false);
 assert.ok(M.replay(base(w,bay),bay,roof.prior,{...cfg,flags:[...bay.initial,bay.escort]}).finished);
 return {missed:miss.platform.wait,companion:turn.id,roof};
}
function access(w){
 const [office,stock,refuge]=exp(w).districts;
 const seal=belongs(office,'compound-key').find(e=>e.need?.length>=2);assert.ok(seal);
 const right=S.initial(office,{start:seal.from,flags:seal.need});
 assert.ok(S.advance(office,right,seal));
 for(const k of seal.need){const invalid=S.initial(office,{start:seal.from,flags:seal.need.filter(a=>a!==k)});assert.ok(!S.advance(office,invalid,seal))}
 const deliver=belongs(stock,'carry').find(e=>e.clear?.includes(stock.cargo)&&e.set?.includes(stock.prefix+'open'));
 const load=M.replay(base(w,stock),stock,route(stock,deliver));
 assert.ok(load.ok&&!load.state.flags.has(stock.cargo));
 assert.ok(load.frames.some(f=>f.action.envelope?.cargo&&f.action.length>0));
 assert.ok(stock.audit.measurements.some(m=>m.length>0&&m.envelope?.cargo));
 const passage=belongs(refuge,'break-link'),cut=passage.find(e=>e.kind==='use');
 const steel=passage.find(e=>e.kind!=='use'&&e.not?.includes(cut.set[0]));
 const alternative=passage.find(e=>e.need?.includes(cut.set[0]));
 const initial=S.initial(refuge,{start:cut.from}),lost=S.advance(refuge,initial,cut);
 assert.ok(S.advance(refuge,initial,steel)&&!S.advance(refuge,lost,steel));
 assert.ok(S.advance(refuge,lost,alternative)&&!S.advance(refuge,lost,cut));
 const returnTrip=S.run(refuge,{start:lost.node,flags:lost.flags,strict:true});
 assert.equal(returnTrip.status,'pass');
 return {credential:seal.need,permanent:cut.set[0],after:returnTrip.states};
}
function succession(w){
 const [steps,court]=exp(w).districts;
 const flip=belongs(court,'time-shift').find(e=>e.flip);
 const state=S.initial(court,{start:flip.from}),one=S.advance(court,state,flip),two=S.advance(court,one,flip);
 assert.ok(one.flags.has(flip.flip[0])&&!two.flags.has(flip.flip[0]));
 const leap=belongs(steps,'reach-chain').find(e=>e.kind==='jump');
 assert.ok(leap.sequence.length>=4&&steps.audit.calibration[leap.id].checks===12);
 const corner=exercise(w,steps,leap,{hz:30,side:.14,early:.055,heading:.017,back:.12});
 assert.ok(corner.ok&&corner.margin>.1);
 assert.equal(exercise(w,steps,leap,{side:5}).ok,false);
 const nodes=court.discovery.registered;
 assert.ok(nodes.length&&court.discovery.protected.length);
 for(const r of nodes){
   assert.ok(r.saving>0);
   const e=court.edges.find(e=>e.id===(r.route?.[0]||r.id));
   assert.ok(e?.found);assert.ok(M.replay(base(w,court),court,route(court,e)).ok);
   const prior=S.initial(court,{start:e.from,flags:[]});
   if(e.need.length)assert.ok(!S.advance(court,prior,e));
 }
 const rejected=court.discovery.protected;
 for(const r of rejected)assert.ok(!nodes.some(t=>t.from===r.from&&t.to===r.to&&t.mode===r.mode&&r.reason==='protected'));
 const hold=rejected.find(r=>r.deferred==='skill.dash2');
 assert.ok(hold?.failure.steps.length&&hold.stage==='jump3');
 const cut=nodes.find(t=>t.from===hold.from&&t.to===hold.to);
 const before=new Set(hold.failure.flags),after=new Set([...before,hold.deferred]);
 const field=M.field(base(w,court),court,before);
 assert.ok(!field.settle(court.nodes[cut.to]),'premature physical landing');
 field.flags=after;
 assert.ok(field.settle(court.nodes[cut.to]));
 const cross=flags=>M.replay(base(w,court),court,cut.route||[cut.id],{start:cut.from,flags,finish:{node:cut.to}});
 assert.ok(!cross(before).ok&&cross(after).finished);
 assert.ok(court.stages.every(q=>q.unsafe===0)&&nodes.some(q=>!q.after));
 return {changes:flip.flip,discovered:nodes.length,rejected:rejected.filter(a=>!a.deferred).length,
    delayed:hold,combinations:leap.sequence.length};
}
function regrade(){
 const story=W.example('cups');story.seed=4747;story.sites[0].height=41;
 const a=clone(story),review=R.review(story);
 assert.deepEqual(story,a);
 assert.equal(review.brief.routes.repair.kind,'extend');
 const w=R.build(R.approve(review));
 assert.equal(w.exploration.summary.status,'pass');
 for(const z of story.sites){
   const changed=review.brief.routes.repair.moved.find(r=>r.site===z.id);
   z.entry=clone(changed?.before||w.layout[z.id].center);
   assert.equal(w.layout[z.id].center[2],z.height);
 }
 const fixed=clone(story),failure=R.review(story);
 assert.equal(failure.conflicts[0].site,'channel');assert.ok(failure.preview.preview);
 assert.throws(()=>R.approve(failure),/Resolve conflict/);
 assert.deepEqual(story,fixed);
 assert.deepEqual(failure.source.sites.map(z=>z.entry),fixed.sites.map(z=>z.entry));
 return {automatic:review.brief.routes.repair.moved,pinned:failure.conflicts[0]};
}
function course(){
 const s=W.example('cups');
 s.exploration={abilities:P.skills.map(id=>({id,required:true}))};
 const p=R.review(s);assert.deepEqual(p.conflicts,[]);
 const w=R.build(R.approve(p));R.checkWorld(w);
 const x=exp(w),order=x.progression.order;
 assert.equal(order.length,9);assert.equal(x.main.audit.unsafe,0);
 for(const a of order){
   for(const k of a.after)assert.ok(order.find(o=>o.id===k).order<a.order);
   assert.ok(x.main.audit.path.includes('learn:'+a.id));
 }
 const skills=new Set();
 for(const item of x.main.audit.path){
   const e=x.main.edges.find(t=>t.id===item);
   if(e.kind==='visit')for(const goal of area(w,e.district).training)assert.ok(skills.has(goal.id));
   if(e.skill)skills.add(e.skill);
 }
 const result=X.examine(w);
 assert.equal(result.primary.status,'pass');assert.ok(result.primary.result.finished);
 return {order:order.map(k=>k.id),global:x.summary.worldStates,local:x.summary.localStates};
}
function test(){
 return {reference:choices(world('cups')),failures:failures(),tidal:tide(world('tidal')),
    heights:height(world('heights')),charter:access(world('charter')),breach:succession(world('breach')),repair:regrade(),abilities:course()};
}
if(require.main===module)console.log(JSON.stringify(test(),null,2));
module.exports={test,choices,failures,tide,height,access,succession,course};
