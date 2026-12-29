'use strict';
// Grids are partitions of load-bearing bays. A space may span several bays; holes are real voids.
// 0 approach, 1 principal use, 2 service, 3 secluded, 4 lateral. '.' open, '-' outside, '=' continuous hall.
const {round,check,move,own}=require('./core');
const {v,lerp}=require('./space');
const patterns={
 workshop:{rows:['-04','21B','C3D'],x:[.259,.47,.271],y:[.28,.414,.306],high:[1,4]},
 cross:{rows:['-0-','21'.concat('4'),'-3-'],x:[.28,.44,.28],y:[.29,.404,.306],high:[0,1,3]},
 hall:{rows:['20A','B14','-3-'],x:[.254,.49,.256],y:[.25,.5,.25],high:[1]},
 nave:{rows:['-0-','21'+'4','B=C','-3-'],x:[.25,.5,.25],y:[.21,.29,.27,.23],high:[1,3]},
 court:{rows:['20A','B.4','C13'],x:[.236,.53,.234],y:[.265,.443,.292],high:[1]},
 ring:{rows:['A0B','2.4','C13'],x:[.31,.38,.31],y:[.31,.38,.31],high:[3]},
 gallery:{rows:['-0A','B14','23-'],x:[.36,.337,.303],y:[.28,.342,.378],high:[0,1,4]},
 tower:{rows:['-0-','21'+'4','-3-'],x:[.24,.52,.24],y:[.237,.526,.237],high:[1]},
 vault:{rows:['-0-','214','A3B'],x:[.284,.432,.284],y:[.256,.389,.355],high:[]},
 terrace:{rows:['-0A','21'+'4','B3-'],x:[.314,.372,.314],y:[.32,.365,.315],high:[3]},
 cluster:{rows:['A0-','214','-3B'],x:[.289,.43,.281],y:[.3,.37,.33],high:[1,4]},
};
const extra=[['Тамбур','Vestibule'],['Галерея','Gallery'],['Кладовая','Store'],['Сени','Lobby'],['Рабочая площадка','Work platform'],['Внутренний двор','Courtyard']];
function partition(width,weights){let s=0;return [0,...weights.map(w=>round((s+=w)*width))]}
function cells(f,plan,front,english=false,mirror=false,custom){
  const spec=custom||patterns[plan.pattern];check(spec,f.id,'Нужен шаблон помещений');
  const {w,d,rise}=plan;
  const xx=partition(w,mirror?spec.x.slice().reverse():spec.x),yy=partition(d,spec.y);
  const grid=spec.rows.map(row=>(mirror?[...row].reverse():[...row]));
  const out=[],by={};
  let code=5;
  for(let j=0;j<grid.length;j++)for(let i=0;i<grid[j].length;i++){
    const c=grid[j][i];
    if(c==='-'||c==='=')continue;
    const role=/[0-4]/.test(c)?+c:code++;
    const last=grid[j+1]?.[i]==='='?j+2:j+1;
    const name=(f.rooms[role]||extra[c==='.'?5:(c.charCodeAt(0)-65)%5])[english?1:0];
    const p=move(front,(xx[i]+xx[i+1]-w)*.5,-(yy[j]+yy[last])*.5);
    const r={role,name,i,j,w:round(xx[i+1]-xx[i]),d:round(yy[last]-yy[j]),p,open:c==='.',high:spec.high.includes(role),
      rise:round(rise*(spec.high.includes(role)?1.32:c==='.'?1:.826)),adjacent:[]};
    out.push(r);by[role]=r;
  }
  for(const a of out)for(const b of out){
    if(a===b)continue;
    const dx=b.p[0]-a.p[0],dy=b.p[1]-a.p[1];
    if(Math.abs(Math.abs(dx)-(a.w+b.w)/2)<.002 && Math.abs(dy)<(a.d+b.d)/2-.01){
      const y0=Math.max(a.p[1]-a.d/2,b.p[1]-b.d/2),y1=Math.min(a.p[1]+a.d/2,b.p[1]+b.d/2);
      a.adjacent.push({target:b.role,axis:'x',side:Math.sign(dx),middle:v(a.p[0]+Math.sign(dx)*a.w*.5,(y0+y1)/2,front[2]),span:y1-y0});
    }else if(Math.abs(Math.abs(dy)-(a.d+b.d)/2)<.002&&Math.abs(dx)<(a.w+b.w)/2-.01){
      a.adjacent.push({target:b.role,axis:'y',side:Math.sign(dy),middle:v(a.p[0],a.p[1]+Math.sign(dy)*a.d*.5,front[2]),span:a.w});
    }
  }
  return {out,by};
}
function frame(B,id,p,len,h,wall,axis,opening=0,options={}){
  const {base=.25,gateMat='timber',mould='pale',...opts}=options;
  const strip=(offset,z,w,d,r,mat,extra={})=>{
    const [a,b]=axis==='y'?[w,d]:[d,w];
    B.solid(id,move(p,axis==='y'?offset:0,axis==='x'?offset:0,z),a,b,r,mat,{...opts,...extra});
  };
  if(!opening){strip(0,0,len,base,h,wall);return}
  const head=Math.min(h-.12,Math.max(1.6,Math.min(2.4,opening*1.23)));
  check(len>opening+.14&&head>1.02,id,'Слишком мало места для проёма / Narrow bay');
  for(const side of [-1,1]){
    strip(side*(len+opening)/4,0,(len-opening)/2,base,h,wall);
    strip(side*(opening+.14)/2,0,.14,base+.087,head,mould,{physics:'solid'});
  }
  strip(0,head,opening,base,h-head,wall);
  strip(0,head-.065,opening+.4,base+.14,.16,gateMat);
}
function entrance(B,k,face,p,width,r,room,gate){
  const policy=r.values,entrance=k+'.entry';
  const widthDoor=Math.min(width-.54,policy.clearAxis?2.72:2.1);
  const portal=B.entity('portal:'+k,'portal',policy.admission==='token'?'Знак допуска':'Главный вход',face,p,
    {properties:{width:widthDoor,threshold:policy.threshold,opening:policy.opening},why:r.ctx.purpose==='repair'?'Рабочий вход отделён от общей улицы.':'Главный подход выходит в передний двор.'});
  frame(B,portal,p,width,room.rise,policy.wall,'y',widthDoor,{mould:policy.lining});
  B.node(entrance,portal,move(p,0,-.46),'threshold');
  B.edge(k+'.entry',k+'.door',entrance,portal,[p],gate?{needs:[gate]}:{});
  if(gate){
    const sign=B.entity('bar:'+k,'gate','Решётка дома',portal,p,
      {...r.office,why:'Доступ через порог даёт знак, который можно получить до входа.',requires:[gate]});
    B.solid(sign,move(p,0,0,.003),widthDoor,.21,2.05,'gate',{hide:gate,physics:'barrier'});
    for(let n=0;n<7;n++)B.box(sign,move(p,(n-3)*widthDoor/7,.123,0),.067,.11,2.04,'iron',{hide:gate});
    B.detail(sign,move(p,0,.23,1.03),'seal',[.46,.11,.65],'brass',{hide:gate});
  }
  return portal;
}
function roof(B,id,r,c,p,w,d,h,o={}){
  const t=r.values,angle=t.pitch,tall=round(Math.min(2.7,.5*Math.min(w,d)*angle));
  const opts={layer:'roof',...o};
  const shape=r.family.pattern==='vault'?'barrel':t.silhouette==='dome'&&c.high?'cupola':
    ['module','plant','stack','nested','terrace'].includes(t.silhouette)||angle<.28?'flat':
    (r.family.pattern==='tower'&&c.high)||['camp','mound','needle'].includes(t.silhouette)?'hip':'gable';
  const b=t.overhang||.26;
  B.box(id,move(p,0,0,h-.08),w+.18,d+.18,.19,t.lining,{physics:'floor',...opts});
  B.part(id,'roof',move(p,0,0,h+.08),t.roof,{size:v(w+2*b,d+2*b,tall),shape,along:d>=w,trim:t.lining},opts);
  return tall;
}
function facade(B,id,r,c,middle,len,axis,side,h){
  const t=r.values,span=Math.min(h*.53,1.52);
  const n=Math.max(1,Math.floor((len-.3)/t.bay));
  const depth=.16;
  for(let i=0;i<n;i++){
    let shift=((i+.5)/n-.5)*len;
    const band=['strip','monitor','atrium'].includes(t.light)||t.opening==='band';
    const high=['well','clerestory'].includes(t.light);
    const p=move(middle,axis==='y'?shift:side*depth,axis==='x'?shift:side*depth,h*(high?.61:.39));
    const ww=Math.min(len/n*(band?.78:t.opening==='slit'?.19:.48),band?2.32:1.36);
    B.detail(id,p,t.screen?'screen':'window',[ww,.095,(high||band?span*.59:span)],['fire','hearth','lamp'].includes(t.light)?'light':'glass',
      {angle:axis==='x'?Math.PI*.5:0,form:t.opening,trim:t.lining,light:t.light});
  }
  const [w,d]=axis==='y'?[len,.44]:[.44,len];
  B.box(id,move(middle,0,0,h-.37),w,d,.18,t.lining);
  B.box(id,move(middle,0,0,-.24),w+.06,d+.06,.62,'base');
}
module.exports={patterns,cells,frame,entrance,roof,facade};
