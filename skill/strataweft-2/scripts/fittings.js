'use strict';
const {move,round}=require('./core');
const {Field}=require('./motion');
const {rect,intersects,xy}=require('./space');
function lineDistance(p,a,b){
 const x=b[0]-a[0],y=b[1]-a[1];
 const u=Math.min(1,Math.max(0,((p[0]-a[0])*x+(p[1]-a[1])*y)/(x*x+y*y||1)));
 return Math.hypot(p[0]-a[0]-u*x,p[1]-a[1]-u*y);
}
// Optional fittings must yield space to every designed walk and interaction, even when the gate is currently shut.
function fill(B,states,L,language){
 const {roles,uses,kit}=L.fittings,s=B.s,field=new Field(s),occupied=[];
 const legs=[];
 for(const e of s.edges){
   const ps=[s.nodes[e.a].at,...e.via,s.nodes[e.b].at];
   for(let i=1;i<ps.length;i++)legs.push([ps[i-1],ps[i]]);
 }
 const claims=Object.values(s.actions).map(x=>x.at);
 for(const [k,r] of Object.entries(states)){
   const t=r.values,match=Object.keys(uses).find(a=>a.split(' ').includes(r.ctx.purpose));
   if(!match||r.significance==='landmark')continue;
   const industrial=['truss','steel','girder','rib','shell','iron'].includes(t.support);
   for(const [j,role] of roles.entries()){
     const anchor=B.anchors.get(k+'.'+role);
     if(!anchor||!anchor.w||!anchor.d||s.entities[anchor.owner].kind!=='room')continue;
     let code=uses[match][j];
     if(industrial&&code==='hearth')code='console';
     if(!industrial&&code==='console')code='desk';
     if(r.ctx.reading){
       const equivalent={archive:'shelf',scales:'balance',gauge:'dial',valve:'pipe',gear:'wheel',altar:'niche',cot:'bunks',console:'dial'};
       const marker=equivalent[code]||code;
       const repeated=Object.values(s.entities).some(e=>e.site===k&&
         (e.role===marker||e.role===code||e.sample==='mark.'+marker));
       // An optional generic dressing must never re-create an omitted or
       // refused storytelling object under another name.
       const claims={scales:['measure','trade'],votive:['vow','offering','prayer'],gear:['repair','machine','power'],
         gauge:['measure','repair','power'],valve:['water','repair'],console:['compute','control']};
       const words=[...(r.ctx.activities||[]),...r.ctx.reading.signs];
       if(repeated||code==='archive'||claims[code]&&!claims[code].some(key=>words.includes(key)))continue;
     }
     const [label,en,why,base,w,d,h]=kit[code];
     const mat=industrial&&['timber','oak'].includes(base)?'metal':base;
     const dx=(anchor.w-w)*.5-.47,dy=(anchor.d-d)*.5-.41;
     if(dx<=.57||dy<=.4)continue;
     let pos;
     const side=B.rng('shelf',k,role)>.5?1:-1;
     for(const x of [side,-side])for(const y of [-1,1]){
       if(pos)break;
       const p=move(anchor.p,x*dx,y*dy),radius=Math.hypot(w,d)/2;
       if(occupied.some(o=>Math.abs(o.z-p[2])<h&&intersects(o.bounds,rect(p,w,d),.18)))continue;
       if(legs.some(([a,b])=>Math.min(a[2],b[2])<=p[2]+h+.14&&Math.max(a[2],b[2])>=p[2]-.85&&lineDistance(p,a,b)<radius+.34))continue;
       if(claims.some(q=>xy(q,p)<radius+.87&&Math.abs(q[2]-p[2])<h+1))continue;
       if([-1,0,1].some(l=>[-1,0,1].some(m=>field.collision(p[0]+l*w*.48,p[1]+m*d*.48,p[2]+.03,h,.068))))continue;
       pos=p;
     }
     if(!pos){
       const record=s.entities[anchor.owner];
       record.omissions=[...(record.omissions||[]),{name:label,why:'Свободный подход или доступ к устройству имеет приоритет.'}];
       continue;
     }
     const variant=['fitting',code,r.ctx.culture,r.ctx.horizon,mat,t.emblem].join(':');
     const name=language==='en'?en:label;
     s.samples[variant]??={ref:'fit.'+code,kind:code,name,creator:r.ctx.culture,horizon:r.ctx.horizon,material:mat,size:[w,d,h],motif:t.emblem};
     const id=B.entity('fit:'+k+'.'+role,'item',name,anchor.owner,pos,{variant,sample:'fit.'+code,role:code,origin:r.origin,
       creator:r.ctx.culture,users:r.ctx.culture,why,condition:'intact',properties:{material:mat,emblem:t.emblem,size:[w,d,h]},confidence:'proposal'});
     occupied.push({bounds:rect(pos,w,d),z:pos[2]});
     const back=pos[1]>anchor.p[1]?Math.PI:0;
     furnish(B,id,pos,code,w,d,h,mat,t,back);
   }
 }
}
function furnish(B,id,p,code,w,d,h,m,t,angle){
 const side=angle?-1:1;
 const box=(x,y,z,a,b,c,mat=m)=>B.box(id,move(p,x,y*side,z),a,b,c,mat);
 const drum=(z,a,b,c,mat=m)=>B.drum(id,move(p,0,0,z),a,b,c,mat,9);
 const disk=(z,mat='brass')=>B.detail(id,move(p,0,.035*side,z),'wheel',[w*.83,.18,.82],mat,{angle});
 B.solid(id,p,w*.94,d*.92,h*.84,m,{layer:'collision'});
 switch(code){
   case 'cabinet':B.detail(id,p,code,[w,d,h],m,{door:m,angle});break;
   case 'archive':case 'rack':
     for(const x of [-1,1])box(x*(w-.09)/2,0,0,.09,d,h);
     for(let i=0;i<4;i++){
       box(0,0,h*i/3,w,d,.078);
       if(i===3)break;
       for(let j=0;j<6;j++){
         const y=h*i/3+.08;
         box((j-2.5)*w*.146,0,y,code==='rack'?.07:w*.124,d*.67,.28+.035*((i+j)%3),code==='rack'?'iron':['red','teal','pale','brass'][(j+i)%4]);
       }
     }break;
   case 'urn':case 'votive':case 'valve':case 'gear':
     drum(0,w*.46,w*.42,h*.19);drum(h*.19,w*.26,w*.23,h*.43);
     if(code==='votive'){drum(h*.62,w*.18,w*.49,h*.31);drum(h*.93,w*.44,w*.44,h*.03,'water')}
     else if(code==='urn'){drum(h*.54,w*.24,w*.46,h*.18);drum(h*.72,w*.46,w*.24,h*.18);drum(h*.9,w*.31,w*.11,.12,'gold')}
     else disk(h*.35);
     break;
   case 'hearth':
     drum(0,.52,.49,.24);drum(.24,.38,.37,.044,'black');
     for(const x of [-.22,0,.22])box(x,0,.31,.13,.53,.19,'red');drum(.36,.25,.03,.25,'light');
     break;
   case 'scales':
     drum(0,.26,.21,.19,'iron');box(0,0,0,.078,.08,h);box(0,0,h-.14,w,.066,.09);
     for(const j of [-1,1]){
       box(j*w*.34,0,h-.52,.037,.046,.45);
       B.drum(id,move(p,j*w*.34,0,h-.56),.13,.21,.09,'brass');
     }break;
   case 'bier':case 'crate':case 'altar':
     box(0,0,0,w,d,h*.16,'base');box(0,0,h*.16,w*.91,d*.94,h*.59);box(0,0,h*.75,w,d,h*.17,t.lining);
     for(const j of [-1,1])box(j*w*.29,0,0,.063,d+.03,h*.93,code==='crate'?'iron':'brass');
     if(code==='altar')drum(h*.9,.12,.29,.23,'brass');
     break;
   default:{
     const top=['console','gauge'].includes(code)?.69:code==='bench'||code==='cot'?.39:.66;
     for(const x of [-1,1])for(const y of [-1,1])box(w*x*.41,d*y*.37,0,.12,.12,top);
     box(0,0,top-.04,w,d,.11);
     if(code==='desk')box(0,0,top+.075,w*.53,.37,.027,'pale');
     if(code==='gauge')for(const j of [-1,0,1])B.drum(id,move(p,j*.39,0,top+.08),.17,.13,.31+.09*j,'brass',7);
     if(code==='cot'){box(0,0,.48,w*.93,d*.94,.13,'fibre');box(-w*.32,0,.61,.4,d*.76,.087,'pale')}
     if(code==='bench')box(0,-d*.43,top,w,.068,.41);
     if(code==='console'){box(0,-.22,top,w,.24,.81);box(0,-.085,top+.11,w*.83,.094,.56,'glass');box(-.19,.1,top+.08,.71,.11,.053,'light')}
   }
 }
}
module.exports={fill,lineDistance};
