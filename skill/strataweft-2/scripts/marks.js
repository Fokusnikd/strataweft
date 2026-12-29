'use strict';
const {check,move,round}=require('./core');
const {Field}=require('./motion');
const {xy}=require('./space');
const {lineDistance}=require('./fittings');
const slots=['entry','heart','service','inner','side'];
const host={
  street:'door',yard:'square',ground:'entry',wall:'side',threshold:'entry',room:'heart',
  court:'square',facade:'door',building:'entry',interior:'inner',opening:'side',lookout:'square'
};
// Low-poly working models. Every shape is expressed with portable primitives.
// Local damage and the identity of the original workshop live on the instance.
function draw(B,id,p,code,size,m,condition){
 const [w,d,h]=size,old=condition==='remnant',accent=old?'silt':'brass';
 const pt=(x,y,z)=>move(p,w*x,d*y,h*z);
 const box=(x,y,z,W,D,H,mat=m)=>B.box(id,pt(x,y,z),w*W,d*D,h*H,mat);
 const post=(x,z=.04,H=.87,W=.105)=>box(x,0,z,W,.7,H);
 const top=(z=.86,W=1)=>box(0,0,z,W,.97,.11);
 const pot=(z,r,R,H,mat=m)=>B.drum(id,pt(0,0,z),Math.min(w,d)*r,Math.min(w,d)*R,h*H,mat,10);
 const rail=(x,y,z,X,Y,Z,W=.09,mat=m)=>B.run(id,pt(x,y,z),pt(X,Y,Z),d*W,h*.09,mat);
 const signs=[-1,1];
 const disk=(x,z,s=.81)=>B.detail(id,pt(x,.12,z),'wheel',[s*w,d*.28,s*h],m);
 if(code!=='mat')box(0,0,0,.96,.92,.067,m);
 switch(code){
  case 'bench':case 'table':case 'desk':case 'bunks':case 'seats':
   for(const j of signs)post(j*.39,.06,.62);
   top(.64);
   if(code==='bunks'){box(0,0,.75,.96,.89,.21,'pale');box(.32,0,.94,.23,.68,.06,'rug')}
   else if(code==='seats')box(0,-.36,.47,1,.14,.53,'timber');
   else if(code==='bench'){box(.21,0,.75,.26,.5,.21,'iron');box(-.21,0,.75,.36,.16,.15,accent)}
   else for(let i=0;i<3;i++)box(-.26+i*.26,0,.75,.22,.6,.08+i*.065,code==='table'?'clay':'pale');
   break;
  case 'flame':case 'niche':case 'arch':
   for(const j of signs)post(j*.38,.06,.71,.22);
   top(.76);top(.87,.73);
   if(code!=='arch')box(0,-.28,.05,.64,.14,.73,'basalt');
   if(code==='niche')box(0,0,.12,.41,.58,.45,'pale');
   if(code==='flame')pot(.09,.28,.12,.31,old?'basalt':'gold');break;
  case 'crate':case 'chest':case 'patch':
   for(let i=0;i<3;i++)box(0,0,.08+i*.29,.98,.95,.27,code==='patch'&&i===2?'stone':m);
   if(code==='chest')B.detail(id,pt(0,0,0),'chest',size,m);
   for(const j of signs)box(j*.3,0,.06,.06,1,.94,code==='patch'?'pale':'iron');break;
  case 'jetty':case 'steps':case 'plinth':
   for(let i=0;i<4;i++)box(0,code==='steps'?-i*.109:0,.069+i*.23,code==='steps'?1:1-i*.184,1-i*.216,.228,i===3?accent:m);
   break;
  case 'hoist':case 'press':case 'truss':case 'awning':
   for(const s of signs)post(s*.412,.05,.83);
   top(.86);
   if(code==='hoist'){box(0,0,.45,.62,.61,.22,'oak');disk(0,.48,.58)}
   if(code==='press'){box(0,0,.47,.63,.93,.1,accent);post(0,.58,.3);box(0,0,.11,.65,.85,.13,'oak')}
   if(code==='truss')for(const s of signs)rail(-.4*s,0,.17,.4*s,0,.79,.3);
   if(code==='awning')for(let i=0;i<6;i++)box(-.416+.166*i,0,.961,.167,1,.039,i%2?'pale':'red');
   break;
  case 'crest':case 'stone':case 'stamp':case 'mast':
   post(0,.06,.83,code==='mast'?.18:.68);top(.87,.8);
   if(code==='crest'||code==='stamp')B.detail(id,pt(0,.4,.46),'seal',[.68*w,.2*d,.39*h],accent);
   if(code==='mast')box(.22,0,.62,.5,.11,.24,old?'silt':'red');
   if(code==='stone')for(const x of signs)box(.137*x,.365,.4,.06,.05,.28,'basalt');break;
  case 'wheel':case 'dial':post(0,.05,.51,.23);disk(0,.51,.92);break;
  case 'basin':case 'hearth':case 'well':
   pot(.07,.48,.5,.57);pot(.64,.49,.49,.13,'pale');
   pot(.772,.4,.4,.025,old?'silt':code==='hearth'?'red':code==='well'?'basalt':'water');
   if(code==='hearth')for(const j of signs)rail(-.24,.21*j,.93,.24,-.21*j,.93,.13,'oak');
   if(code==='well')for(const j of signs)post(j*.35,.77,.23);
   break;
  case 'channel':
   for(const y of signs)box(0,.38*y,.06,1,.21,.91);
   box(0,0,.42,1,.55,.09,old?'silt':'water');break;
  case 'rack':case 'shelf':
   for(const j of signs)post(j*.44);
   for(let i=0;i<4;i++){
     top(.07+i*.265);
     if(i===3)continue;
     for(let j=0;j<4;j++)box(-.29+j*.19,0,.18+i*.265,.16,.62,.147,code==='rack'?j?'iron':accent:j%2?'clay':'pale');
   }break;
  case 'pipe':
   pot(.05,.25,.25,.82);pot(.57,.36,.36,.16,accent);
   box(.18,0,.81,.65,.47,.165);break;
  case 'cloth':case 'screen':case 'grille':case 'posts':
   for(const i of signs)post(i*.44,.06,.91);top(.77);
   if(code!=='posts')for(let i=-3;i<=3;i++)box(i*.101,0,.08,code==='grille'?.046:.09,.28,.73,code==='grille'?m:i%2?accent:code==='screen'?'pale':'teal');
   break;
  case 'garden':
   pot(.04,.33,.46,.41);
   for(const x of [-.27,0,.27])B.drum(id,pt(x,0,.41),d*.214,d*.062,h*(x?.35:.58),old?'reed':'moss',6);
   break;
  case 'balance':
   post(0);top(.78);for(const j of signs){post(j*.33,.44,.4,.04);box(j*.33,0,.4,.27,.78,.07,'iron')}break;
  case 'mat':
   box(0,0,0,1,1,.57,m);for(const y of signs)box(0,y*.394,.57,1,.059,.4,accent);break;
  default:check(false,id,'Нет способа построить этот предмет');
 }
 if(old)box(-.15,0,.12,.45,.99,.17,'silt');
}
function supports(B,k,role){
 if(role.startsWith("service.")&&B.anchors.has(k+"."+role))return [{...B.anchors.get(k+"."+role),name:role}];
 const order=[role,...(slots.includes(role)?['heart','service','side','entry','inner']:[]),'square','door'];
 return [...new Set(order)].map(name=>({...B.anchors.get(k+'.'+name),name})).filter(a=>a.owner);
}
function room(B,field,k,row,template,walks,claims,used){
 for(const a of supports(B,k,row.role)){
   const w=a.w||4.3,d=a.d||4.3;
   for(const factor of [1,.76,.51]){
     const size=template.size.map(n=>round(n*factor));
     const [W,D,H]=size,r=Math.hypot(W,D)*.5;
     const dx=w*.5-W*.5-.39,dy=d*.5-D*.5-.33;
     if(dx<=.15||dy<=.15)continue;
     for(const [u,v] of [[1,1],[-1,1],[1,-1],[-1,-1],[.63,-1],[-.63,-1],[-1,.56],[1,.56],[1,-.55],[-1,-.55]]){
       const p=move(a.p,u*dx,v*dy);
       if(walks.some(([x,y])=>Math.min(x[2],y[2])<p[2]+H+.19&&Math.max(x[2],y[2])>p[2]-1.01&&lineDistance(p,x,y)<r+.29))continue;
       if(claims.some(x=>Math.abs(x[2]-p[2])<H+1&&xy(x,p)<r+.8))continue;
       if(used.some(v=>xy(v.at,p)<v.r+r+.06&&Math.abs(p[2]-v.at[2])<Math.max(H,v.h)))continue;
       const z=field.floor(...p.slice(0,2),p[2]+.14).z;
       if(Math.abs(z-p[2])>.2)continue;
       p[2]=round(z);
       if([-1,0,1].some(i=>[-1,0,1].some(j=>{
          const x=p[0]+i*W*.47,y=p[1]+j*D*.47;
          return Math.abs(field.floor(x,y,z+.15).z-z)>.18||field.collision(x,y,z+.026,H,.087);
       })))continue;
       return {at:p,r,h:H,host:a,size,factor};
     }
   }
 }
}
function place(B,states,L,language){
 const s=B.s,field=new Field(s),walks=[],used=[],claims=Object.values(s.actions).map(x=>x.at);
 for(const e of s.edges){
   const ps=[s.nodes[e.a].at,...e.via,s.nodes[e.b].at];
   for(let i=1;i<ps.length;i++)walks.push([ps[i-1],ps[i]]);
 }
 for(const [k,r] of Object.entries(states)){
   const b=s.entities['building:'+k],f=r.brief,base=L.cards[r.type];
   b.applications=[];
   const rows=[{ref:r.type,role:slots[f.slot],mark:f.mark,why:r.ctx.reason||base?.form_ru||r.family.requires,
     target:'programme',activity:f.jobs,by:r.builder}];
   const applied=new Map();
   for(const x of r.ctx.practices){
     if(x.omit)continue;
     const {suits,receiver}=require('./evidence');
     const scope=(r.ctx.services||[]).find(t=>receiver(t,L.hands[x.ref],x.causes)&&!suits(r.ctx.purpose,L.hands[x.ref]));
     const key=(scope?.id||x.target)+'-'+x.mark+'-'+(x.mode==='trace'?'trace':'current');
     if(applied.has(key)){
       const earlier=applied.get(key);earlier.refs.push(x.ref);
       earlier.causes=[...new Set([...(earlier.causes||[]),...(x.causes||[])])].sort();
       continue;
     }
     const row={...x,role:scope?.id||host[x.target]||'heart',refs:[x.ref],stable:r.ctx.reading&&x.auto?'use.'+key:null};
     applied.set(key,row);rows.push(row);
   }
   for(const a of r.ctx.services||[]){
     const same=rows.find(q=>q.mark===a.mark&&q.mode!=='trace'&&!q.service&&
         (q.role===a.id||a.kind==='linked'||a.kind==='shared'));
     if(same){same.service=a;continue}
     rows.push({ref:a.id,role:a.id,why:a.why,service:a,causes:a.facts,mark:a.mark,activity:[a.purpose],by:r.ctx.patron||r.ctx.culture,
       target:'service',refs:[]});
   }
   require('./equipment').provision(r,rows,language);
   rows.push(...require('./capability').requests(r,k,language));
   for(const row of rows){
     const ref=row.ref,symbol=L.markers[row.mark],loc=room(B,field,k,row,symbol,walks,claims,used);
     const record={ref,refs:row.refs||[ref],target:row.target,mark:row.mark,requested:row.role,why:row.why};
     b.applications.push(record);
     if(!loc){
       record.status='conflict';record.reason='Нет свободного места при сохранении опор и пути.';
       B.alert(b.id,record.reason,ref);continue;
     }
     used.push(loc);
     const {host:a,at,size,factor}=loc;
     const inherited=row.mode==='trace'||['ruin','closed'].includes(r.ctx.status);
     const condition=inherited?'remnant':'intact';
     const code=row.mark,variant=['mark',code,r.ctx.culture,r.ctx.horizon,symbol.mat,r.values.emblem].join(':');
     const tutor=row.operation==='teach'&&r.ctx.purpose==='knowledge';
    const name=row.label||row.service?.name||(tutor?(language==='en'?'Teaching desk':'Стол наставника'):language==='en'?symbol.en:symbol.ru);
     s.samples[variant]??={ref:'mark.'+code,kind:code,creator:r.ctx.culture,name,material:symbol.mat,horizon:r.ctx.horizon,size:symbol.size,motif:r.values.emblem};
     const id=B.entity('mark:'+k+'.'+(row.stable||ref),'item',name,a.owner,at,{role:code,why:row.why,condition,origin:r.ctx.from,
       creator:r.ctx.culture,users:r.ctx.culture,variant,sample:'mark.'+code,confidence:'proposal',
       properties:{support:a.name,job:row.skills||f.jobs,by:row.by,size,factor,material:symbol.mat,
          ...(row.function?{function:row.function}:{})},evidenceRefs:record.refs});
     const shifted=row.role!==a.name;
     Object.assign(record,{actual:a.name,entity:id,factor,status:shifted||factor<1?'adapted':'exact',
       reason:shifted?'Ближайшая доступная площадка, свободная от проходов.':factor<1?'Уменьшено до свободного пролёта.':'На месте назначения.'});
     if(r.ctx.reading){
        s.entities[id].causes=row.causes||[];
        record.causes=row.causes||[];
        record.node=a.node;
      }
      require('./capability').annotate(s.entities[id],row);
      if(row.service){
        const a=s.entities['service:'+row.service.id];
        a.furnishing=id;record.service=a.id;
        s.entities[id].causes=record.causes=[...new Set([...(s.entities[id].causes||[]),...row.service.facts])].sort();
      }
      draw(B,id,at,code,size,symbol.mat,condition);
     if(code!=='mat')B.solid(id,move(at,0,0,.01),size[0]*.946,size[1]*.956,size[2]*.91,symbol.mat,{layer:'collision'});
   }
 }
}
module.exports={place,draw};
