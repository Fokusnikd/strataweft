'use strict';
const {move,round}=require('./core');
function finish(B,r,c){
 if(!c.host||c.host===c.face||c.open)return;
 const k=r.site.id,t=r.values,W=c.w,D=c.d,H=c.rise;
 const ceremonial=r.ctx.belief==='procession'&&t.emblem==='bowl';
 const chapel=r.ctx.purpose==='worship',funeral=r.ctx.purpose==='burial';
 const workshop=['work','industry','repair','science','supply'].includes(r.ctx.purpose);
 const m=ceremonial?'brass':workshop?'copper':t.lining,body=workshop?'iron':t.lining;
 const id=B.entity('finish:'+k+'.'+c.role,'finish',ceremonial?'Лента памятных знаков':workshop?'Рёбра и маркировка пролёта':'Внутренняя отделка',c.host,c.p,
   {origin:r.origin,why:ceremonial?'Мотив обета повторяется на пути от общего порога к меньшим дверям. На месте старых креплений видны обручи из латуни.':
    workshop?'Ряд креплений и знаки над проёмами позволяют различить рабочий ход.':'Нижний пояс отмечает износ, световые проёмы расположены выше мебели.',
    properties:{support:t.support,lining:t.lining,emblem:t.emblem,light:t.light}});
 const at=(x,y,z=0)=>move(c.p,x,y,z);
 // Insets on the interior side of the wall. Keep the full sill free.
 const zTrim=Math.min(1.24,H*.35);
 function dress(axis,sign,span,factor=1){
   const along=axis==='y'?W:D;
   const ang=axis==='y'?(sign<0?0:Math.PI):sign*Math.PI/2;
   const pos=(u,z,off=.184)=>axis==='y'?at(u,sign*(D/2-off),z):at(sign*(W/2-off),u,z);
   const strip=(u,z,w,h,d,mat,o={})=>B.box(id,pos(u,z,.18+d*.5),axis==='y'?w:d,axis==='y'?d:w,h,mat,o);
   const links=c.adjacent.filter(e=>e.side===sign&&e.axis===axis);
   if(!links.length&&axis==='x'&&c.role<=1){
     const num=Math.max(1,Math.floor((along-.3)/t.bay));
     for(let n=0;n<num;n++){
       const offset=((n+.5)/num-.5)*along;
       B.detail(id,pos(offset,zTrim+.14),t.screen?'screen':'window',
         [Math.min(1.46,along/num*.49),.098,Math.min(H*.38,H-zTrim-.35)],ceremonial?'teal':workshop?'glass':'light',
         {angle:ang,form:t.opening,trim:t.lining});
     }
   }
   if(c.role>1&&along<5)return;
   for(const j of [-1,1]){
     const a=along*.5-.44;
     if(a<=1.44)continue;
     strip(a*j,.03,.34,.36,.18,'base');
     strip(a*j,.36,.21,H-.5,.13,body);
     strip(a*j,zTrim,.35,.084,.18,m);
     strip(a*j,Math.min(H*.79,H-.21),.46,.19,.24,t.lining);
   }
   const wallOpen=links.length||axis==='y'&&sign===1&&c.role===0;
   if(wallOpen&&c.role<=1&&along>4){
     // The procession is visible before entry, even in a monochrome preview.
     for(const j of [-1,1]){
       const x=j*Math.min(along*.29,2.29);
       if(ceremonial){
         strip(x,.58,.93,1.93,.074,funeral?'iron':'teal');
         strip(x,.57,1.13,.12,.125,m);strip(x,2.49,1.13,.12,.14,m);
         for(const s of [-1,1])strip(x+.393*s,.68,.044,1.81,.094,m);
         const mark=pos(x,1.57,.32);
         B.drum(id,move(mark,0,0,-.18),.092,.254,.23,'gold',8);
         B.drum(id,move(mark,0,0,-.33),.1,.056,.18,'brass',7);
         B.drum(id,move(mark,0,0,.071),.225,.19,.025,'water',8);
         for(const s of [-1,1])strip(x+s*.13,1.93,.047,.29,.129,'pale');
       }else if(workshop)for(let n=0;n<4;n++)strip(x,.51+n*.27,.64-.07*n,.16,.13,n%2?'gold':'iron');
     }
     if(H>3.92&&ceremonial){
       B.detail(id,pos(0,2.01,.28),'arch',[3.37,.17,1.23],'pale',{angle:ang});
       B.detail(id,pos(0,3.29,.44),'rose',[.99,.21,.96],'gold',{angle:ang});
     }
   }
   // High beams and low skirting stop at the reveals. Never invent a lintel across a stair.
   if(c.role===0||c.high||workshop)strip(0,H-.28,along-.19,.19,.24,t.lining);
   if(!links.length&&c.role===0&&axis==='x'){
     strip(0,.025,along-.25,.22,.13,body);strip(0,zTrim,along-.35,.08,.14,m);
   }
 }
 for(const s of [-1,1]){dress('x',s);dress('y',s)}
 if(c.high||workshop||funeral){
   const n=Math.max(1,Math.min(7,Math.floor(D/Math.max(t.bay,2.23))));
   for(let i=0;i<n;i++){
     const y=D*((i+.5)/n-.5),x=W*.345;
     B.box(id,at(0,y,H-.38),W-.16,.23,.23,body);
     for(const sign of [-1,1])B.run(id,at(sign*(W*.5-.23),y,H-.97),at(sign*(W*.26),y,H-.21),.145,.11,t.lining);
     if(H>3.51&&i%2===0&&c.role===0){
       const drop=Math.max(.33,H-3.02);
       const p=at(0,y,H-drop-.42);
       B.drum(id,p,.032,.033,drop,m,6);B.drum(id,p,.33,.27,.084,m,9);
       B.drum(id,move(p,0,0,-.37),.11,.22,.39,'light',7);
       B.drum(id,move(p,0,0,-.42),.11,.14,.073,m,7);
     }
   }
 }
 if(ceremonial&&c.role===0){
   for(const sign of [-1,1]){
     const row=sign*Math.min(1.49,W*.28);
     const n=Math.max(2,Math.floor(D/.75));
     for(let i=0;i<n;i++){
       const y=((i+.5)/n-.5)*(D-.14);
       B.box(id,at(row,y,.009),.26,D/n*.87,.014,i%2?'base':'pale');
       B.box(id,at(row+.29*sign,y,.011),.095,D/n*.66,.013,'brass');
     }
     for(const f of [-1,1]){
       const base=at(sign*W*.422,f*D*.24);
       B.drum(id,base,.29,.19,1.43,'stone',8);
       B.drum(id,move(base,0,0,1.38),.21,.34,.22,m,8);
       B.drum(id,move(base,0,0,1.60),.23,.045,.36,'light',7);
     }
   }
 }
}
module.exports={finish};
