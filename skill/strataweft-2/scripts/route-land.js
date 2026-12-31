'use strict';
const {move,sample,round,vec}=require('./core'),{xy,ground}=require('./motion');
const {box}=require('./route-space');
const {sightline}=require('./route-signs');
const tr=(d,ru,en)=>d.s.language==='ru'?ru:en;
// Grow a bank around actual landings. Depress the profile below drops, lifted
// floors and water. Never fill an authored hole or overwrite a surveyed field.
function shape(d){
 const {g,frame,ctx,z}=d,datum=frame.p[2];
 d.useSlot('land');
 const terrainName=tr(d,'Основание двора','Court foundations');
 const info=g.elements[d.owner];info.name=terrainName;info.why={ru:z.purpose,en:z.purpose};
 const at=Object.entries(g.nodes).filter(([id])=>id!=='street').map(q=>q[1]);
 const points=[],sampleAt=(p,r)=>points.push([p[0],p[1],p[2]-r]);
 const noise=(...a)=>sample(d.s.seed,z.id,'land',...a);
 for(const e of g.edges){
   if(e.id.endsWith('~')||e.kind==='transfer')continue;
   const ps=[g.nodes[e.from],...e.via,g.nodes[e.to]];
   const depth=['jump','drop','fly','hover','grapple','ride','swim'].includes(e.kind)?3.35:
     e.kind==='climb'?1.62:.47;
   for(let i=1;i<ps.length;i++){
     const a=ps[i-1],b=ps[i],n=Math.max(1,Math.ceil(xy(a,b)/1.4));
     for(let j=0;j<=n;j++)sampleAt(a.map((v,k)=>v+(b[k]-v)*j/n),depth);
   }
 }
 const bounds=k=>[Math.min(...at.map(a=>a[k]))-7,Math.max(...at.map(a=>a[k]))+7];
 const [x,X]=bounds(0),[y,Y]=bounds(1),step=1.18;
 const cols=Math.ceil((X-x)/step),rows=Math.ceil((Y-y)/step),cut=[],heights=[],border=[];
 const mat=z.climate==='snow'?'snow':ctx.bog?'moss':ctx.burial?'heath':ctx.ravine?'heath':ctx.bank?'sand':'grass';
 const t={p:[round(x),round(y)],owner:d.owner,base:round(datum-9),step,cols,rows,mat,heights,cut,border};
 const wave=noise('profile')*5;
 const near=(a,b)=>{let best=1e4;for(const p of points)best=Math.min(best,(p[0]-a)**2+(p[1]-b)**2);return best};
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   const a=x+i*step,b=y+j*step;
   let h=datum-.58+1.27*Math.sin(wave+a*.21)*Math.sin(b*.34)+.45*Math.cos((a+b)*.51);
   if(ctx.water)h-=.72;
   const grain=noise(i,j);
   for(const [u,v,w] of points){
     if(Math.abs(u-a)>10||Math.abs(v-b)>10)continue;
     const distance=Math.sqrt((u-a)**2+(v-b)**2);
     h=Math.min(h,w+.53*Math.max(0,distance-2.26));
   }
   heights.push(round(Math.max(datum-7.85,h-grain*.19)));
   if(i===cols||j===rows)continue;
   const mid=[a+step*.5,b+step*.5];
   const shade=near(...mid),allow=5.05+grain*1.15;
   const vacant=b<frame.p[1]-6.38||shade>allow*allow||
       d.sc.terrain.some(o=>ground(o,...mid)!=null);
   cut.push(+vacant);border.push(+vacant);
 }
 g.terrain=[t];
 const vacancies=[],occupied=[];
 const room=(p,r)=>occupied.every(([q,h])=>xy(q,p)>r+h);
 // A collision ray alone misses visual geometry, notably tree crowns.
 // Reserve space around the viewing cone before populating the court.
 const rays=g.marks.filter(m=>['cue','view','edge'].includes(m.kind)).map(m=>sightline(g,m));
 const obscures=(p,r,h)=>rays.some(({eye,point})=>{
   const [a,b,c]=point.map((v,i)=>v-eye[i]);
   const k=Math.max(0,Math.min(1,((p[0]-eye[0])*a+(p[1]-eye[1])*b)/Math.max(1e-8,a*a+b*b)));
   const z=eye[2]+k*c;
   return z>=p[2]-.4&&z<=p[2]+h+.38&&Math.hypot(eye[0]+a*k-p[0],eye[1]+b*k-p[1])<r+.39;
 });
 for(let j=2;j<rows-2;j++)for(let i=2;i<cols-2;i++){
   const p=[round(x+step*(i+.5)),round(y+step*(j+.5))];
   const z=ground(t,...p);
   if(z==null||z<datum-3.6||near(...p)<7.3||cut[j*cols+i-1]||cut[j*cols+i+1])continue;
   vacancies.push({p:p.concat(round(z)),v:noise(i,j,'object')});
 }
 vacancies.sort((a,b)=>a.v-b.v);
 const context=d.z.history.at(-1);
 const tech=['power','automatic','network','autonomy'].includes(context.horizon||d.s.phases.find(p=>p.id===context.from)?.horizon);
 const estate=ctx.burial?'memorial':ctx.shrine?'shrine':tech||ctx.maintenance||ctx.workshop?'works':ctx.housing?'house':'wall';
 info.profile=estate;
 // Windward yards shelter deliveries and materials on the sheltered side
 // of the path. This is a physical roof only. The independent surface
 // search below the compiler decides if any traveller can cross it.
 if(ctx.heights&&(ctx.store||ctx.workshop||ctx.market)&&(ctx.staff||ctx.cargo||ctx.goods)){
   const plots=[[11.5,-3.3],[13,2.65],[9.5,-3.3],[11.5,2.65]];
   for(const [x,y] of plots){
     const p=d.point(x,y,0),supports=[];
     for(const dx of [-2.87,2.87])for(const dy of [-1.66,1.66])supports.push([x+dx,y+dy]);
     if(obscures(p,3.73,2.72)||supports.some(q=>near(...d.point(...q,0))<2.56))continue;
     if(!supports.some(q=>ground(t,...d.point(...q,0))!=null))continue;
     if(points.some(([a,b,h])=>xy([a,b],p)<3.79&&h>datum+.46))continue;
     const begin=g.parts.length;
     d.block(x,y,2.32,6.8,4,.34,'slate',{layer:'roof',physics:'floor'});
     for(const [a,b] of supports){
       d.post(a,b,-7.82,2.34,tech?'steel':'timber',.28,{physics:'solid'});
       d.block(a,b,2.04,.57,.51,.29,'brass');
     }
     for(const dy of [-1.72,1.72])d.block(x,y+dy,1.96,6.31,.22,.41,tech?'steel':'wood');
     d.block(x,y,-.35,6.33,3.63,.28,'stone',{physics:'floor'});
     g.shelter={owner:d.owner,at:d.point(x,y,2.66),parts:g.parts.length-begin,name:tr(d,'Крыша грузового навеса','Loading canopy roof'),
       reason:tr(d,'Рабочие укрывают груз от ветра под навесом.','Workers shelter deliveries from the wind under a canopy.')};
     occupied.push([p,4.11]);break;
   }
 }
 const detail=(p,rnd)=>{
   const angle=frame.angle;
   const chunk=(u,v,h,l,w,r,mat,opts={})=>box(g,d.owner,move(p,u*frame.u[0]+v*frame.v[0],u*frame.u[1]+v*frame.v[1],h),
     [l,w,r],mat,{angle,...opts});
   const solid={physics:'solid'},height=1.2+rnd*3.64;
   if(estate==='memorial'){
     for(const u of [-.72,.72]){
       chunk(u,0,-.72,1.11,1.93,.93,'basalt',solid);
       chunk(u,.62,.18,.67,.31,.93+rnd,'stone',solid);
       chunk(u,.62,1.08+rnd,.78,.41,.12,'ivory');
       chunk(u,.40,.71,.26,.04,.23,'brass');
     }
   }else if(estate==='works'){
     chunk(0,0,-1,2.7,2.1,1.55,'stone',solid);
     for(const u of [-.7,0,.7]){
       chunk(u,0,.55,.64,1.73,height*.74,tech?'steel':'brick',solid);
       chunk(u,0,.55+height*.74,.72,1.91,.18,'copper');
       for(const h of [.78,1.12])chunk(u,-.88,h,.36,.09,.12,'light');
     }
     chunk(-.66,.33,.68,.32,.33,height+.16,'iron',solid);
   }else if(estate==='shrine'){
     chunk(0,0,-.93,2.48,2.33,1.26,'stone',solid);
     chunk(0,0,.33,1.95,1.94,.2,'ivory');
     chunk(0,0,.53,.88,.93,height*.68,'stone',solid);
     chunk(0,0,.53+height*.68,1.52,1.41,.27,'brass');
     chunk(0,0,.8+height*.68,.75,.72,.44,'ivory',solid);
     chunk(0,0,1.24+height*.68,.41,.39,.29,'gold');
   }else{
     const cap=estate==='house';
     chunk(0,0,-.9,2.36,cap?2.12:1.33,height+.9,cap?'plaster':'stone',solid);
     chunk(0,0,height,2.54,cap?2.33:1.49,.24,cap?'tile':'basalt');
     if(cap){
       for(let k=1;k<=3;k++)chunk(0,0,height+.21*k,2.54,2.3-.58*k,.22,'tile');
       chunk(.4,1.07,1.03,.44,.05,.63,'glass');
     }else for(const u of [-.93,0,.93])chunk(u,0,height+.24,.47,1.37,.51,'stone',solid);
   }
 };
 let masonry=0;
 for(const {p,v} of vacancies){
   if(near(...p)<12.9||!room(p,3.1)||masonry>=7||obscures(p,2,6))continue;
   occupied.push([p,2]);detail(p,noise(...p));masonry++;
 }
 for(const {p,v} of vacancies){
   if(!room(p,1.15)||v>.72)continue;
   const h=1.25+noise(...p)*2.57;
   if(obscures(p,h*.43,h))continue;
   occupied.push([p,.81]);
   const fir=ctx.heights||z.climate==='snow',shrub=h<1.75;
   g.parts.push({owner:d.owner,p:move(p,0,0,-.15),type:'prop',model:shrub?'shrub':fir?'fir':'tree',
     size:vec([h*.62,h*.63,h]),mat:fir?'pine':'leaf'});
   if(!shrub)box(g,d.owner,move(p,0,0,-.1),[.23,.23,h*.57],'bark',{physics:'solid'});
 }
}
module.exports={shape};
