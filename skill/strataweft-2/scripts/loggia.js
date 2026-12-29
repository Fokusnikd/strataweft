'use strict';
const {move,round}=require('./core');
const {lerp,xy}=require('./space');
const {navRule}=require('./layers');
// One elevated loop around a civic landmark. The footway crosses underneath at the west arch.
function loggia(B,q,r,L){
 const k=q.id,bell=B.s.entities['belfry:'+k],axis=q.half-5.4;
 const context={slope:['slope','ridge','cliff'].includes(r.site.terrain),bell:!!bell,ritual:r.values.clearAxis===true,
   clear:q.first&&axis>=16.6&&axis+3.57<q.half-1.2&&!B.s.links.some(l=>l.b===k)};
 const parent='zone:'+k;
 if(!navRule(B,L,'route.gallery',context,parent))return;
 const at=(x,y,h=0)=>move(q.center,x,y,h+.086);
 const rise=2.96,origin=B.locate(k,'square');
 const p0=at(-6.55,9.57),p1=at(-axis+4.25,10.42,rise),turn=at(-axis,8.6,rise);
 const landing=at(-axis,-3.61,rise),foot=at(-axis+7.26,1.23);
 const approach=move(p1,1.36,-.17),departure=move(landing,1.33);

 const square=at(-axis+5.94,4.61),under=at(-axis,4.61),end=at(-axis-3.42,4.61);
 const id=B.entity('loggia:'+k,'gallery','Звонарный обход',parent,turn,
   {origin:r.origin,why:L.byRule['route.gallery'].reason,connects:[origin.owner,bell.id],
   properties:{rise,clearHeight:round(rise-.64),width:2.22}});
 const site=B.entity('lowercourt:'+k,'court','Двор под аркадой',id,under,
    {why:'С улицы виден силуэт башни. С верхней площадки можно различить старую и новую переправы.'});
 const stair=B.entity('foresteps:'+k,'stairs','Лестница на галерею',id,p0,{why:'Лестница минует скопление людей перед порогом.'});
 const rear=B.entity('backsteps:'+k,'stairs','Сход у колокольни',id,foot,{why:'Вторая лестница возвращает звонаря к боковой двери.'});
 const access=[move(origin.p,0,0,.049),at(-3.09,4.39),at(-4.82,6.02),at(-5.31,7.86),p0];
 const returnWay=[foot,at(-axis+7.53,2.76),square,at(-6.41,3.91),access[1],access[0]];
 B.path(site,access,2.14,'gravel');B.path(site,returnWay,1.91,'paving');
 B.path(stair,[p0,approach],2.51,'pale',{stairs:true});
 B.path(rear,[departure,foot],2.38,'pale',{stairs:true});
 B.path(id,[p1,turn,landing],2.32,'stone',{t:.52});
 for(const p of [p1,turn,landing])B.floorAt(id,p,2.63,2.77,'pale',.49);
 B.path(site,[square,under,end],2.45,'flag');
 const back=[end,at(-axis-3.57,.49),at(-axis-2.37,-2.11),at(-axis,-1.86),at(-axis,1.04),at(-axis+2.41,1.04),at(-axis+3.19,2.67),at(-axis+5.7,2.97),foot];
 B.path(site,back,1.52,'gravel');
 for(const y of [-3.78,-.6,2.38,6.73,9.04]){
   for(const sign of [-1,1]){
     const p=at(-axis+sign*.91,y,-.11);
     B.drum(id,p,.44,.32,2.78,'stone',7,{physics:'solid'});
     B.box(id,move(p,0,0,2.26),.96,.88,.41,'pale');
     B.box(id,move(p,0,0,.04),.94,.89,.48,'base',{physics:'solid'});
     if(sign>0&&(y===-3.78||y===9.04))continue;
     B.drum(id,at(-axis+sign*1.06,y,rise),.16,.15,1.01,'pale',7,{physics:'solid'});
     B.drum(id,at(-axis+sign*1.06,y,rise+1),.19,.023,.36,'brass');
   }
 }
 for(const sign of [-1,1]){
    const a=move(turn,sign*1.049,-1.23,.65),b=move(landing,sign*1.049,1.49,.65);
    B.run(id,a,b,.17,.19,'pale',{physics:'barrier'});
    for(const [u,v,knd] of [[p0,approach,stair],[departure,foot,rear]]){
      const dx=(v[1]-u[1])*sign*1.06/xy(u,v),dy=(u[0]-v[0])*sign*1.06/xy(u,v);
      for(let i=1;i<7;i++){
        const p=move(lerp(u,v,i/7),dx,dy,-.25);
        B.drum(knd,p,.16,.11,1.07,'base',6,{physics:'solid'});
      }
      B.run(knd,move(lerp(u,v,.045),dx,dy,.65),move(lerp(u,v,.91),dx,dy,.65),.12,.13,'timber',{physics:'barrier'});
    }
 }
 B.drum(id,at(-axis+4.25,10.42,-.12),1.12,.83,rise-.18,'stone',8,{physics:'solid'});
 for(const y of [4.09,4.86])B.box(site,at(-axis,y,.012),2.17,.23,.02,'brass');
 const stops=[[p0,stair,'steps'],[turn,id,'high'],[landing,id,'bell'],[foot,rear,'foot'],[square,site,'cross'],[end,site,'under']];
 const nodes=stops.map(([p,owner,role])=>B.node(k+'.arcade.'+role,owner,p,role));
 const [a,b,c,d,e,f]=nodes;
 const edge=(name,from,to,owner,via=[])=>B.edge(k+'.arcade.'+name,from,to,owner,via);
 edge('approach',origin.node,a,site,access.slice(1,-1));edge('climb',a,b,stair,[approach,p1]);
 edge('choir',b,c,id);edge('return',c,d,rear,[departure]);edge('walk',d,e,site,[returnWay[1]]);
 edge('square',e,origin.node,site,returnWay.slice(3,-1));edge('below',e,f,site,[under]);edge('path',f,d,site,back.slice(1,-1));
 B.focus(id,'Этажи у башни',at(-axis+4.22,3,2.04),.844,-.597,33);
}
module.exports={loggia};
