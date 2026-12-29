'use strict';
const {move,vec,round,check}=require('./core');
const {v,lerp,xy}=require('./space');
const {frame,roof,facade}=require('./rooms');
const {navRule}=require('./layers');
class Estate{
 constructor(B,r,q,ctx,b,ext,front,L){
   Object.assign(this,{B,r,q,b,ext,p:front,t:r.values,k:q.id,L,...ctx.plan});
   this.stats=B.s.entities[b].area;
   this.root=q.id+'.door';
 }
 at(x,y,z=0){return move(this.p,x,-y,z)}
 part(role,name,kind,p,reason=this.r.family.plan,parent=this.ext,props={}){
   return this.B.entity(role+':'+this.k,kind,name,parent,p,{why:reason,...props});
 }
 stop(id,p,owner,from=this.root,via=[],role='stop'){
   const node=this.k+'.'+id;
   this.B.node(node,owner,p,role);this.B.edge(node,from,node,owner,via);return node;
 }
 ground(){
   this.B.floorAt(this.ext,this.at(0,this.d/2),this.w,this.d,'paving',.165);
   this.gate=this.stop('gateway',this.at(0,.97),this.ext,this.root,[this.p]);
   this.B.slot(this.k,'entry',{node:this.gate,p:this.at(0,.97),owner:this.ext});
 }
 lodge(k,x,y,w,d,h,material,canEnter=false){
   const B=this.B,p=this.at(x,y);
   const key=canEnter?'priory':'waiting';
   const id=this.part('lodge.'+key,k,'wing',p,this.r.family.requires);
   this.stats.footprint+=w*d;
   const c={high:false};
   if(canEnter){
     const r=this.part('room.'+key,k,'room',p,this.r.family.plan,id);
     const door=move(p,0,d*.5);
     frame(B,r,door,w,h,material,'y',Math.min(1.93,w-.57));
     frame(B,r,move(p,0,-d*.5),w,h,material,'y');
     for(const j of [-1,1])frame(B,r,move(p,j*w*.5),d,h,material,'x');
     this.stats.floors+=w*d;
     const fore=this.at(x,.33*this.d),outside=move(door,0,.84);
     this.stop('lodge.'+key,p,r,this.k+'.ward',[fore,outside,door]);
   }else{
     B.solid(id,p,w,d,h,material);
     facade(B,id,this.r,c,move(p,0,d/2),w,'y',1,h);
   }
   roof(B,id,this.r,c,p,w,d,h);
   return id;
 }
 tower(id,p,rad,h,stone='stone',finish=true){
   const B=this.B;
   B.drum(id,p,rad*1.09,rad,h,stone,10,{physics:'solid'});
   B.drum(id,move(p,0,0,h-.35),rad*1.02,rad*1.13,.36,'pale',10);
   if(finish){
     for(let i=0;i<10;i++){
       const a=i*Math.PI/5;
       B.box(id,move(p,rad*.92*Math.cos(a),rad*.92*Math.sin(a),h),rad*.39,.44,.53,stone,{angle:a+Math.PI/2});
       if(i%2===0)B.box(id,move(p,rad*1.012*Math.cos(a),rad*1.012*Math.sin(a),h*.54),.12,.15,h*.24,'glass',{angle:a});
     }
   }
 }
 boundary(owner,w,d,offset,h,mat='stone',finish=true){
   const B=this.B;
   for(const s of [-1,1]){
     B.solid(owner,this.at(s*w/2,offset+d/2),.54,d,h,mat);
     B.solid(owner,this.at(s*(w/4+.75),offset),(w-3)/2,.6,h,mat);
     this.tower(owner,this.at(s*w/2,offset+d),1.36,h*1.6,mat,finish);
     if(finish)this.tower(owner,this.at(s*w/2,offset),1.38,h*1.56,mat);
     for(let i=1;i<d-1;i+=1.55)B.box(owner,this.at(s*w/2,offset+i,h),.67,.72,.54,mat);
     for(let i=2.2;i<w*.5-.7;i+=1.55)B.box(owner,this.at(s*i,offset,h),.72,.69,.54,mat);
   }
   B.solid(owner,this.at(0,offset+d),w,.58,h,mat);
   B.box(owner,this.at(0,offset,2.1),3.9,.74,.74,'pale');
   this.stats.network=round(this.stats.network+2*(w+d)-3);
 }
 civic(){
   this.ground();
   const {B,r,k,t}=this,mode=t.office;
   const reason=r.log.find(x=>x.applied.office)?.reason;
   const p=this.at(0,this.d*.52),hub=this.stop('assembly',p,this.ext,this.gate);
   const id=this.part('institution',({sun:'Площадка поверенного',meeting:'Совет террас',hearing:'Суд воды'})[mode],
     'institution',p,reason,this.b,{properties:{function:mode,programme:t.space}});
   this.B.slot(k,'heart',{p,node:hub,owner:id});
   const w=this.w*.19, d=this.d*.38;
   if(mode==='sun'){
     const h=this.at(2.43,this.d*.5);
     const dial=this.part('measure','Шкала долей','instrument',h,'Сектор неба над отсчётом оставлен открытым.',id,{properties:{openSky:true}});
     B.drum(dial,h,1.72,1.75,.17,'pale',24,{physics:'floor'});
     B.drum(dial,move(h,0,0,.17),.17,.015,2.13,'brass',8,{physics:'solid'});
     for(let i=0;i<13;i++){
       const a=Math.PI*i/12,at=x=>move(h,Math.cos(a)*x,-Math.sin(a)*x,.19);
       B.run(dial,at(1.24),at(1.71),i%3?.053:.12,.025,'iron');
     }
     B.run(dial,move(h,0,0,.18),move(h,1.15,-.75,.18),.064,.019,'basalt');
     this.lodge('Очередь',-this.w*.33,this.d*.64,w,d,2.5,'plaster');
     B.solid(id,move(h,0,2.32),2.8,.13,.93,'timber');
     for(let j=0;j<3;j++)B.box(id,move(h,j*.63-.6,2.41,.23),.33,.03,.46,j===1?'brass':'clay');
     this.stop('measure',move(h,0,1.42,.17),dial,hub);
   }else if(mode==='meeting'){
     for(const j of [-1,1]){
       for(let i=1;i<4;i++){
         const a=move(p,j*(1.87+i*.98),.36);
         B.solid(id,a,.98,this.d*.65,i*.43,'base');
         B.box(id,move(a,0,0,i*.43),.95,this.d*.65,.024,'moss');
         B.box(id,move(a,.29,0,i*.43+.025),.13,this.d*.65,.03,'water');
       }
       B.solid(id,move(p,j*1.51,0),.53,3.8,.43,'oak');
     }
     const up=move(p,0,-this.d*.31);
     B.path(id,[move(p,0,-1.3),up],2.1,'stone',{stairs:true});
     for(const j of [-1,1]){
       const a=move(up,j*4.78,0,1.29);
       B.path(id,[up,a],1.61,'stone',{stairs:true});
       this.stop(j===1?'east':'west',a,id,hub,[up]);
     }
     B.solid(id,move(p,1.43,1.36),.73,.38,.52,'timber');
   }else{
     for(const j of [-1,1]){
       const a=move(p,3.2*j,-.19);
       for(const dy of [-1,1])B.solid(id,move(a,0,dy*1.69),2.47,.51,.5,'timber');
       this.stop(j<0?'plaintiff':'witness',a,id,hub);
       for(const dy of [-1,1])B.drum(id,move(a,j*1.67,2.66*dy),.22,.19,3.24,'stone',8,{physics:'solid'});
     }
     const bench=move(p,0,-2.38);
     B.solid(id,bench,5.4,.91,.89,'oak');
     for(let i=-1;i<2;i++)B.solid(id,move(bench,1.61*i,-.77),.82,.39,1.18,'timber');
     B.solid(id,move(p,0,-4.1),10.3,.38,3.34,'stone');
     roof(B,id,r,{high:false},move(p,0,-2.85),10.3,2.84,3.35);
   }
   const trough=this.part('trough','Две сезонные доли','canal',this.at(0,.45),'Расход делят между двумя сторонами двора.',this.ext);
   for(const j of [-1,1])B.box(trough,this.at(j*this.w*.278,.46,.021),this.w*.38,.4,.063,'water');
   return {b:this.b,ext:this.ext,front:this.p};
 }
 court(){
   this.ground();
   const {B,r,t,k,w,d}=this,mode=t.fort;
   const reason=r.log.find(x=>x.applied.fort)?.reason;
   const yard=this.part('ward','Внешний двор','court',this.at(0,.34*d),reason);
   const center=this.at(0,d*.34),hub=this.stop('ward',center,yard,this.gate);
   B.slot(k,'heart',{node:hub,p:center,owner:yard});
   const outer=this.part('perimeter','Наружный рубеж','curtain',this.at(0,0),reason,this.ext,{origin:r.history[0].from});
   if(mode==='corner'||mode==='perimeter'){
     this.boundary(outer,w,d,0,2.61,'brick');
     if(mode==='corner'){
       const corner=this.at(-w*.299,d*.722),size=w*.313;
       const core=this.part('keep','Угловой двор','keep',corner,reason,this.ext,{properties:{offset:'corner',inside:outer}});
       for(const j of [-1,1]){
         B.solid(core,move(corner,j*size*.5),.65,d*.36,3.26,'stone');
         this.tower(core,move(corner,j*size*.5,-d*.19),1.39,5.5);
       }
       B.solid(core,move(corner,0,-d*.19),size,.58,3.28,'stone');
       frame(B,core,move(corner,0,d*.18),size,3.26,'stone','y',2.65);
       B.solid(core,move(corner,-.21*size,-d*.044),size*.34,size*.35,9.41,'stone');
       roof(B,core,r,{high:true},move(corner,-.21*size,-d*.044),size*.38,size*.39,9.42);
       this.stop('keep',move(corner,0,1.15),core,hub,[this.at(-w*.299,d*.36)]);
       this.lodge('Приорат',w*.28,d*.66,w*.19,d*.4,5.2,'pale',true);
       this.stats.footprint+=size*size*.34*.35;
     }
   }else{
     const dock=this.part('jetty','Выгрузка с воды','dock',this.at(w*.36,d*.22),reason);
     // A plank path spans the inlet. The water beside it is not a second floor.
     const W=w*.155,x=w*.39,y=d*.24,len=d*.89;
     B.box(dock,this.at(x,d*.48,-.18),W,len,.222,'water',{physics:'water'});
     const start=x-W*.5-.54,end=x+W*.48,n=Math.ceil((end-start)/.58),strip=(end-start)/n;
     for(let i=0;i<n;i++){
       const at=this.at(start+(i+.5)*strip,y,.162);
       B.floorAt(dock,at,strip+.005,2.63,'timber',.14);
       B.box(dock,move(at,0,0,.002),.025,2.63,.01,'oak');
       if(i%3===1)for(const j of [-1,1])B.drum(dock,move(at,0,j*1.24,-.31),.124,.105,.74,'oak',7,{physics:'solid'});
     }
     this.stop('jetty',this.at(end-.5,y,.162),dock,this.gate,[this.at(start-1.35,.97),this.at(start-1.35,y)]);
     if(mode==='unfinished'){
       this.boundary(outer,w*.55,d*.59,d*.32,2.42,'stone',false);
       const inner=this.part('innerWard','Внутренний рубеж','curtain',this.at(0,d*.54),reason,this.ext,{origin:r.ctx.from,creator:r.ctx.culture});
       this.boundary(inner,w*.32,d*.304,d*.54,3.78,'stone',false);
       const mark=this.part('settingOut','Разметка второй башни','foundation',this.at(w*.276,d*.32),
         'Каменщики оставили метки до прекращения выплат. Сломанной башни здесь не было.',inner,{properties:{built:false}});
       const loc=B.s.entities[mark].at;
       for(let j=0;j<10;j++)B.box(mark,move(loc,1.59*Math.sin(j*.628),1.59*Math.cos(j*.628),.025),.9,.28,.13,'pale',{angle:-j*.628});
       this.stop('inner',this.at(0,d*.68),inner,hub);
     }
   }
   return {b:this.b,ext:this.ext,front:this.p};
 }
}
module.exports={Estate};
