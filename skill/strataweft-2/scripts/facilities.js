'use strict';
// Reserve secondary functions before streets and visitor routes are designed.
// The key of a service depends on its host and function, never the number or
// textual order of the passages requesting it.
const {digest,check,move,clone}=require('./core');
const E=require('./evidence');
const functions={
 knowledge:['shelf','Хранилище и стол чтения','Reading store'],
 transport:['jetty','Место передачи груза','Cargo handover'],
 worship:['niche','Место подношений','Offering alcove'],
 burial:['stone','Место поминовения','Memorial court'],
 work:['bench','Мастерская','Workroom'],
 repair:['rack','Ремонтная служба','Repair room'],
 supply:['basin','Пункт выдачи воды','Water distribution'],
 industry:['hoist','Грузовая мастерская','Freight works'],
 store:['crate','Кладовая запасов','Store room'],
 council:['seats','Зал разбора','Hearing room'],
 defence:['posts','Караульня','Guard room'],
 housing:['bunks','Спальня для гостей','Guest quarters'],
 science:['dial','Наблюдательная','Observation room'],
 trade:['balance','Двор обмена','Trading court']
};
const close={
 knowledge:['worship','science','council','housing','work'],
 worship:['burial','knowledge','housing','council'],
 repair:['work','industry','transport','supply'],store:['trade','knowledge','work','housing','supply','industry'],
 council:['knowledge','trade','defence'],science:['knowledge'],housing:['worship','housing'],
 defence:['transport'],work:['industry','repair']
};
const wet=z=>['island','bank','marsh'].includes(z.terrain);
const newer=(z,d,day)=>z.history.filter(h=>d.indexOf(h.from)<=d.indexOf(day)).at(-1);
const usable=h=>h&&h.rights!=='closed'&&!['ruin','closed'].includes(h.status);
const unique=xs=>[...new Set(xs)];
function needs(f){
 if(!E.material(f))return [];
 if(f.role==='service')return [f.purpose];
 if(!['activity','practice'].includes(f.role))return [];
 const has=k=>f.tags.includes(k);
 const result=[];
 if(has('crossing'))result.push('transport');
 if(has('trade')&&['market','merchant','exchange','retail','shop'].some(has))result.push('trade');
 if(has('copy')&&['manuscript','reading','archive'].some(has)||has('teach')&&has('study'))result.push('knowledge');
 if(has('reserve')&&['food','storage','grain'].some(has))result.push('store');
 if(has('guest')&&['shelter','refuge','housing'].some(has))result.push('housing');
 if(has('repair')&&has('spare'))result.push('repair');
 return result;
}
// A fully attested local practice can need a room even if the author
// did not spell out a service. A myth alone cannot commission an institution.
// Do this before allocating streets, never by changing the principal use.
function accommodate(s,z,h,culture,day,live,demands,L){
 const phase=s.phases.find(p=>p.id===day);
 const decisions=[phase,s.cultures.find(c=>c.id===culture),
    (s.charters||[]).find(x=>h.mandate===x.id),...z.history.slice(0,z.history.indexOf(h)+1)];
 const barred=new Set();
 for(const r of decisions)for(const choice of r?.influences||[]){
   if(choice.decision==='reject')barred.add(choice.ref);
   if(choice.decision==='adopt'&&r===h)barred.delete(choice.ref);
 }
 const relevant=new Set(live.flatMap(f=>f.tags));
 for(const key of Object.keys(L.hands).sort()){
   const a=L.hands[key];
   if(barred.has(key)||E.compatible({...h,services:[]},a)||!['society','technology','material','beliefs'].includes(a.chapter))continue;
   if(!L.criteria[key].some(words=>words.every(t=>relevant.has(t))))continue;
   if(a.chapter==='beliefs'&&h.belief==='none')continue;
   const roles=Object.keys(functions).filter(p=>E.suits(p,a));
   if(!roles.length)continue;
   const linked=E.signature(a,{...h,services:[],purpose:roles[0]},live,L);
   if(!linked.causes||linked.mode==='trace')continue;
   const causes=live.filter(f=>linked.causes.includes(f.id));
   if(!causes.some(f=>f.site===z.id&&f.stance==='stated'&&
       ['skill','practice','activity'].includes(f.role)&&(f.actor||h.patron)))continue;
   // Prefer a service already requested, then the closest kind of room.
   // Among equivalent candidates the order is stable across library edits.
   const needsRepairs=causes.some(f=>f.mode==='repair'||f.tags.includes('repair'));
   const priority=k=>Number(k==='repair'&&!needsRepairs)*100+Number(!demands.has(k))*50+
     Number(!a.rooms.some(g=>require('./knowledge').accepts(k,g)))*20+
     Number(!close[k]?.includes(h.purpose))*5+
     Number(!causes.some(f=>f.tags.includes(k)))*2+
     Number(['industry','burial'].includes(k));
   const purpose=roles.sort((a,b)=>priority(a)-priority(b)||a.localeCompare(b,'en'))[0];
   demands.set(purpose,unique([...(demands.get(purpose)||[]),...causes]));
 }
}
function plan(s,L,decisions,options={}){
 if(!s.meaning)return;
 const d=s.phases.map(p=>p.id),en=s.language==='en',base=s.sites.filter(z=>!z.attachment),rooms=new Map(),annex=new Map();
 const total=new Map(),index=z=>base.indexOf(z);
 for(const z of s.sites)for(const h of z.history)delete h.services;
 for(const day of d)for(const z of base){
  const h=newer(z,d,day);if(!usable(h))continue;
  const culture=h.culture||s.phases[d.indexOf(h.from)].culture;
  const origin=E.foundation(z,d,day);
  const facts=E.active(s.meaning.facts.filter(f=>E.applies(f,z,culture)&&
    (f.site!==z.id||origin.change==='found'||d.indexOf(f.from)>=d.indexOf(origin.from))),d,day);
  const relevant=E.indexFacts(facts,d).filter(f=>f.site===z.id||!f.site||f.site==='*');
  const demands=new Map();
  for(const f of relevant)for(const key of needs(f)){
    if(h.purpose===key&&f.role!=='service')continue;
    if(!demands.has(key))demands.set(key,[]);
    demands.get(key).push(f);
  }
  accommodate(s,z,h,culture,day,relevant,demands,L);
  for(const [purpose,causes] of [...demands].sort(([u],[v])=>u.localeCompare(v,'en'))){
   if(facts.some(f=>f.stance==='denied'&&f.role==='service'&&f.purpose===purpose&&
     d.indexOf(f.from)>=Math.max(...causes.map(q=>d.indexOf(q.from)))&&E.specificity(f)>=Math.max(...causes.map(E.specificity))))continue;
   const water=purpose==='transport'&&causes.some(f=>f.tags.includes('crossing'));
   const candidates=s.sites.filter(t=>t.region===z.region&&usable(newer(t,d,day))&&newer(t,d,day).purpose===purpose&&
     (!water||wet(t))&&(t===z||s.links===undefined||s.links.some(l=>[l.a,l.b].includes(z.id)&&[l.a,l.b].includes(t.id)&&
       d.indexOf(l.from)<=d.indexOf(day)&&(!l.until||d.indexOf(day)<d.indexOf(l.until)))));
   const distance=t=>t===z?-1:Math.abs(index(t)-index(z));
   candidates.sort((a,b)=>distance(a)-distance(b)||a.id.localeCompare(b.id,'en'));
   let receiver=candidates[0],kind='shared';
   const code=functions[purpose],label=code[en?2:1];
   if(!receiver){
     const room=close[purpose]?.includes(h.purpose)&&h.significance!=='landmark'&&!h.needs?.includes('outdoor')&&
       (!h.type||!require('./knowledge').outdoor(L,h.type));
     // A port or autonomous industrial plant needs a parcel of its own.
     // New parcels cannot split an author's pinned street or explicit [].
     if((water||['industry','burial'].includes(purpose))&&s.links===undefined&&!options.pins?.length&&
         !(s.items||[]).some(o=>o.history.some(x=>x.at))&&!s.sites.some(t=>t.entry)){
       kind='linked';
       const id='branch.'+purpose+'.'+digest([z.id,purpose]).slice(0,10);
       check(!s.sites.some(t=>t.id===id),z.id,'Занято имя связанного участка / Branch identity is already in use');
       receiver={id,region:z.region,name:label,terrain:water?'bank':z.terrain,height:z.height,
         ...(z.climate?{climate:z.climate}:{}),purpose:causes[0].quote,
         attachment:{parent:z.id,purpose},history:[{from:day,name:label,change:'found',purpose,
           ...(water?{activities:['crossing','harbor']}:{needs:['inside']}),culture,reason:causes[0].quote,confidence:'reconstruction'}]};
       s.sites.push(receiver);
     }else{
       receiver=z;
       const prior=rooms.get(z.id);
       kind=room&&(!prior||prior===purpose)?'room':'annex';
       if(kind==='room'){
        rooms.set(z.id,purpose);
        h.needs=unique([...(h.needs||[]),'inside']);
       }
     }
   }
   if(receiver.attachment)kind='linked';
   
   const id='service.'+digest([receiver.id,purpose]).slice(0,14);
   const key=id+'/'+day;
   let info=total.get(key);
   if(!info){
    const list=annex.get(z.id)||[];
    if(kind==='annex'&&!list.includes(id)){list.push(id);annex.set(z.id,list)}
    const intent=en?'The primary institution stays in use. ':'Основная служба сохраняет назначение. ';
    const why=intent+{shared:en?'Reuse an existing host.':'Можно использовать действующее место.',
     linked:en?'A separate site needs a public approach.':'Отдельный участок требует подхода.',
     room:en?'Use a room inside the main building.':'Подходит внутреннее помещение.',
     annex:en?'A separate entrance protects the original use.':'Отдельный вход сохраняет работу основного корпуса.'}[kind];
    info={id,kind,purpose,receiver:receiver.id,parents:[],from:day,facts:[],water,why,name:label,mark:code[0],
      ...(kind==='annex'?{bay:list.indexOf(id)}:{})};
    total.set(key,info);
   }
   info.parents=unique([...info.parents,z.id]).sort();
   info.facts=unique([...info.facts,...causes.map(f=>f.id)]).sort();
   if(causes.some(f=>f.required))info.required=true;
  }
 }
 // The receiving room can have a different history from the site that
 // asked for it. Do not backdate a later service or keep it alive forever.
 for(const z of s.sites){
   let prior=[];
   for(const day of d){
     let h=newer(z,d,day);if(!h)continue;
     const here=[...total.values()].filter(t=>t.receiver===z.id&&t.from===day);
     for(const a of here){
       const old=prior.find(t=>t.id===a.id&&t.kind===a.kind);
       if(old&&!['replace','clear','over'].includes(h.change))a.from=old.from;
     }
     const same=digest(here)===digest(prior);
     if(h.from!==day&&!same){
       h={...clone(h),from:day,recurrence:h.from,change:'restore',confidence:'reconstruction',
         reason:here[0]?.why||(en?'The service ceased.':'Служба прекратила работу.')};
       delete h.services;
       z.history.push(h);z.history.sort((a,b)=>d.indexOf(a.from)-d.indexOf(b.from));
     }
     if(h.from===day){
       if(here.length)h.services=here;
       if(z.attachment){
         if(!here.length){
           h.status='closed';h.activities=[];h.needs=[];
         }else if(h.status==='closed'){
           h.status='active';h.activities=here[0].water?['crossing','harbor']:[];
         }
       }
       for(const a of here)if(!same)decisions.push({...a,kind:'facility',method:a.kind,site:a.receiver});
     }
     prior=here;
   }
 }
}
function placeAttached(s){
 const children=s.sites.filter(t=>t.attachment);
 if(!children.length)return;
 const main=s.sites.filter(t=>!t.attachment);
 // Keep the critical path open before a later addition exists. A new
 // destination is placed at the closest end of the continuous street.
 const before=[],after=[];
 for(const t of children){
   const i=main.findIndex(z=>z.id===t.attachment.parent);
   if(i<(main.length-1)/2)before.unshift(t);else after.push(t);
 }
 s.sites=[...before,...main,...after];
}
function flank(z){
 const max=Math.max(-1,...z.history.flatMap(h=>(h.services||[]).map(a=>a.bay??-1)));
 return (max+1)*8;
}
function makeAnnex(B,r,q,i,language){
 const k=q.id,court=B.locate(k,'square'),x=q.half-flank(r.site)-6+(i.bay+.5)*8;
 const a=move(q.center,x,-3.52,.061),lane=move(a,0,6.33);
 const center=move(a,0,.35),door=move(a,0,3);
 const parent='zone:'+k,props={origin:i.from,users:r.ctx.culture,creator:r.builder,why:i.why,causes:i.facts};
 const owner=B.entity('annex:'+i.id,'annex',i.name,parent,a,{...props,properties:{purpose:i.purpose,width:6,depth:6}});
 const room=B.entity('room:'+i.id,'room',i.name,owner,center,props);
 const lid=B.entity('roof:'+i.id,'roof',language==='en'?'Service roof':'Навес над пристройкой',owner,move(a,0,0,3.24),props);
 const wall=r.values.wall||'stone';
 B.reserve(owner,a,6,6,.21);
 B.floorAt(room,a,6,6,'paving');B.solid(owner,move(a,0,-2.86),6,.28,3.21,wall);
 for(const sign of [-1,1]){
   B.solid(owner,move(a,2.85*sign,0),.29,5.77,3.21,wall);
   B.solid(owner,move(a,2.07*sign,2.85),1.86,.29,3.21,wall);
   B.box(owner,move(a,1.16*sign,2.94),.12,.32,2.51,'timber');
 }
 B.solid(owner,move(a,0,2.85,2.51),2.31,.29,.7,wall);
 B.box(lid,move(a,0,0,3.21),6.6,6.6,.24,'timber',{layer:'roof'});
 const node=k+'.'+i.id,threshold=node+'.entry',bend=move(court.p,2.8,-1.19);
 const path=[court.p,bend,lane,door,center];
 B.node(node,room,center,'service');B.node(threshold,owner,door,'threshold');
 B.path(owner,path,1.89,'paving');
 B.edge(node+'.lane',court.node,threshold,owner,[bend,lane]);B.edge(node+'.in',threshold,node,room);
 const anchor={node,p:center,w:5.46,d:4.95,owner:room};
 B.slot(k,i.id,anchor);B.focus(room,i.name,move(a,0,1.77,1.4),-.22,-.19,12);
 return anchor;
}
// The dry end is a second, surveyed destination. A drawing of a jetty
// on an inventory card cannot pass as an approach to the water.
function landing(B,q,a,owner,language){
 const k=q.id,shore=B.s.entities['shore:'+k];
 check(shore,k,'Для переправы нужен берег / The crossing needs a waterfront',
   ['Указать берег или пристань','Уточнить место действия']);
 const p=B.locate(k,'square'),water=shore.properties.waterline;
 const drop=q.center[2]+.28-water-.29,span=Math.min(q.half-6.6,16),length=Math.max(5,drop/.41);
 const flights=Math.ceil(length/span);
 const bend=move(q.center,0,10.52,.074),lip=move(q.center,0,14.1,.66);
 const points=[p.p,bend,lip,move(q.center,0,20.99,.28)];
 const sign=q.first?1:-1;
 for(let n=0;n<flights;n++){
   const upper=points.at(-1),run=sign*(n%2?-1:1)*length/flights;
   const lead=move(upper,1.24*Math.sign(run),0),foot=move(lead,run,0,-drop/flights);
   const lower=move(foot,1.24*Math.sign(run),0);
   points.push(lead,foot,lower);
   if(n+1<flights)points.push(move(lower,0,3.5));
 }
 const end=move(points.at(-1),0,2.11);
 points.push(end);
 const id=B.entity('landing:'+a.id,'landing',language==='en'?'Transfer landing':'Настил для передачи груза',
   owner,end,{origin:a.from,why:a.why,causes:a.facts,connects:[shore.id],properties:{waterline:water,flights}});
 const node=k+'.'+a.id+'.shore';
 B.path(id,points,2.11,'timber',{stairs:true});
 B.floorAt(id,end,4.4,3.87,'timber');
 for(const [i,u]of points.slice(3,-1).entries()){
   if(i%4===0||i%4===3)B.floorAt(id,u,2.15,2.15,'timber');
   const h=u[2]-water;
   for(const side of [-1,1])B.drum(id,move(u,.9*side,.4,-h-.7),.15,.15,h+.53,'oak',8);
   const next=points[i+4],rise=u[2]-next[2];
   if(rise>.91){
     for(const side of [-1,1]){
       B.run(id,move(u,0,side*.86,-.27),move(next,0,side*.86,-.27),.24,.33,'oak');
       for(let j=1;j<5;j++)B.drum(id,move(u,(next[0]-u[0])*j/5,side*.86,-h-.67),.124,.124,h+.44-rise*j/5,'oak',8);
     }
   }
 }
 for(const sign of [-1,1]){
   B.drum(id,move(end,sign*1.8,1.36,-1.85),.161,.161,2.48,'oak',8,{physics:'solid'});
   B.box(id,move(end,sign*1.8,1.36,.63),.38,.38,.11,'brass');
 }
 B.node(node,id,end,'landing');B.edge(node,p.node,node,id,points.slice(1,-1));
 B.focus(id,B.s.entities[id].name,move(end,4,-2,1.87),-.46,-.32,13);
 return node;
}
function provide(B,r,q,language){
 const k=q.id;
 for(const a of r.ctx.services||[]){
  let anchor;
  if(a.kind==='annex')anchor=makeAnnex(B,r,q,a,language);
  else if(a.kind==='room')anchor=['service','inner','side','heart','entry'].map(q=>B.anchors.get(k+'.'+q)).find(t=>t?.node);
  else anchor=B.anchors.get(k+'.'+(a.water?'square':'heart'))||B.locate(k,'square');
  check(anchor?.node,k,'Нет доступного помещения для службы / No room available for the service');
  B.slot(k,a.id,anchor);
  const entity=B.entity('service:'+a.id,'service',a.name,anchor.owner,anchor.p,
    {why:a.why,origin:a.from,users:r.ctx.culture,causes:a.facts,properties:{function:a.purpose,method:a.kind,parents:a.parents,water:a.water,node:anchor.node}});
  const zone=B.s.entities['zone:'+k];
  const shore=a.water?landing(B,q,a,entity,language):null;
  (zone.services??=[]).push({...a,entity,node:anchor.node,...(shore?{shore}:{})});
 }
}
module.exports={plan,placeAttached,flank,provide,needs,functions};
