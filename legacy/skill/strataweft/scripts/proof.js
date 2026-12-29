/* Read-only comparison. All distances in H. No dependency on the viewer. */
const Proof=(()=>{
'use strict';
const node=typeof module!=='undefined'&&module.exports;
const S=node?require('./spatial.js'):Spatial,L=node?require('./land.js')(S):Land;
const values=Object.values,entries=Object.entries,round=x=>Math.round(x*100)/100;
// Reconstruct wall gaps from wall pieces and compare them to physical port widths.
function envelope(g){
 const result=[];
 for(const b of values(g.spaces)){
  if(!b.level)continue;
  for(const axis of [0,1])for(const sign of [-1,1]){
   const j=1-axis,wall=b.p[axis]+b.s[axis]*sign/2;
   const cuts=values(g.ports).filter(p=>p.host===b.id&&p.sign===sign&&p.axis===axis);
   const pieces=values(g.parts).filter(q=>q.owner===b.id&&q.role==='wall'&&q.axis===axis&&q.sign===sign&&
      Math.abs(q.p[axis]-wall)<.2&&Math.abs(q.p[2]-b.p[2])<.2&&q.s[2]>=1);
   const intervals=[...pieces.map(p=>[p.p[j]-p.s[j]/2,p.p[j]+p.s[j]/2]),
    ...cuts.map(p=>[p.p[j]-p.width/2,p.p[j]+p.width/2])].sort((a,b)=>a[0]-b[0]);
   let at=b.p[j]-b.s[j]/2;
   for(const [lo,hi] of intervals.concat([[b.p[j]+b.s[j]/2,Infinity]])){
    if(lo-at>=.38)result.push({room:b.id,width:round(lo-at),p:axis?[round((lo+at)/2),wall,b.p[2]]:[wall,round((lo+at)/2),b.p[2]]});
    at=Math.max(at,hi);
   }
  }
 }
 return result;
}
// Flood sample exterior support independently of connection edges. Upper and lower
// surfaces are queried separately. Finite sample failures are inconclusive.
function basin(g,d,limit=35000){
 const t=g.land,s=S.context(d,g,[d.design.crossing.over]),start=g.spaces[t.under.source].p;
 const q=[start],seen=new Set(),dest=t.under.below;
 let low=Infinity,hit=false;
 for(let i=0;i<q.length&&i<limit;i++){
  const p=q[i];low=Math.min(low,p[2]);
  if(S.dist(p,dest)<.76&&Math.abs(p[2]-dest[2])<.5){hit=true;break}
  for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){
   const x=p[0]+dx,y=p[1]+dy,key=x+','+y;
   if(seen.has(key))continue;
   const at=s.surface([x,y]);
   if(!at){seen.add(key);continue}
   if(Math.abs(at.p[2]-p[2])>.53)continue;
   const mid=s.surface([x-dx/2,y-dy/2]);if(!mid||Math.abs(mid.p[2]-p[2])>.31)continue;
   q.push(at.p);seen.add(key);
  }
 }
 return {status:hit?'pass':'unverified',samples:seen.size,low:round(low),limit};
}
function geometry(d,g,mesh){
 const rows=[],r=d.records,c=d.design;
 const add=(id,check,want,observed,ok,source='',rule='')=>rows.push({id,check,source,rule,want,observed,status:ok==null?'unverified':ok?'pass':'defect'});
 for(const a of g.problems)add(a.id,'generation','resolved',a.reason||a.code||a,false);
 for(const [id,s] of entries(g.spaces))if(s.path){
  const rise=round(s.path[0][2]-s.path.at(-1)[2]),intent=c?.zones[s.zone],target=intent?.slope??(r[id].grade==='steps'?'> 0':0);
  const count=s.stairs?.reduce((a,b)=>a+b,0)||0;
  const ok=(target==='> 0'?rise>0:target===rise)&&(!rise||count>0&&s.stairs.every((v,i)=>v>=Math.abs(s.path[i][2]-s.path[i+1][2])/.19));
  add(id,'sampleStreet',target,rise,ok, r[id].grade,'ground.rest');
  if(intent){
   add(id,'treadCount',rise?'≥ 1':0,count,rise?count>0:count===0,r[id].decision);
   add(id,'widthH',intent.width,s.s[0],intent.width===s.s[0],'street.widthH');
   if(count){
    let covered=0;
    for(let i=1;i<s.path.length;i++){
     const a=s.path[i-1],b=s.path[i],n=s.stairs[i-1],length=S.dist(a,b);
     for(let j=0;j<n;j++)for(const offset of [-.4,0,.4]){
      const p=S.lerp(a,b,(j+.5)/n),m=offset*s.s[0]/length;
      const surface=L.sample(g.land,p[0]+m*(b[1]-a[1]),p[1]+m*(a[0]-b[0]));
      if(surface&&surface.p[2]>p[2]+.04)covered++;
     }
    }
    add(id,'buriedTread',0,covered,covered===0,'land.heights');
   }
  }
 }
 for(const [id,e] of entries(g.edges)){
  if(e.mode!=='walk')continue;
  for(const k of e.ends){
   const p=g.ports[k],b=g.spaces[p.host];if(!b.level)continue;
   const walls=values(g.parts).filter(a=>a.owner===b.id&&a.role==='wall'&&a.axis===p.axis&&a.sign===p.sign);
   const y=1-p.axis,q=p.p[y],lo=b.p[y]-b.s[y]/2,hi=b.p[y]+b.s[y]/2;
   const left=Math.max(lo,...walls.filter(a=>a.p[y]<q).map(a=>a.p[y]+a.s[y]/2));
   const right=Math.min(hi,...walls.filter(a=>a.p[y]>=q).map(a=>a.p[y]-a.s[y]/2));
   add(id,'portal',p.width,round(right-left),Math.abs(right-left-p.width)<.02&&p.width>=.5&&e.width===r[id].widthH,k);
  }
  if(c&&r[id].requires.length){
   const barrier=g.barriers[id],controls=r[id].requires.map(k=>'action:'+e.zone+'.'+k);
   const closed=barrier?.gates.length===2&&barrier.gates.every((a,i)=>{
    const p=g.ports[e.ends[i]];
    return a.width>=p.width&&a.height>=1&&a.axis===p.axis&&S.dist(a.p,p.p)<.01&&Math.abs(a.p[2]-p.p[2])<.01;
   });
   add(id,'physicalGate',controls,closed?barrier.controls:[e.a,id,e.b],closed===true&&JSON.stringify(barrier.controls)===JSON.stringify(controls)&&
    e.requires.join()===r[id].requires.join(),e.ends.join(' → '),'return.release');
  }
 }
 for(const [id,o] of entries(g.items)){
  const s=g.spaces[o.owner]||g.parts[o.owner],pl=r[o.placement];
  const height=s?.path?L.closest(o.p,s.path).p[2]:s?.p[2];
  const ok=s&&o.variant===r[id].variant&&(s.path?L.closest(o.p,s.path).d<=s.s[0]/2:S.inside(s,o.p))&&Math.abs(o.p[2]-height-pl.offsetH[2])<.03;
  add(id,'support',s?.id,o.p.map(round),!!ok,o.placement);
  if(d.knowledge){
   const src=r[id].origin,site=d.world.sites[src.site],original=r[r[id].original]?.values;
   const consistent=site&&src.era===site.era&&src.year===site.year&&src.culture===(site.builder??null)&&
    o.zone===r[id].zone&&original&&Object.entries(r[o.variant].properties).every(([k,v])=>k==='unknownType'||original[k]===v);
   add(id,'provenance',site?.era+' · '+site?.year,src.era+' · '+src.year,!!consistent,src.site);
  }
  if(mesh){
   const draw=mesh.find(m=>m.id===id&&m.tris.length);
   if(d.knowledge){
    const actual=draw?.appearance,expected={...r[o.variant].properties,...r[id].local};
    const door=expected.parts?.door?.material,core=actual&&actual.source===r[id].variant&&actual.era===r[id].origin.era&&
     actual.condition===expected.condition&&actual.finish===expected.finish&&(actual.visualOverride||actual.material===expected.material);
    add(id,'appearance',expected.material,actual?.material,!!core,actual?.visualOverride?'visual-profile':r[id].variant);
    if(door&&r[o.variant].typeRef==='type:cabinet')
     add(id,'repair',door,actual?.door,actual?.door===door,r[id].variant);
   }
   add(id,'silhouette',o.variant,draw?draw.hi.map(round):null,!!draw&&draw.lo[2]<=o.p[2]+.18&&draw.hi[2]>o.p[2]&&[0,1].every(i=>draw.lo[i]<=o.p[i]&&draw.hi[i]>=o.p[i]),o.variant);
  }
 }
 if(!c)return rows;
 for(const [id,delta] of entries(c.terraces||{})){
  const height=round(g.spaces[id].p[2]-r[id].originH[2]);
  add(id,'terrace',delta,height,Math.abs(delta-height)<.01,r[id].zone);
 }
 const ctx=S.context(d,g);
 for(const opening of envelope(g))add(opening.room,'unplannedOpening','wall',opening.p,false,opening.room);
 for(const e of values(g.edges))if(e.mode==='walk'){
  const first=e.path[0],last=e.path.at(-1);
  add(e.id,'landing', [g.spaces[e.a].p[2],g.spaces[e.b].p[2]],[first[2],last[2]],
   Math.abs(first[2]-g.spaces[e.a].p[2])<.01&&Math.abs(last[2]-g.spaces[e.b].p[2])<.01&&
   e.segments.every((id,i)=>{const a=g.parts[id];return a&&S.dist(a.from,e.path[i])<.01&&S.dist(a.to,e.path[i+1])<.01&&Math.abs(a.from[2]-e.path[i][2])<.01&&Math.abs(a.to[2]-e.path[i+1][2])<.01}),e.a);
 }
 for(const [z,a] of entries(c.zones)){
  const id='zone:'+z,f=g.land.features.filter(v=>v.id===id&&v.role!=='shaft');
  const shapes=mesh?.filter(m=>m.id===id&&m.layer==='landmark');
  const built=f.length===2&&f.every(t=>t.role===a.role&&t.height>3&&t.cup===a.paired);
  const visual=shapes?.length===f.length&&f.every((q,i)=>shapes[i].hi[2]-q.p[2]>=q.height*.88);
  add(id,'measureLandmark',a.role,f.map(o=>o.role),built&&(!mesh||visual),a.patron,a.form);
  const eye=g.spaces['court:'+z].p;
  const seen=f.filter(o=>![...g.land.features,...g.land.objects].some(b=>b!==o&&b.opaque&&b.p[2]+b.height>eye[2]+.94&&S.near(b.p,eye,o.p).d<b.solid));
  add(id,'courtSight',2,seen.length,seen.length===2,'court:'+z,'look.beacon');
 }
 for(const [k,b] of entries(c.bindings)){
  const id='point:'+k,m=g.markers[id],item=g.items[b.carrier],obj=r[b.carrier];
  const attached=!b.carrier||item&&item.owner===m.owner&&S.dist(item.p,m.p)<Math.hypot(...item.s.slice(0,2))*.6&&m.carrier===b.carrier&&
   (!b.part||m.part===b.part&&obj.local.parts[b.part]&&Math.abs(m.p[2]-item.p[2])<=item.s[2]);
  add(id,'carrierAndGate',b.host,m.owner,!!attached&&m.mark===b.mark&&m.owner===b.host&&r[id].parent===b.host&&m.requires.join()===b.requires.join(),b.carrier||b.host,'layer.echo');
 }
 for(const [id,o] of entries({...g.markers,...g.finds})){
  const s=g.spaces[o.owner],p=o.approach||o.p;
  const req=c.finds[id]||c.bindings[id.slice(6)];
  if(!req)continue;
  const inPlace=!!s&&S.inside(s,p,-.18)&&S.inside(s,o.p)&&Math.abs(p[2]-s.p[2])<.02&&S.dist(p,o.p)<=1.55;
  const gate=o.requires.join()===req.requires.join()&&(!req.requires.length||!ctx.available(id));
  const aid=o.kind!=='chests'||(g.items[o.carrier]?.owner===o.owner&&S.dist(g.items[o.carrier].p,o.p)<.05);
  const sight=!values(g.items).some(a=>a.owner===o.owner&&a.id!==o.carrier&&a.s[2]>.6&&L.closest(a.p,[p,o.p]).d<Math.min(...a.s.slice(0,2))/2);
  add(id,'reachObject',req.room||req.host,p.map(round),inPlace&&gate&&aid&&sight&&o.owner===(req.room||req.host),o.owner,o.rule);
 }
 for(const [id,f] of entries(c.finds))if(!g.finds[id])add(id,'reachObject',f.room,null,false);
 for(const o of c.obligations){
  if(o.check!=='twoRoutes'&&!rows.some(a=>a.id===o.target&&a.check===o.check))add(o.target,'missing',o.check,null,false,o.source,o.rule);
 }
 if(c.crossing){
  const U=g.land.under,e=g.edges[c.crossing.over],point=ctx.surface(U.below),deck=L.closest(U.below,e.path);
  const clearance=point?round(deck.p[2]-point.p[2]-.62):0;
  add(e.id,'twoRoutes','> 1 H',clearance,clearance>1&&deck.d<.1&&g.ports[g.side]?.host===c.crossing.entry&&e.b!==c.crossing.entry,U.gate,'house.cross');
 }
 if(c.goal){
  const control=g.finds[c.goal.control],flood=values(r).find(q=>q.event===c.goal.event&&q.template==='effect.flood');
  add(c.goal.control,'goal',c.goal.event,control?.requires,r['world:root'].completion===c.goal.control&&!!control&&control.requires.length>0&&!ctx.won()&&!ctx.available(control.id)&&
    (!flood||flood.controls.every(k=>control.requires.includes(k))&&flood.rooms.includes(control.owner)),c.goal.event,'water.open');
 }
 return rows;
}

// Leaf inventory is independent of the checks. Unknown fields never count as measured.
function inventory(d,rows){
 const facts=[],counts={},known=new Set(('schema source integrity catalog profile extensions counts checks notices records design world '+
 'knowledge climate version zones era eras place places culture cultures event events sites decision decisions region regions layers name start end title premise myth language goal required initial open laws next heritage objects routes links movement quests flags planning site year after cause actors effects builder use trace terrain x y z motive zone value values rule rules method extent shape derived frontH completion terraces binding craft finish clearance density lighting ritual seating storage route grid ground court display bayWidth openings streetWidth bays source target targets kind role origin precision template frame parent layers name description label widthH sizeH heightH floorH originH offsetH standH host facing grade material surface roof profile facade exterior interior access symbol structure pathH history at original local parts part appearance condition components status decision authored variant sample properties typeRef fallback instance anchor xyz stand approach level place slot pattern planSource cue parent depth evidence form match a b both via sets clears unless moves optional blocks requires needs effects source precedents connection point door name parent event rooms links obstacle controls technique condition proposal seed story bindings goal crossing finds obligations issues motion library approved proposals belief truth factDigest sponsor patron paired width work slope land archaeology hint mark carrier room reward why control reason entry over field expected check version sources when effect reject mode').split(' '));
 const measurement={grade:'sampleStreet',widthH:'widthH',slope:'sampleStreet',role:'measureLandmark',paired:'measureLandmark',carrier:'carrierAndGate',control:'goal',variant:'support',requires:'physicalGate',offsetH:'support',standH:'reachObject'};
 const byId=new Map();
 for(const row of rows){
  if(!byId.has(row.id))byId.set(row.id,[]);
  byId.get(row.id).push(row);
 }
 function visit(v,path,id,leaf,role){
  const object=v&&typeof v==='object',list=object?entries(v):[];
  if(list.length){
   for(const [k,x] of list){
    const owner=path==='records'||path==='design.finds'?k:path==='world.zones'||path==='design.zones'?'zone:'+k:
     path==='world.objects'||path==='design.bindings'?'point:'+k:path==='design.terraces'?k:
     path==='design.goal'?d.design.goal.control:path==='design.obligations'?x.target:id;
    visit(x,path?path+'.'+k:k,owner,k,Array.isArray(v)?role:k);
   }
   return;
  }
  let status='unverified',consumer='review';

  if(/(^|\.)empty\./.test(path))status='intentional';
  else if(v==null||v===''||object)status='empty';
  else if(/\.proposals\.|\.proposal$|\.improve$/.test(path))status='proposal';
  else if(/\.(name|text|label|hint|reason|motive|why|cause|trace|title|use|belief|truth|premise|myth|description|cue|reward|effect|work|survival|task|purpose)$/.test(path)){status='text';consumer='cards'}
  else if((!path.includes('.')&&!known.has(leaf))||(/^records\.[^.]+(\.[^.]+)?\.[^.]+$/.test(path)&&!known.has(leaf)&&!/^\d+$/.test(leaf)))status='unsupported';
  else if(path.startsWith('counts.')||leaf==='integrity'||leaf==='factDigest'){status='derived';consumer='scene'}
  else if(path.startsWith('knowledge.climate.')){status='applied';consumer='terrain'}
  else if(path.startsWith('knowledge.roles.')){status='catalog';consumer='spatial'}
  else if(path.startsWith('knowledge.')){status='provenance';consumer='knowledge'}
  else if(path.startsWith('design.rules.')||path.startsWith('design.sources.')){status='catalog';consumer='design'}
  else if(path.startsWith('records.')&&['grade','sizeH','widthH','variant','originH','offsetH','facing','typeRef','pathH','material','standH','requires','needs'].includes(role)){status='applied';consumer='spatial'}
  else if(path.startsWith('design.')&&['role','slope','paired','width','requires','control','carrier','part','entry','over','seed'].includes(role)){status='applied';consumer='land'}
  else if(path.startsWith('world.')||path.startsWith('profile.'))consumer='source';

  const type=id.split(':')[0];
  const target=type==='placement'?d.records[id].instance:role==='slope'?'street:'+id.slice(5):id;
  const semantic=type==='instance'&&path.startsWith('records.')&&(
   path.includes('.origin.')||['original','zone'].includes(leaf)?'provenance':
   path.includes('.local.parts.door.material')?'repair':path.includes('.local.condition')?'appearance':null);
  const verdict=(byId.get(target)||[]).find(q=>q.check===(semantic||measurement[role]));
  if(status==='unverified'){
   if(path.startsWith('records.')&&type==='decision'){status='provenance';consumer='inheritance'}
   else if(path.startsWith('catalog.')||type==='type'){status='catalog';consumer='registry'}
   else if(path.startsWith('checks.')){status='derived';consumer='validation'}
   else if(path.startsWith('profile.')){status='authored';consumer='scene'}
   else if(path.startsWith('world.')){status='authored';consumer='world'}
   else if(path.startsWith('design.obligations.')){status='contract';consumer='proof'}
   else if(type==='port'||type==='placement'||type==='room'||type==='connection')consumer='spatial';
   else if(path.startsWith('records.'))consumer='registry';
  }
  if(verdict&&status!=='unsupported')status=verdict.status;
  if(typeof v==='string'&&['decision','parent','host','instance','typeRef','variant','a','b','connection'].includes(leaf)&&path.startsWith('records.')&&v.includes(':')){
   status=Object.hasOwn(d.records,v)?'pass':'missing';consumer='registry';
  }
  if(path.startsWith('design.')&&!path.slice(7).includes('.')&&!known.has(leaf))status='unsupported';
  if(path.startsWith('world.')&&path.split('.').length===2&&!known.has(leaf))status='unsupported';
  if(leaf==='fallback'&&v===false)status='not-needed';
  if(leaf==='carrier'&&!v&&path.startsWith('design.finds'))status='not-needed';
  counts[status]=(counts[status]||0)+1;
  facts.push({path,id,status,consumer,observed:v,...(verdict?{source:verdict.source,expected:verdict.want,result:verdict.observed,check:verdict.check}:{}),
   ...(status==='not-needed'?{reason:leaf==='fallback'?'catalog match':'no separate carrier'}:{})});
 }
 visit(d,'','world:root','','');return {facts,counts};
}
function walker(S,d,g,game,blocked=''){
 let loc=game.safe(g.zones[d.world.start].entry),length=0;
 const trace=[loc.id],events=[];
 function to(q){
  if(!q)throw Error('no target');
  for(let i=0;i<3500;i++){
   const n=S.dist(loc.p,q);if(n<.071)return;
   const step=Math.min(.135,n);
   const next=game.move(loc,(q[0]-loc.p[0])*step/n,(q[1]-loc.p[1])*step/n);
   if(next.id===blocked||!next.id)throw Error('blocked '+blocked);
   const a=S.dist(next.p,loc.p);
   if(a<.0001)throw Error('stuck '+loc.id+' at '+loc.p+' to '+q);
   if(next.id!==loc.id)trace.push(next.id);
   length+=a;loc=next;
  }
  throw Error('limit '+loc.id+' to '+q);
 }
 function edge(id){
  const e=g.edges['connection:'+id],back=loc.id===e.b;
  if(!back&&loc.id!==e.a)throw Error('wrong end '+id+' '+loc.id);
  if(!game.open(e.id,back))throw Error('locked '+id);
  for(const p of back?e.path.slice().reverse():e.path)to(p);
  const dest=back?e.a:e.b;to(g.spaces[dest].p);
  if(dest!==loc.id)throw Error('miss '+dest);
 }
 function outside(back=false){
  if(blocked===g.side)throw Error('closed');
  const t=g.land.trail;
  if(back)for(const q of [...t].reverse())to(q);
  else {for(const q of t)to(q);to(g.spaces[g.land.under.destination].p)}
 }
 function act(id){
  const o=g.markers[id]||g.finds[id],mouth=Object.values(g.finds).find(a=>a.owner===o.owner&&a.kind==='secret_walls'&&o.kind==='chests');
  if(mouth)to(mouth.approach);
  to(o.approach||o.p);
  if(!game.use(loc,id))throw Error('cannot use '+id+' at '+loc.id);
  events.push(id);if(mouth)to(mouth.approach);to(g.spaces[o.owner].p);
 }
 return {edge,outside,to,act,trace,events,get loc(){return loc},get length(){return length}};
}
function mission(S,d,g,below=false){
 const shut=below?d.design.crossing.over:g.side;
 const game=S.context(d,g,[shut]),x=walker(S,d,g,game,shut);
 const {edge,act,outside}=x;
 if(below){edge('city.__entrance');outside()}
 else{
  edge('city.entry_heart');edge('city.heart_turn');
  act('point:city_trace');act('action:city.unbar');edge('city.turn_out');
  edge('city.comparison');edge('city.witness');act('find:seam');act('find:chest');
  edge('city.witness');edge('city.comparison');edge('world.bridge');edge('yard.spur_entry');
 }
 act('action:yard.sluice');edge('yard.turn_spur');edge('yard.spill');
 if(!below)act('point:yard_trace');
 act('find:valve');edge('yard.spill');edge('yard.turn_spur');
 if(below){outside(true);edge('city.__entrance')}
 else {edge('yard.spur_entry');edge('world.bridge');edge('city.turn_out');edge('city.back')}
 return {closed:shut,trace:x.trace,events:x.events,length:round(x.length),won:game.won()};
}
function compareControl(d,g,next){
 const rows=[];
 for(const [key,intent] of entries(next.design.bindings)){
  const id='point:'+key,current=g.markers[id];
  if(current&&current.owner!==intent.host)rows.push({id,check:'carrierAndGate',want:intent.host,observed:current.owner,status:'defect',source:'1.6'});
 }
 if(next.design.goal&&!d.records['world:root'].completion)rows.push({id:'world:root',check:'goal',want:next.design.goal.reason,observed:d.records['world:root'].goal,status:'defect',source:'1.6'});
 return rows;
}
function report(d,g,mesh){
 const rows=geometry(d,g,mesh),index=inventory(d,rows);
 return {rows,errors:rows.filter(r=>r.status==='defect'),...index};
}
return {geometry,inventory,report,walker,mission,basin,envelope,compareControl};
})();
if(typeof module!=='undefined'&&module.exports){
 module.exports=Proof;
 if(require.main===module){
  const S=require('./spatial.js'),d=JSON.parse(require('fs').readFileSync(process.argv[2],'utf8').replace(/^\uFEFF/,'')),g=S.compile(d);
  const report=Proof.report(d,g);
  if(!process.argv.includes('--fields'))delete report.facts;
  if(d.design?.crossing)report.basin=Proof.basin(g,d);
  if(d.design?.finds['find:valve']&&g.edges['connection:city.back'])report.runs=[false,true].map(b=>Proof.mission(S,d,g,b));
  console.log(JSON.stringify(report,null,2));if(report.errors.length||report.runs?.some(r=>!r.won))process.exitCode=1;
 }
}
