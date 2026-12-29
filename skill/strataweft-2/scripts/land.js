'use strict';
const {check,move,round,vec,own,sample}=require('./core');
const {v,lerp,xy,rect,intersects}=require('./space');
const {stateAt}=require('./contract');
const {library}=require('./library');
const minmax=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
const ARCH=1.25;
// Survey once for all historical views. A late failure cannot silently move the earlier street.
function programme(r) {
  const f=r.family,p=r.values,full=r.significance==='full';
  const extent=(p.scale||1)*(p.investment||1);
  const free=r.significance==='landmark'&&(!!r.form||['settlement','network'].includes(r.scope)||['linear','open'].includes(f.pattern));
  const raised=require('./approach').modes(r.history).roof||r.brief.shape==='roof';
  const slope=raised&&['ridge','cliff','slope','terrace'].includes(r.site.terrain);
  const min=raised||full?13:9;
  const w=r.foundation?.width??Math.max(slope?11:min,Math.round(f.span[0]*extent));
  const d=r.foundation?.depth??Math.max(slope?12:min,Math.round(f.span[1]*extent));
  const rise=round(Math.max(2.65,f.rise*Math.sqrt(extent)));
  const resolution=require('./approach').accessPlan(r,w,d);
  return {w,d,rise,pattern:f.pattern,free,full,scope:r.scope,resolution};
}
function survey(story,db,L=library(),centers=null){
  let head=0;
  const rows=story.sites.map((z,i)=>{
    let w=0,d=0,flank=0;
    for(const h of z.history){
      const r=stateAt(story,db,z,db.order[h.from],L),p=programme(r);
      w=Math.max(w,p.w);d=Math.max(d,p.d);
      if(r.brief.shape==='cut')flank=7;
    }
    if(z.boundary)check(w<=z.boundary[0]&&d<=z.boundary[1],z.id,
      'Корпусу за всю историю нужно '+w+' × '+d+' H, доступно '+z.boundary.join(' × ')+' H',
      ['Уточнить размеры участка','Уменьшить scale у нужной постройки','Подобрать более компактное семейство']);
    if(z.reserve){w=Math.max(w,z.reserve[0]);d=Math.max(d,z.reserve[1])}
    const caveDepth=z.cave?Math.max(d,24):0;
    const half=Math.ceil(w/2)+12+flank+require("./facilities").flank(z),north=z.cave?caveDepth+21:d+9,south=20;
    const offset=round((sample(story.seed,'settlement',z.id)-.5)*6);
    const prev=story.sites[i-1];
    const gap=prev?Math.max(34,Math.ceil(Math.abs(prev.height-z.height)*4.5+14)):0;
    const cx=head+half+gap;
    head=cx+half;
    return {id:z.id,name:z.name,first:i===0,last:i===story.sites.length-1,entry:z.entry,center:v(cx,offset,z.height),half,north,south,w,d,...(caveDepth?{caveDepth}:{})};
  });
  for(const a of rows)a.center=a.entry||move(a.center,-head/2);
  require('./setout').fit(rows,story,centers);
  for(const a of rows){
    const [x,y]=a.center;
    a.bounds=v(x-a.half,y-a.north,x+a.half,y+a.south);
  }
  for(let i=1;i<rows.length;i++){
    const a=rows[i-1],b=rows[i];
    check(b.bounds[0]-a.bounds[2]>=12&&Math.abs(a.center[1]-b.center[1])<50,b.id,
      'Внешние входы оставляют недостаточно места между участками / External anchors conflict',
      ['Расширить границы в замысле','Поменять порядок участков по оси X','Согласовать меньшие корпуса']);
  }
  // Survey the water table once, even if a bridge is built later. The geography is
  // reconstructed, while the date of the crossing remains a separate decision.
  for(let i=1;i<rows.length;i++){
    const a=rows[i-1],b=rows[i];
    const over=(story.links||[]).some(l=>['bridge','channel'].includes(l.kind)&&
       (l.a===a.id&&l.b===b.id||l.b===a.id&&l.a===b.id));
    if(!over)continue;
    for(const [lot,site] of [[a,story.sites[i-1]],[b,story.sites[i]]]){
      if(['bank','island','marsh'].includes(site.terrain))lot.waterline=Math.min(lot.waterline??Infinity,a.center[2]-7,b.center[2]-7);
    }
  }
  for(const [i,site]of story.sites.entries()){
    if(!site.history.some(h=>h.services?.some(a=>a.water)))continue;
    const lot=rows[i],span=Math.min(lot.half-6.6,16),drop=lot.center[2]-(lot.waterline??lot.center[2]-.9);
    lot.south=26+4*Math.max(0,Math.ceil(drop/.41/span)-1);
    lot.bounds[3]=round(lot.center[1]+lot.south);
    lot.dock=true;
  }
  for(const l of story.links||[]){
    const range=[rows.findIndex(z=>z.id===l.a),rows.findIndex(z=>z.id===l.b)];
    if(Math.abs(range[0]-range[1])>1)for(const n of range)rows[n].outerWay=true;
  }
  return Object.fromEntries(rows.map(r=>[r.id,r]));
}
function terrain(B,q,z,unknown=false){
  const [x,y,h]=q.center,[X,Y,X1,Y1]=q.bounds;
  const id=B.entity('terrain:'+z.id,'terrain',unknown?'Недатированный берег':'Основание · '+z.name,unknown?'world':'zone:'+z.id,q.center,
    {confidence:unknown?'unknown':'reconstruction',why:unknown?'Современный контур показан для ориентации. Сведений о ранней застройке и состоянии каналов здесь нет.':z.terrain==='bank'?'Плоский берег у полосы выхода воды.':'Уступ держит тяжесть построек. Края размыты до скального обнажения.'});
  const cols=2*q.half,rows=q.north+q.south,heights=[],cut={};
  const mountain=['cliff','ridge','slope'].includes(z.terrain);
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const u=X+i-x,w=Y+j-y;
    const seed=B.rng(z.id,'land',i,j);
    const crest=mountain?1.4:.51;
    const rim=Math.max(0,Math.min(.94,(-w-q.north+6)/5));
    const shore=w>15?(w-15)*.25:0;
    const edge=Math.max(0,Math.abs(u)-q.half+(z.cave?1:3));
    const slope=(rim*rim*crest*(3.7+seed*4))+((w< -8&&edge>0)?edge*(.4+seed)*crest:0);
    const erode=shore*(z.terrain==='bank'?1.1:.46)*(.65+seed*.48);
    let a=round(h+slope-erode);
    if(!slope&&!erode&&w>11.4&&Math.abs(u)<q.half-5)a=round(h+Math.min((w-11.4)*.24,.8)*(.46+.21*seed));
    if(!z.cave&&z.terrain==='ridge'&&q.first&&q.last){
      const u0=Math.max(0,Math.abs(u)-(q.w*.5+4));
      const d0=Math.max(0,w-10);
      a=round(a-Math.min(6.7,(u0*u0*.074+d0*d0*.028)*(.86+.25*seed)));
    }
    heights.push(a);
  }
  const t={owner:id,p:[X,Y],cols,rows,step:1,heights,cut,mat:z.terrain==='marsh'?'moss':z.climate==='arid'?'sand':z.climate==='snow'?'snow':mountain?'heath':'grass',base:Math.min(h-9.4,(q.waterline??h)-1.73)};
  B.s.terrain.push(t);q.terrain=t;
  // A landmark contains a physical trunk. Sparse non-blocking growth is restricted to the rim.
  const flora=B.entity('grove:'+z.id,'grove','Растительность на кромке',id,move(q.center,0,17),
    {why:'Укореняется в мягкой почве снаружи от мощения.'});
  for(let i=0;i<cols-1;i++){
    if(q.outerWay&&Math.abs(X+i+1-x)<10.6)continue;
    const a=B.rng(z.id,'plants',i);
    if(z.history.some(h=>h.services?.some(a=>a.water))&&Math.abs(X+i+1-x)<2.5)continue;
    if(a<.45||z.climate==='arid'&&a<.82)continue;
    const wet=['bank','island','marsh'].includes(z.terrain);
    if(wet&&a<.64)continue;
    const j=q.dock?q.north+12+(i%2):wet?rows-6-(i%3):rows-1-(i%3);
    const p=v(X+i+1,Y+j,heights[j*(cols+1)+i+1]);
    const size=round(1.45+B.rng('trees',i,z.id)*2.5);
    B.detail(flora,p,z.climate==='arid'?'shrub':i%2?'fir':'tree',[1.6,1.6,size],i%3?'pine':'leaf');
    B.drum(flora,p,.12,.09,size*.44,'bark',6,{physics:'solid'});
  }
  for(let i=0;i<Math.ceil(cols*.65);i++){
    const col=1+Math.floor(B.rng('rocks',z.id,i)*(cols-2)),j=(i%3);
    const p=v(X+col,Y+j,heights[j*(cols+1)+col]-.2),s=.6+B.rng('crag',i,z.id)*1.44;
    B.drum(id,p,s,s*.53,s*1.35,'cliff',5,{physics:'solid',angle:i*.71});
  }
  require('./relief').extend(B,t,q,z);
  return id;
}
function settle(B,r,q){
  const z=r.site,k=z.id,zone='zone:'+k,rg='region:'+z.region;
  if(!own(B.s.entities,rg))B.entity(rg,'region',z.region,'world',q.center);
  B.entity(zone,'zone',z.name,rg,q.center,{site:k,mandate:r.ctx.mandateRecord,capability:r.ctx.capability,number:B.s.sites.length+1,origin:r.history[0].from,users:r.ctx.culture,terrain:z.terrain,
    why:z.purpose,history:r.history,confidence:r.ctx.confidence||'reconstruction',properties:r.values,decisions:r.log});
  const plan=programme(r);
  B.s.sites.push({id:k,owner:zone,entry:q.center,bounds:q.bounds,terrain:z.terrain,siteArea:round(q.half*2*(q.north+q.south)),
    type:r.type,phase:r.ctx.from,programme:plan,external:!!z.entry});
  terrain(B,q,z);
  const square=move(q.center,0,4,.055),door=move(q.center,0,1.12,.055);
  const publicWay=B.entity('street:'+k,'street','Подход · '+z.name,zone,door,
    {why:'Полоса между входом и общим путём.',properties:{alignment:r.values.alignment,width:r.values.streetWidth}});
  const court=B.entity('square:'+k,'court','Передний двор',zone,square,{why:'Перед входом остаётся разворот. По кромке двора проходит независимая дорога.'});
  const size=r.values.clearAxis?11:9;
  B.floorAt(court,square,size,6.75,'paving',.125);
  B.path(publicWay,[move(door,0,-1.2,.005),move(square,0,0,.005)],Math.max(2.2,r.values.streetWidth),'pale');
  B.node(k+'.square',court,square,'public');
  B.node(k+'.door',publicWay,door,'entry');
  B.edge(k+'.front',k+'.square',k+'.door',publicWay);
  B.slot(k,'square',{p:square,node:k+'.square',owner:court});
  B.slot(k,'door',{p:door,node:k+'.door',owner:publicWay});
  if(r.values.edge){
    const bank=B.entity('bank:'+k,'revetment',r.values.edge==='quay'?'Кромка пристани':'Подпорка уступа',zone,move(q.center,0,15),
      {why:r.log.find(d=>d.applied.edge)?.reason});
    for(let u=-q.half+1;u<q.half-1;u+=2){
      if(Math.abs(u)<3||Math.abs(u)>q.half-4)continue;
      B.solid(bank,move(q.center,u,15,-1.35),1.95,.68,r.values.edge==='quay'?1.7:2,'stone');
      B.box(bank,move(q.center,u,15,r.values.edge==='quay'?.35:.65),1.98,.79,.14,'pale');
    }
  }
  return {square,door,zone,plan};
}
function pointsFor(a,b,kind,alignment,seed){
  const lift=kind==='channel'?.111:kind==='bridge'?.081:.074;
  const first=move(a.center,0,4,lift),last=move(b.center,0,4,lift);
  const [x,,X]=a.bounds,[Y]=b.bounds;
  const left=v(X,a.center[1],a.center[2]+lift),right=v(Y,b.center[1],b.center[2]+lift);
  const width=Y-X,h=Math.min(left[2],right[2]),rh=Math.max(left[2],right[2]);
  const interp=(t,y,z)=>v(X+t*width,left[1]+(right[1]-left[1])*t+y,z);
  const bend=['grid','freight','spine','axial'].includes(alignment)?0:round(1.6+seed*1.4);
  let inner,front,back;
  if(kind==='channel'){
    front=move(left,0,9); back=move(right,0,-5);
    inner=[interp(.31,8,h-1.85),interp(.61,-2.6,h-2.3),interp(.8,-5,h-1.95)];
    if(right[2]>left[2]){
      front=move(left,0,-5);back=move(right,0,9);
      inner=[interp(.2,-5,h-1.95),interp(.39,-2.6,h-2.3),interp(.69,8,h-1.85)];
    }
  }else if(kind==='bridge'){
    front=move(left,0,1);back=move(right,0,4);
    const lift=Math.min(2.8,Math.max(1.35,width*.075));
    inner=[interp(.31,1.2,left[2]+lift),interp(.66,3.9,right[2]+lift),interp(.85,4,right[2]+lift*.5)];
  }else{
    front=move(left,0,3);back=move(right,0,4);
    inner=[interp(.22,3-bend,left[2]-.25),interp(.53,2.8-bend*.6,(left[2]+right[2])*.5),interp(.82,3+bend,right[2]+.32)];
  }
  const viaA=[move(first,a.half*.37,kind==='channel'?4:-bend),move(front,-4,kind==='channel'&&front[1]<first[1]?6:.6)];
  const viaB=[move(back,4,kind==='channel'&&back[1]<last[1]?6:-.65),move(last,-b.half*.39,kind==='channel'?4:bend)];
  return [first,...viaA,front,...inner,back,...viaB,last];
}
module.exports={survey,programme,settle,pointsFor,terrain};
