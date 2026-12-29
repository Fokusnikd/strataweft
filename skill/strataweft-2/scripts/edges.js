'use strict';
const {move,round}=require('./core');
const {xy}=require('./space');
const {navRule}=require('./layers');
// The street spine and the edge of a site have different jobs. Waterside
// service, changing ground level and a watch circuit reserve separate strips.
function outside(estate,form,ground,stops){
 const {B,k,b,w,d,r,stats}=estate,job=r.brief.jobs;
 const freight=job.some(v=>['trade','reserve','rail','lift','harbor','relay','share','filter','network','water','power','fuel'].includes(v));
 const high=job.some(v=>['watch','bank','rock','earth','signal','defence','sky'].includes(v))||['ridge','cliff','slope'].includes(r.site.terrain);
 const publicUse=job.some(v=>['public','assembly','exercise','display','prayer','authority','memory','home','kin'].includes(v));
 if((!freight&&!high&&!publicUse)||w<12||d<10)return;
 const stop=stops[0],end=stops[3],x=w*.453;
 // The inner bend runs in front of the first block. A residential district
 // reserves both side setbacks before the houses are placed.
 const foot=estate.at(x,d*.036),Y=high?.49:.43;
 const top=estate.at(x,d*Y,high?Math.min(2.57,d*.167):0);
 const mode=high?'walk':freight?'loading':'garden';
 const label=high?'Дозор на бровке':freight?'Полоса погрузки':'Променад';
 const id=estate.part('rim',label,high?'overlook':'walkway',top,r.family.requires,ground,{properties:{height:round(top[2]-foot[2]),mode}});
 const width=Math.min(1.66,w*.09);
 const avenue=estate.at(0,d*.036);
 const junction=freight?estate.stop('rim.fork',estate.at(x*.59,d*.036),id,stop.id,[avenue]):stop.id;
 const m=estate.stop('rim.start',foot,id,junction,freight?[]:[avenue]);
 B.path(id,[stop.at,avenue,foot],width,'paving');
 const toe=move(top,0,.82),heel=move(top,0,-.82);
 const summit=estate.stop('rim.high',top,id,m,[toe]);
 B.path(id,[foot,toe],width,'stone',{stairs:high});
 B.floorAt(id,top,width,1.66,'tile',.18);
 const plan=B.s.entities[b].plan;
 plan.edgeUse=mode;plan.sideAccess=!!(high||publicUse);
 const gap=Math.min(.19,width*.11);
 if(high){
   navRule(B,estate.L,'route.height',{upper:true,reachable:true},id);
   for(const y of [-.62,.6])B.solid(id,move(top,width*.5-gap,y),.12,.12,.73,'iron');
   B.run(id,move(top,width*.5-gap,-.67,.74),move(top,width*.5-gap,.67,.74),.12,.1,'brass');
   B.focus(id,label,top,-.46,-.7,24);
 }
 if(freight){
   const transfer=estate.at(x*.59,d*(form==='bridge'||form==='wall'?.079:.207));
   const off=estate.at(x*.59,d*.036);
   const n=estate.stop('transfer',transfer,id,junction);
   B.path(id,[off,transfer],width,'oak');
   B.floorAt(id,transfer,Math.min(2.14,w*.12),1.37,'oak',.14);
   B.box(id,move(transfer,0,0,.017),.82,.64,.025,'brass');
   B.slot(k,'cargo',{node:n,p:transfer,owner:id});
 }
 if(high||publicUse){
   const far=estate.at(x,d*.98),turn=estate.at(0,d*.98);
   const apex=estate.stop('rim.end',far,id,summit,[heel]);
   B.path(id,[heel,far],width,'stone',{stairs:high});
   const target=estate.at((end.at[0]-estate.p[0])*.56,d*.91);
   B.path(id,[far,turn,target,end.at],width,'gravel');
   B.edge(k+'.rim.join',apex,end.id,id,[turn,target]);
   if(plan.scope==='network')stats.network+=xy(far,foot)+2*x;
 }else if(plan.scope==='network')stats.network+=xy(foot,top)+x;
 B.slot(k,'vista',{node:summit,p:top,owner:id});
}
module.exports={outside};
