'use strict';
const {move,round}=require('./core');
const {v}=require('./space');
// Continue the surveyed pad with an irregular rim. Cuts here are void cells, just like carved
// foundations. Both the renderer and the controller read this one height field.
function extend(B,t,q,z){
  const shoulder=['ridge','slope','cliff'].includes(z.terrain);
  const wet=['island','marsh','bank'].includes(z.terrain);
  const north=shoulder?13:9, south=8,left=q.first?8:0,right=q.last?8:0;
  const cols=t.cols+left+right,rows=t.rows+north+south;
  const seed=B.rng(z.id,'erosion')*12;
  const height=q.center[2],stride=cols+1,P=[t.p[0]-left,t.p[1]-north];
  const heights=[],cuts={},border={},idx=(i,j)=>j*cols+i;
  const tc=t.cols,tr=t.rows;
  const limiter=(v,maximum)=>Math.min(maximum,Math.max(0,v));
  const contour=(d,b)=>.57+.18*Math.sin(.311*d+b+seed)+.15*Math.sin(d*.109-b*3.2)+.059*Math.sin(.93*d);
  function outside(x,y){
    const u=x<0?-x/left:x>tc?(x-tc)/right:0, v=y<0?-y/north:y>tr?(y-tr)/south:0;
    const corner=Math.max(0,3-Math.min(x,y,tc-x,tr-y))*.033;
    return Math.hypot(u/contour(y,2),v/contour(x,3))+corner>1.13;
  }
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const x=i-left,y=j-north,X=limiter(x,tc),Y=limiter(y,tr);
    const inner=t.heights[Y*(tc+1)+X];
    let value=inner;
    const d=Math.hypot(X-x,Y-y);
    if(d){
      const r=B.rng(z.id,'hill',x,y),rise=shoulder?1.5:.65;
      if(y<0){
        const crest=1.8+Math.sin(x*.349+seed)*2.3+Math.sin(.136*x-1.3)*2.42;
        value=height+Math.max(.6,(1+d*.29+r*2.3+crest)*rise)+.31*inner-.31*height;
        if(q.first&&x<1||q.last&&x>=tc-1)value-=Math.abs(X-x)*.59;
      }else{
        const step=(y>tr?(wet?.49:.33):.15)*d;
        value=inner-step+.14*Math.sin(.51*x)+r*.16;
      }
    }
    heights.push(round(value));
    if(i<cols&&j<rows&&outside(x+.5,y+.5)){cuts[idx(i,j)]=1;border[idx(i,j)]=1}
  }
  Object.assign(t,{cols,rows,p:P,heights,cut:cuts,border});
  const owner=t.owner;
  if(wet)shore(B,q,z,t);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const k=idx(i,j);if(border[k])continue;
    const x=i-left,y=j-north;
    const edge=i===0||j===0||i===cols-1||j===rows-1||border[k-1]||border[k+1]||border[k-cols]||border[k+cols];
    const r=B.rng(z.id,'outcrop',x,y),p=v(P[0]+i,P[1]+j,heights[j*stride+i]);
    if(x>=0&&x<=tc&&y>=0&&y<tr)continue;
    // Reserve the outer footpath beside the working yard before placing large outcrops.
    if(q.caveDepth&&y>2&&y<tr-9&&(q.first?x<0&&x>=-2:x>tc&&x<=tc+2))continue;
    if(edge&&r>.44){
      const h=Math.max(.46,p[2]-t.base-.57);
      B.drum(owner,v(p[0],p[1],t.base),1.25+r*1.41,.42+r*.57,h,'cliff',5,{angle:6*r,physics:'solid'});
      if(r>.83)B.drum(owner,move(p,0,0,-.91),.26+r,.45,1.32,'rock',6,{angle:r,physics:'solid'});
    }else if(!edge&&(!wet||y<tr)&&r>.909&&z.climate!=='arid'&&z.climate!=='snow'){
      const size=1.62+Math.min(2.1,(r-.909)*29);
      B.detail(owner,p,shoulder?'fir':'tree',[1.46,1.46,size],r>.935?'pine':'leaf');
      B.drum(owner,p,.12,.097,.45*size,'bark',6,{physics:'solid'});
    }else if(y>tr&&r>.69){
      B.drum(owner,move(p,0,0,-.16),.43,.16,.45,'moss',5);
    }
  }
}
// Carve the surveyed bank down to the local water table. Each wetted run is clipped to
// the irregular edge of the height mesh and uses the same elevation in both consumers.
function shore(B,q,z,t){
  const marsh=z.terrain==='marsh',bank=z.terrain==='bank';
  const water=round(q.waterline??q.center[2]-(marsh?.41:bank?.87:.69)),drop=q.center[2]-water;
  const p=move(q.center,0,20.5,-drop);
  const id=B.entity('shore:'+z.id,'basin',marsh?'Полоса камыша':bank?'Низкий берег':'Отмель',t.owner,p,
    {confidence:'reconstruction',why:marsh?'Вода стоит в низине у края суши. Камыш отмечает затопленное место.':
     'Уровень у кромки ниже двора. Точная линия берега восстановлена приблизительно.',properties:{waterline:water}});
  const stride=t.cols+1;
  const rand=B.rng(z.id,'tide')*7;
  for(let i=0;i<=t.cols;i++){
    const x=t.p[0]+i-q.center[0];
    const wav=.73*Math.sin(.24*x+rand)+.25*Math.sin(.58*x)+.39*Math.cos(.93*x);
    const lip=marsh?2.9:4.7;
    for(let j=0;j<=t.rows;j++){
      const y=t.p[1]+j-q.center[1],k=j*stride+i;
      if(y<15)continue;
      const r=B.rng(z.id,'silt',i,j);
      const u=Math.min(1.12,Math.max(0,(y-15)/(lip+wav+.34*r)));
      const bankZ=q.center[2]-u*u*(drop+.32+r*.58);
      t.heights[k]=round(Math.min(t.heights[k],bankZ));
    }
  }
  for(let i=0;i<t.cols;i++){
    const x=t.p[0]+i+.5;
    let begin=null,end=null;
    for(let j=0;j<t.rows;j++){
      const k=j*stride+i;
      if(t.p[1]+j<q.center[1]+15||t.cut[j*t.cols+i])continue;
      if(Math.min(t.heights[k],t.heights[k+1],t.heights[k+stride],t.heights[k+stride+1])<=water){
        if(begin===null)begin=j;
        end=j+1;
      }
    }
    if(begin===null)continue;
    const h=Math.min(1.12,water-t.base);
    B.box(id,v(x,t.p[1]+(begin+end)/2,water-h),1.001,end-begin+.052,h,'water',{physics:'water'});
    const r=B.rng(z.id,'shallows',i);
    const at=v(x,t.p[1]+end-.47,water);
    if(r>.54)B.box(id,move(at,0,0,.005),.27+.63*r,.057,.019,'foam',{angle:r*.52});
    if(marsh&&r>.3){
      for(let n=0;n<6;n++){
        const a=move(at,.39*Math.sin(n*5),.34*Math.cos(n),-.27);
        B.drum(id,a,.075,.032,.54+.68*B.rng(z.id,'reeds',i,n),n%3?'moss':'reed',4);
      }
    }else if(r<.12)B.drum(id,move(at,0,0,-.81),.68,.37,.93+r,'rock',6,{angle:r*9,physics:'solid'});
  }
}
// The geology of the two shores supplies the abutments. A low arch spans a real opening.
function arc(B,id,a,b,leftHeight,rightHeight,width){
  const {lerp,xy,v}=require('./space'),len=xy(a,b),phi=Math.atan2(b[1]-a[1],b[0]-a[0]);
  const depth=Math.min(len*.41,leftHeight-1.1,rightHeight-1.1);
  if(depth<1.25)return;
  for(const side of [-1,1]){
    const point=t=>{
      const p=lerp(a,b,t),u=2*t-1;
      return move(p,-side*width*.385*Math.sin(phi),side*width*.385*Math.cos(phi),-.37-depth*(1-Math.sqrt(Math.max(0,1-u*u))));
    };
    for(let i=0;i<12;i++){
      const p=point(i/12),q=point((i+1)/12);
      B.run(id,p,q,.46,.52,i%2?'stone':'pale',{physics:'solid'});
      if(i&&i%2===0) {
        const h=lerp(a,b,i/12)[2]-p[2]-.45;
        if(h>.14)B.solid(id,p,.4,.4,h,'stone');
      }
    }
  }
}
module.exports={extend,arc};
