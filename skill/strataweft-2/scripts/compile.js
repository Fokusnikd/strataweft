'use strict';
const {check,move,round,vec,clone,kind,digest,VERSION}=require('./core');
const {Space}=require('./space');
const {library}=require('./library');
const {checkStory,stateAt,latest}=require('./contract');
const {survey,programme,settle}=require('./land');
const {connect}=require('./crossing');
const {divide}=require('./saddle');
const {assemble}=require('./building');
const {traceFabric,descent}=require('./layers');
const {furnish,mechanisms}=require('./objects');
const {town,dressPortal}=require('./heritage');
function hydraulics(B,s,db,i,states){
  const m=s.machine;
  if(!m||db.order[m.from]>i)return;
  const r=states[m.site],out=states[m.out];
  if(!r||!out)return;
  const skills=latest(m.skills,i,db.order);
  const supply=r.values.flow==='running',k=m.site;
  const anchor=B.anchors.get(k+'.heart')||B.locate(k,'door');
  const p=move(anchor.p,anchor.w?anchor.w*.31:-1.57,anchor.d?-anchor.d*.27:-.28);
  const id=B.entity('machine:'+m.id,'machine',m.name,anchor.owner,p,{origin:m.from,creator:m.owner,
    properties:{skills,source:m.source,intake:m.intake,outlet:m.outlet},why:'Тяжёлый собственный корпус пережил смену пользователей.',confidence:'fact'});
  B.drum(id,p,.76,.59,1.24,'iron',10,{physics:'solid'});
  for(const z of [.1,.83,1.23])B.drum(id,move(p,0,0,z),.78,.74,.11,'brass',10);
  B.detail(id,move(p,0,.24,1.31),'wheel',[.92,.18,.91],'copper');
  const endpoint=B.locate(m.out,'square');
  const f=move(endpoint.p,2.57,.26);
  const pipe=B.entity('outlet:'+m.id,'basin','Нижний выпуск',endpoint.owner,f,
    {why:r.log.find(x=>x.applied.flow)?.reason,properties:{flow:r.values.flow},connects:[id]});
  B.drum(pipe,f,1.14,1.24,.42,'stone',12,{physics:'solid'});
  B.drum(pipe,move(f,0,0,.42),.96,.96,.025,'silt',12);
  B.drum(pipe,move(f,0,-.22,.42),.24,.19,1.21,'bronze');
  if(supply){
    B.drum(pipe,move(f,0,0,.45),1.04,1.04,.1,'water',12);
    B.drum(pipe,move(f,0,-.18,.54),.28,.077,1.15,'foam',7);
  }
  const q=B.s.sites.find(z=>z.id===k),wall=q.entry[0]+q.programme.w*.5;
  const top=vec([q.bounds[2]-5.4,q.entry[1]-q.programme.d*.74,m.source]);
  const source=B.entity('spring:'+m.id,'basin','Верхний источник','zone:'+k,top,
    {origin:m.from,creator:m.owner,connects:[id,pipe],properties:{head:round(m.source-m.outlet),intake:m.intake,connected:m.connected},
     why:'Над входом в мастерскую стоит накопитель. Уровень воды выше машины и выпуска. Отключение линии не стирает источник.'});
  const h=m.source-q.entry[2];
  if(h>.25){
    B.drum(source,move(top,0,0,-h),2.31,1.93,h-.12,'stone',10,{physics:'solid'});
    B.drum(source,move(top,0,0,-.16),2.26,2.26,.21,'pale',10,{physics:'solid'});
    B.drum(source,move(top,0,0,.055),1.91,1.91,.061,'water',10);
    const joint=move(top,-.48,2.04,-.19),end=vec([wall+.06,joint[1],m.intake+1.82]);
    if(Math.abs(end[0]-joint[0])>1){
      B.run(source,joint,end,.56,.41,'copper',{physics:'solid'});
      B.run(source,move(joint,0,0,.02),move(end,0,0,.02),.29,.047,'iron');
      B.drum(source,move(joint,0,0,-.4),.35,.35,.97,'iron',8);
      B.detail(source,move(joint,0,.22,.42),'wheel',[.99,.22,.98],'brass');
    }
  }else B.alert(source,'Отметка истока ниже основания. Трасса подземной подводки неизвестна.','source');
  B.s.hydraulics={id,pipe,reservoir:source,source:m.source,intake:m.intake,outlet:m.outlet,skills,supply};
  B.focus(source,'Источник и распределитель',move(top,-4,0,-1),-.53,-.91,32);
}
function snapshot(s,db,layout,i,L=library()){
  const phase=s.phases[i],B=new Space(s,phase,i),states=Object.create(null),buildings=Object.create(null);
  for(const z of s.sites){
    const r=stateAt(s,db,z,i,L);
    if(!r){
      require('./land').terrain(B,layout[z.id],z,true);
      continue;
    }
    const q=layout[z.id],ctx=settle(B,r,q);
    states[z.id]=r;
    const b=buildings[z.id]=assemble(B,r,q,ctx,s.language);
    if(['braced','under'].includes(r.values.remnant))check(b.portals?.deep,z.id,
      'Выбранное сооружение не оставляет входа к нижнему ярусу',['Назначить соседний крытый корпус','Зафиксировать засыпку без доступа','Освободить заднюю стену']);
    if(r.values.desk)check(B.s.entities['class:'+z.id],z.id,'Для режима допуска требуется рабочее помещение с преддверием',['Выбрать мастерскую form.waterwheel','Сменить режим права на ремонт']);
    require('./setting').cutting(B,r,q,b);
    traceFabric(B,r,q,b);
    dressPortal(B,r,q,b);
    town(B,r,q,b);
    require('./facilities').provide(B,r,q,s.language);
    for(const kind of ['lower','deep'])if(b.portals?.[kind])descent(B,r,q,b,b.portals[kind],kind==='lower',L);
  }
  for(let n=1;n<s.sites.length;n++){
    const a=s.sites[n-1],b=s.sites[n];
    divide(B,layout[a.id],layout[b.id],a,b,s.links||[]);
  }
  for(const link of s.links||[]){
    if(db.order[link.from]>i||link.until&&db.order[link.until]<=i)continue;
    let a=layout[link.a],b=layout[link.b];
    if(!states[a.id]||!states[b.id])continue;
    if(a.center[0]>b.center[0])[a,b]=[b,a];
    const {spans,rim}=require('./rim'),skipped=spans(a,b,layout);
    if(skipped.length)rim(B,a,b,skipped,link);
    else connect(B,a,b,states[a.id],link);
  }
  require('./wayfinding').wayfinding(B,states,layout,L);
  for(const z of s.sites)if(z.cave&&states[z.id])require('./cave').cave(B,layout[z.id],s.language);
  for(const [k,r] of Object.entries(states))require('./setting').overlook(B,r,layout[k]);
  furnish(B,s,db,i);
  for(const [k,r] of Object.entries(states))mechanisms(B,r,buildings[k],L);
  hydraulics(B,s,db,i,states);
  require('./marks').place(B,states,L,s.language);
  require('./fittings').fill(B,states,L,s.language);
  require('./inheritance').objects(B.s,states);
  require('./effects').report(B,states,L);
  require('./programme').measure(B,states);
  require('./ledger').record(B,states,L,s);
  B.s.start=s.player.start+'.square';
  B.s.accounts=(s.accounts||[]).filter(a=>!a.from||db.order[a.from]<=i);
  B.s.player=s.player;
  return B.done();
}
function compile(s,L=library(),placement=null,{previewOnly=false}={}){
  if(s.exploration&&!s.exploration.generated)s=require('./intent').complete(s,L).source;
  if(s.meaning&&s.sites.some(z=>z.history.some(h=>!h.reading))||(s.journey||s.knowledge||s.charters)&&(s.links===undefined||s.actions===undefined||s.knowledge&&s.sites.some(z=>z.history.some(h=>h.use==='stewardship'&&!h.skillRecord))||s.charters?.some(c=>!s.sites.some(z=>z.history.some(h=>h.mandate===c.id)))))s=require('./intent').complete(s,L).source;
  const db=checkStory(s,L),obligations=require('./obligations');
  obligations.validatePurpose(s);
  const layout=survey(s,db,L,placement?.centers);
  const snapshots=s.phases.map((phase,i)=>{
    const past=placement?.history[phase.id];
    if(s.meaning&&i+1<s.phases.length){
      // Survey just what exists in this period. A future service pier or
      // a wider rebuilding must not displace the earlier physical scene.
      const sites=s.sites.map(z=>({...z,history:z.history.filter(h=>db.order[h.from]<=i)})).filter(z=>z.history.length);
      const ids=new Set(sites.map(z=>z.id));
      const live={...s,sites,links:s.links.filter(t=>db.order[t.from]<=i&&ids.has(t.a)&&ids.has(t.b))};
      const local=survey(live,db,L);
      return snapshot(live,db,local,i,L);
    }
    return snapshot(s,db,past?clone(past):layout,i,L);
  });
  if(s.meaning)require('./inheritance').preserve(snapshots);
  const first=new Map();
  for(const scene of snapshots)for(const e of Object.values(scene.entities)){
    if(!first.has(e.id))first.set(e.id,scene.phase.id);
    e.firstSeen=first.get(e.id);
  }
  const last=snapshots.at(-1);check(last.nodes[last.start],'player.start','Нет стартовой площадки / No start');
  const walks=[];
  for(const trial of s.mission?.trials||[]){
    const {Walk}=require('./proof');
    check(last.links.some(l=>l.id===trial.closed),trial.closed,'Переход для отключения не найден');
    const visit=new Walk(last,['close:'+trial.closed]);
    for(const id of trial.actions)visit.act(id);
    const rec=obligations.finish(visit,s.mission);
    obligations.essentials(last,s.mission,['close:'+trial.closed]);
    if(trial.path)check(trial.path.every(id=>rec.touched.includes(id)&&rec.steps.filter(e=>e.link===id).length>=(s.mission.return===false?1:2)),trial.name,'Не пройдено звено маршрута');
    check(!rec.touched.includes(trial.closed)&&rec.touched.includes(trial.via)&&rec.steps.filter(e=>e.link===trial.via).length>=(s.mission.return===false?1:2),trial.name,
      'Нужна физически независимая дорога туда и обратно / Independent route missing');
    walks.push({...rec,name:trial.name,closed:trial.closed,via:trial.via});
  }
  if(s.mission&&!walks.length){
    const trip=obligations.essentials(last,s.mission);
    walks.push({...trip,name:s.mission.name,closed:null,via:null});
  }
  for(const q of Object.values(layout))delete q.terrain;
  const contribution=require('./contribution').survey(snapshots,L);
  if(s.meaning){
    const ledger=require('./ledger');
    contribution.meaning=ledger.report({snapshots});
    for(const [i,row] of contribution.periods.entries())row.meaning=ledger.report({snapshots:[snapshots[i]]});
  }
  const citations=Object.create(null);
  for(const scene of snapshots)for(const zone of scene.sites){
    const b=scene.entities['building:'+zone.id];
    const refs=new Set([b.type,...scene.decisions.flatMap(d=>d.source||[]),...scene.entities[zone.owner].decisions.flatMap(d=>d.source||[]),
      ...b.applications.flatMap(a=>a.refs)]);
    for(const ref of refs){
      const c=L.cards[ref];if(!c||citations[ref])continue;
      const h=L.hands[ref];
      citations[ref]={ru:c.name_ru,en:c.name_en,category:c.chapter,role:c.use.role,
        operation:h&&{ru:h.title,en:h.english,target:h.target},limit:c.use.limit,except:c.use.boundary,
        sources:c.sources.map(key=>L.sources[c.chapter][key]).map(({title,publisher,url})=>({title,publisher,url}))};
    }
  }
  // Only the playable present has a mission. Historical surveys keep the
  // original surfaces, even when the latest building uses the same name.
  const exploration=s.exploration&&!previewOnly?require('./route-compile').generate(s,last,L):null;
  if(exploration&&placement?.repair)exploration.repair={...placement.repair,moved:placement.repair.moved.map(row=>
    ({...row,after:layout[row.site].center})).filter(row=>digest(row.before)!==digest(row.after))};
  return {schema:kind('world'),version:VERSION,lock:L.lock,title:s.title,language:s.language,
    ...(exploration?{exploration}:{}),
    ...require('./ledger').catalog(s,L),
    walks,citations,contribution,journey:s.journey||null,story:s.story,digest:digest(s),seed:s.seed,unit:'H',axes:'X east / Y south / Z up',layout,phases:s.phases,
    cultures:s.cultures,charters:s.charters||[],knowledge:s.knowledge||[],snapshots,bindings:s.bindings||{},mission:s.mission||null};
}
module.exports={compile,snapshot,hydraulics};
