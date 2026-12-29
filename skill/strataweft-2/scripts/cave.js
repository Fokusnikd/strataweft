'use strict';
const {move}=require('./core');
// A natural chamber behind the surveyed footprint. Two passages share the terrain
// under a rock ceiling. Rock and passage belong to the land, never to a later building.
function cave(B,q,language){
 const k=q.id,left=q.first?-1:1,outer=q.half-1.42;
 const name=language==='en'?'The split rock':'Раздвоенная скала';
 const p=move(q.center,0,-q.caveDepth-8.65),at=(x,y,h=0)=>move(p,x*left,y,h);
 const id=B.entity('cave:'+k,'cave',name,'terrain:'+k,p,{
   origin:null,confidence:'reconstruction',properties:{width:10.4,depth:8.6,clearHeight:2.32,enterable:true},
   why:language==='en'?'A seam opens through the ridge. Two mouths meet under a roof of broken stone. The date of discovery is unknown.':
    'Трещина раскрывается в двух местах. За каменным столбом сходятся оба хода. Когда их обнаружили, неизвестно.'});
 const rock=(x,y,r,h,layer=0)=>{
   const seed=B.rng(k,'face',x,y);
   const z=layer===0?-.37:layer;
   const top=layer!==0;
   B.drum(id,at(x,y,z),r*(top?1.2:.97),r*(.63+seed*.23),h,'cliff',7,
     {angle:seed*1.81,physics:'solid',...(top?{layer:'lid'}:{})});
 };
 for(let n=-3;n<=3;n++){
   rock(n*1.91,-4,1.88,4.65+1.42*B.rng(k,n));
   if(n===0||Math.abs(n)===3)rock(n*1.91,3.46,1.73,3.81);
 }
 for(const s of [-1,1])for(let n=-1;n<=1;n++)rock(s*5.82,n*1.9,1.86,4.64);
 rock(0,1.38,1.44,3.94);
 // Solid slabs keep the lower walk clear without an invisible roof in the collision model.
 for(let n=-2;n<=2;n++){
   const x=n*2.57,h=1.09+B.rng(k,'shelf',n);
   B.solid(id,at(x,-.42,2.63),2.74,8.15,h,'rock',{layer:'lid'});
   for(const j of [-1,1])rock(x,2.21*j,2.28,h+1.53+B.rng(k,j,n),2.33);
   rock(x,-5.72,2.55,5.63+h);
   if(n!==0)B.drum(id,at(x,3.19,1.9),.08,.49,1.1,'rock',6,{layer:'lid',physics:'solid'});
 }
 const suffix=k+'.cave',entry=at(2.78,5.89),exit=at(-2.78,5.89);
 B.node(suffix+'.near',id,entry,'portal');B.node(suffix+'.far',id,exit,'portal');
 B.node(suffix,id,at(0,-1.06),'cavity');
 const front=move(q.center,left*outer,3.58),back=at(outer,5.89);
 B.edge(suffix+'.approach',k+'.square',suffix+'.near',id,[front,back]);
 B.edge(suffix+'.in',suffix+'.near',suffix,id,[at(2.78,-1.06)]);
 B.edge(suffix+'.out',suffix,suffix+'.far',id,[at(-2.78,-1.06)]);
 B.edge(suffix+'.lip',suffix+'.far',suffix+'.near',id);
 B.slot(k,'cave',{p:at(0,-1.06),owner:id,node:suffix,w:5.8,d:4.62,normal:[0,1]});
 B.focus(id,name,at(0,.27,.46),.18,-1.14,21);
}
module.exports={cave};
