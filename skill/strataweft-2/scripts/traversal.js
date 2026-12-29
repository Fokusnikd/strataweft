'use strict';
// Small isolated capability fixtures. Never use an ability budget to justify a mandatory route.
const {Field, Walker, R, SPEED, JUMP, DASH}=require('./motion');
const {asset,round,check}=require('./core');
const cases=asset('traversal');
function platforms(gap){
  return {parts:[{owner:'launch',type:'box',p:[-2,0,-1],size:[4,3,1],physics:'floor'},
    {owner:'landing',type:'box',p:[gap+2.5,0,-1],size:[5,3.5,1],physics:'floor'}],terrain:[],actions:{}};
}
function simulate(test,{dt=1/60,back=.4,shift=0,lateral=0,heading=0,jumps=test.jumps,dashes=test.dashes}={}){
  const f=new Field(platforms(test.gap)),w=new Walker(f,[-back,lateral,0],{jumps,dashes});
  const dx=Math.cos(heading),dy=Math.sin(heading);
  let cursor=0,denied=0,used=0,highest=0;
  for(let i=0;i<=3/dt;i++){
    while(cursor<test.actions.length){
      const [verb,t]=test.actions[cursor];
      if(i*dt<t+(t?shift:0)-1e-8)break;
      const success=verb==='jump'?w.jump():w.dash(dx,dy);
      cursor++;if(success)used++;else denied++;
    }
    w.tick(dt,dx,dy);
    highest=Math.max(w.p[2],highest);
    if(w.falls)break;
    if(!w.flying&&w.p[0]>=test.gap){
      const margin=Math.min(w.p[0]-test.gap, test.gap+5-w.p[0], 1.75-Math.abs(w.p[1]))-R;
      return {ok:true,position:w.p.map(round),margin:round(margin),highest:round(highest),denied,used};
    }
  }
  return {ok:false,position:w.p.map(round),margin:null,denied,used};
}
function exercise(){
  return cases.map(t=>{
    const batch=[];
    for(const dt of [1/30,1/60,1/120])for(const back of [.24,.39,.53])
      for(const shift of [-.065,0,.065])for(const h of [-1,0,1]){
        const r=simulate(t,{dt,back,shift,lateral:h*.24,heading:h*.055});
        check(r.ok&&!r.denied&&r.margin>=.3,t.id,'Нет ожидаемого запаса на посадке / Insufficient clearance '+JSON.stringify({dt,back,shift,h,r}));
        batch.push(r);
      }
    const lower=[];
    for(const key of ['jumps','dashes'])if(t[key]){
      const missing=simulate(t,{[key]:t[key]-1});
      check(!missing.ok,t.id,'Проход удался с меньшими возможностями / Unexpected access');
      lower.push(key);
    }
    return {id:t.id,gap:t.gap,jumps:t.jumps,dashes:t.dashes,landings:batch.length,
      margin:Math.min(...batch.map(a=>a.margin)),insufficient:lower};
  });
}
module.exports={exercise,simulate,cases,platforms};
