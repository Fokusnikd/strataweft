'use strict';
const {move,round}=require('./core');
const {navRule}=require('./layers');
// A high public hall can support an actual upper return. Keep both stairs outside
// the processional axis. The transverse passage must fit below the stair soffit.
function loft(B,r,q,b,inside,c,stats){
  const t=r.values,k=q.id;
  if(!inside||c.open||!c.high||r.significance!=='full'||t.levels<2||!['nave','cross','hall','gallery'].includes(r.family.pattern))return;
  if(c.w<8.65||c.d<8.33||c.rise<5.22){
    B.alert(b,'Высокий зал не оставляет места для двух маршей и прохода под ними. Верхние помещения не выводятся из одного профиля.','levels');
    return;
  }
  const width=c.w-.68,depth=1.82,dx=width/2-1.06;
  const at=(x,y,h=0)=>move(c.p,x,y,h);
  const long=c.adjacent.some(x=>x.axis==='x'&&x.span<c.d-.02);
  let y=-c.d/2+1.29,head=y+depth/2,y0=c.d/2-.95;
  if(long){
    y0=-.55;head=Math.max(y0-6.1,head);y=head-depth/2;
    if(y0-head<4.32)return;
  }
  const rise=Math.min(round((y0-head)*.547),3.3);
  const crossings=c.adjacent.filter(a=>a.axis==='x').map(a=>a.middle[1]-c.p[1]);
  if(crossings.some(h=>h>=head-.34&&h<=y0+.36&&rise*(y0-h)/(y0-head)<1.58))return;
  if(!long&&(rise*y0/(y0-head))<1.52)return;
  const p=at(0,y,rise);
  const sacred=r.ctx.purpose==='worship';
  const level=B.entity('level:'+k+'.1','level',sacred?'Хоры':'Верхняя галерея',inside,p,
    {level:1,why:sacred?'Участники видят общий обряд сверху, не перекрывая проход служителям.':'Наблюдение за работой отделено от движения внизу.'});
  const owner=B.entity('gallery:'+k,'room',sacred?'Место певчих':'Обход над залом',level,p,{role:'gallery',
    why:'Два марша выходят к разным сторонам зала. Поперечный проход под ними свободен.',
    properties:{width,depth,clearHeight:round(c.rise-rise),light:t.light,lining:t.lining}});
  navRule(B,require('./library').library(),'route.height',{upper:true,reachable:true},owner);
  B.floorAt(owner,p,width,depth,t.lining,.24);
  B.node(k+'.loft',owner,p,'loft');
  B.slot(k,'loft',{node:k+'.loft',owner,p,w:width,d:depth});
  B.solid(owner,at(0,head-.12,rise),width-4.27,.14,.69,'timber');
  B.box(owner,at(0,head-.12,rise+.68),width-4.16,.2,.078,'brass');
  for(const side of [-1,1]){
    const x=side*dx,a=at(x,y0),b1=at(x,head,rise),b2=at(x,y,rise);
    const stair=B.entity('stair:'+k+'.'+side,'stairs',side<0?'Западный марш':'Восточный марш',level,a,
      {why:'Сход к боковой части зала.',connects:[owner,c.host],properties:{rise,run:round(y0-head)}});
    B.path(stair,[a,b1],1.68,'oak',{stairs:true,t:.123});
    for(const mirror of [-1,1]){
      B.run(stair,move(a,mirror*.79,0,.63),move(b1,mirror*.79,0,.63),.094,.11,t.lining,{physics:'barrier'});
      for(let j=1;j<=6;j++)B.drum(stair,at(x+mirror*.79,y0+(head-y0)*j/6,rise*j/6),.046,.062,.65,'timber');
    }
    const pier=at(x,y);
    B.drum(owner,pier,.21,.18,rise,'stone',8,{physics:'solid'});
    B.drum(owner,move(pier,0,0,rise-.44),.19,.34,.21,'pale');
    const start=k+'.flight.'+side;
    B.node(start,stair,at(x,y0+.33),'stair');
    B.edge(start,c.node,start,stair,[at(0,y0+.33)]);
    B.edge(k+'.ascent.'+side,start,k+'.loft',stair,[a,b1,b2]);
  }
  B.focus(owner,B.s.entities[owner].name,move(p,0,1.9,-.42),.23,-.89,18);
  stats.floors+=width*depth;
}
module.exports={loft};
