'use strict';
const {move,round}=require('./core');
const {v,xy,lerp}=require('./space');
function modeFor(r) {
 const pattern=r.family.pattern;
 if(r.form)return r.form;
 if(r.scope==='settlement')return 'district';
 if(r.scope==='network'||pattern==='linear')return ['water','energy'].includes(r.ctx.purpose)?'basin':'line';
 if(r.ctx.purpose==='burial')return 'grave';
 return 'square';
}
function groundworks(estate){
 const {B,r,b,ext,p,k,w,d,rise,t,stats}=estate;
 const form=modeFor(r),network=r.scope==='network'||r.family.pattern==='linear';
 const width=w*(form==='district'?.233:.29), depth=d*.17;
 const kind=r.scope==='settlement'?'district':network?'network':'ground';
 const ground=estate.part('extent',r.family.ru,kind,estate.at(0,d*.5),r.family.plan,b,
    {properties:{form,section:r.family.section,role:r.scope,localFragment:network}});
 B.s.entities[b].kind=kind==='ground'?'structure':kind;
 let prev=null,from=estate.root;
 const line=[0,.22,-.41,.22,0];
 const policy=r.brief.policy;
 const serial=network&&['wall','bridge','pier'].includes(form)||form==='arch'||r.brief.policy==='linear';
 const layout=serial?'road':form==='district'?
   (r.brief.jobs.includes('home')?'branches':r.brief.jobs.includes('authority')?'parade':'grid'):
   ['ring','public'].includes(policy)?'enclosure':['water','service','fork','work'].includes(policy)?'branches':
   ['split','filter'].includes(policy)?'grid':'parade';
 const pattern={
   road:[[0,.105,-1],[0,.295,0],[0,.485,1],[0,.675,2],[0,.865,3]],
   branches:[[0,.12,-1],[0,.4,0],[-1,.62,1],[.5,.88,1],[1,.58,1]],
   enclosure:[[0,.09,-1],[.83,.38,0],[-.83,.41,0],[0,.88,2],[1,.64,1]],
   parade:[[0,.12,-1],[0,.31,0],[-1,.55,1],[0,.82,2],[1,.49,1]],
   grid:[[0,.11,-1],[.84,.39,0],[-.93,.45,0],[.82,.84,1],[-.91,.78,2]]
 }[layout];
 const links={road:[],branches:[],enclosure:[[3,4]],parade:[[3,4]],grid:[[1,2],[3,4]]}[layout];
 const stops=[];
 B.s.entities[b].plan={layout,policy,scope:kind,why:r.family.plan,section:'open',routes:pattern.map(x=>x[2]),loops:links};
 const reach=form==='district'?.061:form==='posts'?.071:.118;
 for(let i=0;i<5;i++){
    const [offset,dy,parent]=pattern[i],j=offset?Math.sign(offset):i%2?1:-1;
    const x=layout==='road'&&network?line[i]*w*.23:offset*w*reach,y=d*dy;
    from=parent<0?estate.root:stops[parent].id;prev=parent<0?null:stops[parent].at;
    const at=estate.at(x,y),mark=estate.at(j*width,y);
    const id=estate.part('point.'+i,r.family.rooms[i][0],network?'station':form==='district'?'block':'marker',mark,
      r.family.section,ground,{properties:{index:i,scope:r.scope}});
    const hub=estate.stop('mark.'+i,at,id,from,[],'survey');stops.push({id:hub,at});
    B.slot(k,['entry','heart','service','inner','side'][i],{owner:id,p:at,node:hub});
    B.path(ground,[prev||p,at],1.52,network?'paving':'gravel',{t:.12});
    if(network)stats.network+=xy(prev||p,at);
    if(prev){
      for(const sign of [-1,1]){
        const m=move(prev,sign*width*.56),n=move(at,sign*width*.56);
        if(network&&form!=='wall')B.run(ground,m,n,.22,.1,form==='basin'?'water':'iron');
        if(['wall','bridge','pier'].includes(form)){
          B.run(ground,move(prev,sign*w*.24,0,form==='wall'?2.18:.67),move(at,sign*w*.24,0,form==='wall'?2.18:.67),
            .42,form==='wall'?2.3:.63,'stone',{physics:'solid'});
        }
      }
    }
    const rad=Math.min(1.12,w*.12,d*.078),h=rise*(.36+.13*i);
    switch(form){
      case 'grave':{
        for(let u=0;u<3;u++){
          const p=move(mark,j*(u-1)*w*.088);
          B.floorAt(id,p,.63,Math.min(1.64,depth),'stone',.12);
          B.solid(id,move(p,0,-.38),.52,.17,.68,'pale');
        }break;
      }
      case 'district':{
        const tall=r.family.pattern==='tower',terraced=r.family.pattern==='terrace';
        const modules=tall?3:2;
        for(let l=0;l<modules;l++){
          const dw=w*.204/modules,p=move(mark,w*(l-(modules-1)*.5)*.197/modules);
          const h=(terraced?.73+i*.13:1)*(tall?2:1)*rise*(.71+B.rng(id,l)*.43);
          B.solid(id,p,dw,depth*.84,h,t.wall);
          B.box(id,move(p,0,0,h),dw+.1,depth*.84+.1,.29,t.roof);
          for(let z=1;z<h-.45;z+=1.48)B.box(id,move(p,-j*(dw*.5+.03),0,z),.09,depth*.53,.36,'glass');
          stats.footprint+=dw*depth*.84;
        }
        break;
      }
      case 'basin':case 'well':{
        B.drum(id,mark,rad,rad*1.06,.47,'stone',10,{physics:'solid'});
        B.drum(id,move(mark,0,0,.47),rad*.84,rad*.84,.029,'water',10);
        if(form==='well')for(const s of [-1,1])B.solid(id,move(mark,0,s*rad),.14,.16,1.84,'timber');
        break;
      }
      case 'mound':{
        const steps=4;
        for(let n=0;n<steps;n++)B.drum(id,move(mark,0,0,.52*n),rad*(1-n/5),rad*(1.04-n/5),.52,'stone',4,{physics:'solid',angle:Math.PI/4});
        break;
      }
      case 'arch':{
        if(i!==2)break;
        for(const s of [-1,1])B.solid(id,move(at,s*1.83),1.12,1.85,4.19,t.wall);
        B.solid(id,move(at,0,0,2.38),5.28,1.9,1.4,'pale');
        B.box(id,move(at,0,0,4.05),5.5,2.14,.29,t.lining);break;
      }
      case 'solar':case 'depot':{
        for(let u=-1;u<=1;u++){
          const a=move(mark,j*u*w*.076);
          if(form==='solar'){
            B.box(id,a,.12,.15,.58,'iron');
            B.solid(id,move(a,0,0,.54),w*.068,depth*.9,.15,'glass');
          }else B.solid(id,a,w*.07,depth*.96,1.24*(1+i%3),i%2?'iron':'red');
        }break;
      }
      case 'mast':case 'dish':{
        const mast=form==='mast'&&i===2;
        const r=rad*(mast?1.14:.47),H=h*(mast?3.4:.99);
        B.drum(id,mark,r,r*.31,H,'pale',7,{physics:'solid'});
        B.drum(id,move(mark,0,0,H),.37,rad,H*.13,'metal',10);
        B.drum(id,move(mark,0,0,H*1.13),.11,.019,rad,'iron',7);break;
      }
      case 'tank':case 'orbit':
        B.drum(id,mark,rad,rad,h,'metal',12,{physics:'solid'});
        for(let l=0;l<4;l++)B.drum(id,move(mark,0,0,h*l/4),rad*1.07,rad*1.07,.17,'ceramic',12);
        break;
      case 'bridge':case 'wall':case 'station':case 'pier':
        estate.tower(id,mark,rad*.72,h*.78,'stone',false);break;
      case 'posts':{
        const a=Math.PI*i*.4;
        for(const j of [-1,1]){
          const p=estate.at(j*(width*.75+Math.sin(a)*.23),d*.5+Math.cos(a)*d*.39);
          B.solid(id,p,.69,.66,h,'stone');B.box(id,move(p,0,0,h),1.47,.8,.37,'pale');
        }break;
      }
      default:
        B.drum(id,mark,rad,rad*.64,h*.75,t.wall,network?8:5,{physics:'solid'});
        B.drum(id,move(mark,0,0,h*.75),rad*.86,rad*.83,.21,t.roof);
    }
    }
 for(const [i,j] of links){
   const a=stops[i],c=stops[j];
   B.path(ground,[a.at,c.at],1.24,'pale');
   B.edge(k+'.loop.'+i+'-'+j,a.id,c.id,ground);
   if(network)stats.network+=xy(a.at,c.at);
 }
 require('./edges').outside(estate,form,ground,stops);
 stats.network=round(stats.network);stats.footprint=round(stats.footprint);
 return {b,ext,front:p};
}
module.exports={groundworks,modeFor};
