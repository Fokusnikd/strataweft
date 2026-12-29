'use strict';
// An overland connection gets the same sampled surface for drawing and contact.
// Position the cut before opening a road. Later builders can span it, but it stays put.
const {round,move,check}=require('./core');
const {lerp,v}=require('./space');
const {pointsFor}=require('./land');
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(x,a));
function divide(B,a,b,west,east,all){
 const links=all.filter(l=>l.a===a.id&&l.b===b.id||l.a===b.id&&l.b===a.id);
 const wet=[west,east].some(z=>['bank','marsh','island'].includes(z.terrain))||links.some(l=>l.kind==='channel');
 if(!links.length||links.some(l=>['bridge','channel'].includes(l.kind))){
   require('./crossing').ravine(B,a,b,wet);
   return;
 }
 const first=links[0],narrow=first.kind==='pass',arid=[west,east].some(z=>z.climate==='arid'),
   cold=[west,east].some(z=>z.climate==='snow'),ledges=[west,east].some(z=>z.terrain==='terrace');
 const ps=pointsFor(a,b,first.kind,'contour',B.rng('bend',first.id)).slice(3,8);
 if(first.via)ps.splice(1,3,...(first.a===a.id?first.via:first.via.slice().reverse()));
 const x=a.bounds[2],width=b.bounds[0]-x;
 check(ps.every((p,i)=>i===0||p[0]>ps[i-1][0]+.25),first.id,
   'Сухопутный тракт требует последовательных опор / Invalid overland anchors',['Перенести только внутренние опоры']);
 const cross=lerp(ps[1],ps[2],.49),depth=narrow?6.4:3.78;
 const mat=arid?'sand':cold?'snow':ledges?'moss':narrow?'heath':'grass';
 const id=B.entity('saddle:'+a.id+'.'+b.id,'terrain',narrow?'Седловина перевала':ledges?'Уступы над дорогой':'Сухая балка','world',move(cross,0,0,-depth),
   {why:narrow?'Гребни стягивают дорогу к узкой седловине. В расселине нужен настил.':
    ledges?'На склоне ступенями спускаются подпорные террасы. Малый овраг прерывает прямой спуск.':
    'Дорога идёт по суше. На сужении старый промой пересекает наезженную полосу.',
    confidence:'reconstruction',properties:{terrain:narrow?'pass':ledges?'terrace':'valley',water:false,from:a.id,to:b.id}});
 const cols=Math.min(220,Math.ceil(width)),step=width/cols;
 const north=Math.min(a.center[1],b.center[1])-Math.max(15,Math.min(a.north,b.north)-3),
   south=Math.max(a.center[1],b.center[1])+17,rows=Math.ceil((south-north)/step);
 const cuts={},border={},heights=[],low=Math.min(...ps.map(p=>p[2]))-depth-3.1;
 const seed=B.rng(id,'crest')*8;
 const profile=X=>{
   const j=Math.max(1,ps.findIndex(q=>q[0]>=X-1e-6));
   const l=ps[j-1],r=ps[j],g=clamp((X-l[0])/(r[0]-l[0]));
   return lerp(l,r,g);
 };
 for(let i=0;i<=cols;i++){
   const X=x+i*step,u=i/cols,center=profile(X),bank=Math.sin(Math.PI*u),
     rise=narrow?10:ledges?4.23:6.27;
   const length=18+Math.sin(u*7+seed)*2.2;
   for(let j=0;j<=rows;j++){
     const Y=north+j*step,dy=Y-center[1],v0=Y-lerp(a.center,b.center,u)[1],k=j*cols+i;
     const h=B.rng(id,'rock',i,j),shelf=clamp((-dy-5.15)/length),wing=clamp((dy-6.2)/10);
     const g=X-cross[0]-Math.sin(.23*dy)*clamp((Math.abs(dy)-3)/7)*1.63;
     const seam=clamp((3.6-Math.abs(g))/1.18)*clamp((X-x)/3)*clamp((x+width-X)/3);
     const spurs=rise*(.35+.34*Math.sin(u*14+seed)+.52*h)*shelf;
     // Keep a walkable lip below a normal step on both shoulders.
     let surface=center[2]-.122+bank*(ledges?Math.floor(shelf*4)*.78+spurs*.33:spurs)+h*.043;
     if(narrow)surface+=wing*bank*(2+4*h);
     else surface-=wing*bank*(1.78+h);
     surface-=seam*(depth+.58*h);
     heights[j*(cols+1)+i]=round(surface);
     if(i===cols||j===rows)continue;
     const edge=v0>14+Math.sin(u*14+seed)*1.62||v0<-(Math.min(a.north,b.north)-7)+Math.sin(u*9)*1.51;
     if(edge){cuts[k]=1;border[k]=1;continue}
     if(u<.07||u>.93||Math.abs(dy)<7.8||seam>.2||h<.857)continue;
     const pos=v(X,Y,surface-.19);
     if(h>.96||narrow||cold){
       B.drum(id,pos,.5+h*.31,.37,.53+1.6*shelf,'rock',6,{physics:'solid',angle:u});
     }else{
       const tall=arid?1.05:2.22+1.7*shelf;
       B.detail(id,pos,arid?'shrub':'fir',[1.27,1.32,tall],arid?'moss':'pine');
       B.drum(id,pos,.104,.08,.42*tall,'bark',6,{physics:'solid'});
     }
   }
 }
 B.s.terrain.push({owner:id,p:[x,north],rows,cols,step,cut:cuts,border,mat,heights,base:low});
}
module.exports={divide};
