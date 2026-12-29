'use strict';
const {move,round,vec,check}=require('./core');
const {v,xy,lerp}=require('./space');
const {roof}=require('./rooms');
// Emblems and secondary buildings are authored in the model. A viewer only tessellates their named parts.
function dressPortal(B,r,q,b){
 if(!b.by?.[0]||r.significance==='landmark'||!b.by[0].adjacent)return;
 const k=q.id,t=r.values,c=b.by[0],p=move(c.p,0,c.d/2),w=c.w,h=c.rise;
 const z=t.clearAxis?2.4:Math.min(2.4,h-.12);
 const id=B.entity('front:'+k,'finish','Лицо · '+r.ctx.name,c.face,p,{why:r.ctx.reason||r.family.requires,
   properties:{opening:t.opening,threshold:t.threshold,emblem:t.emblem,support:t.support,light:t.light}});
 const ceremonial=t.spire||t.approach==='paired',engineer=['repair','work','industry','science','supply'].includes(r.ctx.purpose);
 for(const s of [-1,1]){
   const dx=s*(w*.5-.27);
   if(Math.abs(dx)>1.54){
     const a=move(p,dx,.19);
     if(['column','post','pole','shell','pier','rib'].includes(t.support)){
       B.drum(id,a,.28,t.support==='pole'?.112:.225,h*.78,['post','pole'].includes(t.support)?'oak':t.wall,t.support==='column'?10:6,{physics:'solid'});
     }else{
       B.solid(id,a,.46,.58,h*.78,['girder','steel','truss','iron'].includes(t.support)?'iron':'base');
       if(t.support==='brace'||t.support==='frame')B.run(id,move(a,0,.28,h*.46),move(a,-s*.75,.28,h*.74),.135,.19,'timber');
     }
     B.box(id,move(a,0,.09,.08),.68,.82,.52,'pale');
     B.box(id,move(a,0,0,h*.76),.69,.78,.29,t.lining);
     B.box(id,move(a,0,0,h*.79),.37,.44,h*.21,'pale');
     if(ceremonial)B.drum(id,move(a,0,0,h-.16),.54,.018,1.28,t.roof,6);
   }
   if(w>5.22){
     const x=s*w*.323;
     const tower=move(p,x,.19,h*.18);
     B.detail(id,tower,t.screen?'screen':'window',[Math.min(w*.111,1.25),.12,h*.54],'glass',{form:t.opening,trim:t.lining});
     if(ceremonial){
       const a=move(p,s*1.67,.29);
       B.drum(id,a,.24,.21,h*.655,'pale',8,{physics:'solid'});
       for(let m of [.09,.62])B.drum(id,move(a,0,0,h*m),.315,.315,.21,'brass');
     }
   }
 }
 if(ceremonial&&h>3.7){
   const pos=move(p,0,.32,Math.min(h*.63,4.3));
   B.detail(id,pos,'rose',[1.77,.39,1.77],'gold',{trim:t.roof,emblem:t.emblem});
   B.detail(id,move(p,0,.29,2.2),'arch',[3.62,.31,1.58],'pale',{trim:'brass'});
   B.box(id,move(p,0,.28,h*.88),w+.22,.44,.16,'pale');
   for(let i=0;i<Math.floor(w*2);i++)B.box(id,move(p,i*.5-(w/2-.26),.3,h*.84),.26,.29,.23,'brass');
 }else if(engineer){
   B.box(id,move(p,0,.21,h*.78),w,.29,.145,'iron');
   if(h>2.7)B.detail(id,move(p,0,.36,h*.76),'wheel',[.85,.18,.85],'brass');
   if(r.ctx.purpose==='work'||r.ctx.purpose==='industry'){
     const top=move(b.center,-r.family.span[0]*.25,0);
     for(const j of [-1,1]){
       const a=move(top,0,1.39*j);
       B.drum(id,a,.79,.49,h*2.64,'brick',9,{layer:'roof'});
       B.drum(id,move(a,0,0,h*2.59),.63,.58,.43,'iron',9,{layer:'roof'});
     }
   }
 }
 if(['portico','arcade','porch','loading','dock'].includes(t.threshold)){
    const industrial=['dock','loading'].includes(t.threshold),depth=industrial?1.68:.93;
    const z=Math.max(2.22,Math.min(h-.26,2.81));
    if(!ceremonial){
      B.box(id,move(p,0,depth*.45,z),Math.min(w+.15,4.37),depth,.17,industrial?'iron':t.lining);
      for(const s of [-1,1])B.run(id,move(p,s*1.19,.12,z-.63),move(p,s*1.19,depth*.79,z),.11,.14,t.lining);
    }
 }else if(['airlock','lock'].includes(t.threshold)){
    for(const s of [-1,1])B.solid(id,move(p,s*1.47,.39),.19,.87,2.57,'steel');
    B.box(id,move(p,0,.42,2.55),3.08,.99,.22,'metal');
    B.box(id,move(p,0,.94,2.57),1.31,.026,.074,'light');
 }
 if(t.trace&&r.history.length>1){
   const old=r.history[0],a=move(p,-Math.min(1.87,w*.41),.42,.44);
   const tag=B.entity('scar:'+k,'marker','Клеймо под облицовкой',id,a,
     {origin:old.from,why:r.log.find(d=>d.applied.trace)?.reason,properties:{former:old.name,relation:t.trace}});
   B.box(tag,a,.64,.12,.52,'iron');
   for(const s of [-1,1])B.box(tag,move(a,.12*s,.076,.13),.057,.05,.24,'brass');
 }
 if(t.clearAxis){
   const band=B.entity('votive:'+k,'motif','Полоса шествия',b.ext,move(q.center,0,1.8,.116),
     {why:t.approach==='paired'?'К середине ведёт полоса потёртого камня. По краям стоят чаши приношений.':'Широкая полоса указывает направление общего шествия.',origin:r.origin});
   for(const s of [-1,1]){
     for(let n=0;n<7;n++)B.box(band,move(q.center,s*.82,.23+.38*n,.118),.145,.322,.028,'brass');
     if(w>7&&t.approach==='paired'){
       const a=move(p,s*2.36,.88);
       B.drum(band,a,.38,.29,1.11,'stone',8,{physics:'solid'});
       B.drum(band,move(a,0,0,1.11),.19,.55,.37,'gold',9);
       B.drum(band,move(a,0,0,1.49),.495,.48,.023,'water',9);
     }
   }
 }
}
function chapel(B,id,p,w,d,h,t,role){
 B.solid(id,p,w,d,h,t.wall);
 B.box(id,move(p,0,0,-.19),w+.19,d+.19,.52,'base');
 B.box(id,move(p,0,0,h-.23),w+.25,d+.28,.18,t.lining);
 for(const s of [-1,1])for(const a of [-1,1]){
   B.box(id,move(p,s*(w*.5-.09),a*(d*.5-.09)),.26,.26,h+.13,t.lining);
   B.detail(id,move(p,s*.24*w,d*.5+.055,h*.42),'window',[w*.19,.09,h*.33],'glass',{trim:t.lining,form:t.opening});
 }
 B.box(id,move(p,0,d/2),1.09,.14,1.57,'timber');
 B.box(id,move(p,0,d/2+.12,1.57),1.26,.29,.18,'pale');
 B.part(id,'roof',move(p,0,0,h),t.roof,{shape:t.pitch<.29?'flat':role==='ossuary'?'barrel':'gable',
   size:v(w+.6,d+.69,Math.min(w*.5*t.pitch,h*.68)),trim:t.lining,along:d>w},{layer:'roof'});
}
function town(B,r,q,b){
 const k=q.id,t=r.values,purpose=r.ctx.purpose;
 if(!['worship','burial','supply','work','repair','store'].includes(purpose))return;
 const zone='zone:'+k;
 const burial=purpose==='burial',temple=purpose==='worship';
 const form=B.s.sites.find(s=>s.id===k).programme;
 const angle=temple?1:-1;
 const x=angle*(q.half-6.37),anchor=move(q.center,x,-form.d*.57);
 const sub=B.entity('precinct:'+k,'precinct',burial?'Поле захоронений':temple?'Дома хранителей':'Двор снабжения',zone,anchor,
   {origin:r.origin,creator:r.builder,users:r.ctx.culture,why:burial?'Плиты стоят на сухой стороне усыпальницы. К нижнему рычагу ведёт другая сторона.':
     temple?'Хранители живут у начала пути и готовят процессии на виду у всех.':'Здесь сохранились места обслуживания и укрытие припасов.',
   properties:{detail:'landmark',patron:r.ctx.patron||t.patron}});
 if(burial){
   const side=b.portals?.lower? -b.portals.lower.side:-1;
   const site=move(q.center,side*(q.half-6),-form.d*.58);
   B.s.entities[sub].at=site;
   for(const u of [-1,0,1])for(let n=0;n<4;n++){
     const a=move(site,u*1.88,(n-1.5)*2.54);
     const id=B.entity('grave:'+k+'.'+(u+1)+'.'+n,'marker','Плита хранителя',sub,a,
       {why:'Прежнюю меру повторяют на торце надгробия. Плиты обращены к проходу.'});
     B.solid(id,a,.91,1.87,.138,'stone');
     B.solid(id,move(a,0,-.76),.86,.22,.97,'pale');
     B.drum(id,move(a,0,-.76,.92),.45,.12,.34,'stone',4);
     B.box(id,move(a,0,-.6,.69),.34,.05,.097,'brass');
   }
   const ref=move(site,0,-7.32),oss=B.entity('ossuary:'+k,'landmark','Хранилище плит',sub,ref,{why:'Высокий цоколь выше мокрого края поля.'});
   chapel(B,oss,ref,4.61,3.7,2.96,t,'ossuary');
   for(const n of [-1,1]){
     const a=move(site,n*3.13,1.7);
     B.detail(sub,a,'fir',[1.56,1.63,6.4],'pine');
     B.drum(sub,a,.24,.19,2.44,'bark',6,{physics:'solid'});
   }
 }else{
   const count=temple?4:2;
   const side=angle;
   for(let i=0;i<count;i++){
     const p=move(q.center,side*(q.half-6.9+(i%2)*1.61),-5.6-i*4.68);
     const w=3.95+1.96*B.rng('annex',k,i),d=3.54+.44*B.rng('wing',k,i);
     const h=2.46+1.9*B.rng('storey',k,i);
     const name=(temple?['Караульня процессии','Дом хранителя','Дом подношений','Архив обетов']:['Кладовая оснастки','Дом смены'])[i];
     const id=B.entity('wing:'+k+'.'+i,'landmark',name,sub,p,{why:i?'Соседствует с главным местом по назначению двора.':'Привратник видит подход.',properties:{width:w,depth:d,rise:h,significance:'landmark'}});
     chapel(B,id,p,w,d,h,{...t,roof:i%2?t.roof:temple?'tile':'zinc'});
     B.box(id,move(p,w*.31,-d*.24,h-.12),.54,.63,1.68,'brick',{layer:'roof'});
   }
   if(temple){
     const a=move(q.center,-q.half+5.4,-7.2);
     const id=B.entity('belfry:'+k,'landmark','Башня созыва',sub,a,
       {why:'Сигнал начала процессии должен быть виден с нижнего берега.'});
     bell(B,id,a,12.63,t);
   }
 }
}
function bell(B,id,p,h,t){
 B.drum(id,p,2.04,1.37,h*.65,'stone',8,{physics:'solid'});
 for(const level of [.09,.58,.65,.83])B.drum(id,move(p,0,0,h*level),1.66,1.76,.29,'pale',8);
 for(let j=0;j<8;j++){
   const a=j*Math.PI/4;
   const q=move(p,1.32*Math.cos(a),1.32*Math.sin(a),h*.65);
   B.drum(id,q,.185,.151,h*.19,'timber',6);
 }
 B.drum(id,move(p,0,0,h*.688),.74,.39,h*.105,'brass');
 B.drum(id,move(p,0,0,h*.85),2.23,.066,h*.296,t.roof,8,{layer:'roof'});
 B.drum(id,move(p,0,0,h*1.14),.25,.06,1.03,'brass',8,{layer:'roof'});
}
module.exports={town,dressPortal,chapel,bell};
