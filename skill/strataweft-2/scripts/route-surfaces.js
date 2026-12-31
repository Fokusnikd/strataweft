'use strict';
const {round,vec,distance,move}=require('./core'),{xy}=require('./motion');
const M=require('./route-motion'),{arc}=require('./route-space');
// Probe landing areas independently of graph nodes. Decorative eaves, markers
// and the water plane are not supports. Compute the lip in object coordinates.
function ledges(g,parts,f){
 const found=[];
 for(const p of parts){
   if(p.type!=='box'||!['solid','floor'].includes(p.physics)||p.show||p.hide)continue;
   const [w,d,h]=p.size;
   if(w<1.44||d<1.44||Math.max(w,d)<2.3)continue;
   const roof=p.layer==='roof'||p.layer==='lid';
   if(!roof&&p.physics!=='solid'&&h<.18&&Math.min(w,d)<2)continue;
   const t=p.angle||0,c=Math.cos(t),s=Math.sin(t);
   const center=move(p.p,0,0,h);
   const positions=[[0,0]];
   if(w>=3.6)positions.push([w/2-.93,0],[.93-w/2,0]);
   if(d>=3.6)positions.push([0,d/2-.93],[0,.93-d/2]);
   const sites=[];
   for(const [u,v] of positions){
     const at=vec(move(center,c*u-s*v,s*u+c*v,0)),floor=f.settle(at,.04,.04);
     if(!floor||M.clearance(f,floor,.54)<.48||Object.values(g.nodes).some(n=>distance(n,at)<.64))continue;
     sites.push(at);
   }
   if(sites.length)found.push({owner:p.owner,sites,roof});
 }
 return found;
}
function probe(g,f,st,from,to,modes,air,report){
 const p=g.nodes[from],q=g.nodes[to],dz=p[2]-q[2],d=xy(p,q);
 if(d<.87||d>13.2||Math.abs(dz)>8.5)return null;
 const options=[];
 if(Math.abs(dz)<.52&&d<9)options.push({kind:'walk'});
 if(dz>1&&dz<=3.5&&d<3.15){
   const t=Math.min(.84/d,.7),lip=M.mix(p,q,t);lip[2]=p[2];
   options.push({kind:'drop',via:[lip]});
 }
 for(const jump of modes){
   if(Math.abs(M.reach(jump.sequence,dz)-d)<.43)options.push(jump);
 }
 if(air){
   const top=Math.max(p[2],q[2])+1.28;
   options.push({kind:'fly',via:[[p[0],p[1],top],[q[0],q[1],top]],need:['skill.flight']});
 }
 for(const props of options){
   report.tests++;
   const e={from,to,via:[],...props};
   const result=M.transfer(f,g,e,st,st,{quick:true});
   if(!result.ok)continue;
   if(e.kind==='jump'&&!M.calibrate(f,g,e,st,st).ok)continue;
   return {e,len:result.length};
 }
 return null;
}
function discover(g,f,st,parts,free,skills,offset){
 const available=ledges(g,parts,f),air=skills.includes('skill.flight');
 const modes=['jump','jump2','jump3','dash','dash2'].filter(k=>k==='jump'||skills.includes('skill.'+k))
   .map(k=>({kind:'jump',sequence:M.jumpPlan(k),need:k==='jump'?[]:['skill.'+k]}));
 const report={roofs:available.filter(r=>r.roof).length,ledges:available.filter(r=>!r.roof).length,tests:0,
   registered:[],rejected:[]};
 const points=Object.entries(g.nodes).filter(([k])=>k!=='street');
 for(const [index,face] of available.entries()){
   const prev=[],next=[],edgeMap=new Map();
   const ids=face.sites.map((q,i)=>{
     const id='surface.'+index+'.'+i;
     g.nodes[id]=q;return id;
   });
   for(const [i,q] of face.sites.entries()){
     const id=ids[i];
     for(const [k,p] of points){
       if((!air&&Math.abs(p[2]-q[2])>4.16)||xy(p,q)>13.2)continue;
       const enter=probe(g,f,st,k,id,modes,air,report);
       if(enter)prev.push(enter);
       const exit=probe(g,f,st,id,k,modes,air,report);
       if(exit)next.push(exit);
     }
   }
   let best=null,isolated=null;
   for(const first of prev)for(const last of next){
     const from=first.e.from,to=last.e.to;
     if(from===to||(!face.roof&&first.e.kind==='walk'&&last.e.kind==='walk'))continue;
     const cost=free(from).get(to);
     const [a,b]=[first.e.to,last.e.from];
     const min=first.len+last.len+distance(g.nodes[a],g.nodes[b]);
     if(cost!==undefined&&cost-min<Math.max(1,cost*.08))continue;
     let middle;
     if(a!==b){
       const key=a+'>'+b;
       if(!edgeMap.has(key)){
         const e={from:a,to:b,kind:'walk',via:[]};
         const r=M.transfer(f,g,e,st,st,{quick:true});
         edgeMap.set(key,r.ok?{e,len:r.length}:null);
       }
       middle=edgeMap.get(key);if(!middle)continue;
     }
     if(cost===undefined){
       isolated??={from,to,owner:face.owner,reason:'protected',at:g.nodes[a]};continue;
     }
     const length=first.len+last.len+(middle?.len||0),saving=round(cost-length);
     if(saving<Math.max(1,cost*.08))continue;
     if(!best||best.saving<saving)best={from,to,saving,previous:round(cost),length:round(length),legs:[first,middle,last].filter(Boolean)};
   }
   const keep=new Set();
   if(best){
     const {legs,...info}=best;
     // The approach is a commitment. The last hop can require an ability
     // even if the first one is a harmless stroll onto a narrow ledge.
     const needs=[...new Set(legs.flatMap(t=>t.e.need||[]))];
     const route=legs.map(({e},j)=>{
       keep.add(e.from);keep.add(e.to);
       const id='surface.'+(offset+index)+'.leg'+j;
       arc(g,e.from,e.to,{...e,need:needs,id,found:true,owner:face.owner});
       return id;
     });
     report.registered.push({...info,id:route[0],owner:face.owner,route,
       mode:face.roof?'roof':'ledge',needs});
   }
   if(isolated)report.rejected.push(isolated);
   for(const id of ids)if(!keep.has(id))delete g.nodes[id];
 }
 return report;
}
module.exports={ledges,discover};
