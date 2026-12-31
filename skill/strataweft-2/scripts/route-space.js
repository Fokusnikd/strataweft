'use strict';
const {round,vec,move,distance,check,sample}=require('./core');
const {lerp,xy}=require('./space');
const {jumpPlan,reach}=require('./route-motion');


// Each precinct has local node names. Flag names are qualified on export so
// two doors in different precincts never read one another's local switches.
function graph(id,start,player,initial=[]){
 return {id,start,player,initial,nodes:Object.create(null),edges:[],parts:[],labels:{},elements:{},marks:[],temporary:[]};
}
function arc(g,from,to,opts={}){
 check(g.nodes[from]&&g.nodes[to],g.id,'Missing endpoints '+from+' → '+to);
 const via=opts.via||[],points=[g.nodes[from],...via,g.nodes[to]];
 const length=round(points.slice(1).reduce((d,p,i)=>d+distance(points[i],p),0));
 const {reverse,back,...data}=opts,id=opts.id||('e'+g.edges.length);
 const edge={id,from,to,kind:'walk',via,length,...data};
 g.edges.push(edge);
 if(reverse)g.edges.push({...edge,id:id+'~',from:to,to:from,via:[...via].reverse(),...back});
 return edge;
}
function box(g,owner,p,size,mat,opts={}){
 g.parts.push({owner,type:'box',p:vec(p),size:vec(size),mat,...opts});
}
function strip(g,owner,p,q,w,mat,opts={}){
 check(xy(p,q)>.001,owner,'Zero length walkway');
 const {d=.23,...extra}=opts;
 g.parts.push({owner,type:'run',p:vec(p),end:vec(q),mat,physics:'floor',w:round(w),d,...extra});
}
function road(g,owner,points,width,mat,extra={},pads=[]){
 for(let i=1;i<points.length;i++){
   const p=points[i-1],q=points[i];
   const dist=xy(p,q);
   const flat=(r,end)=>Math.min((r??width*.6)+.035,dist*.38);
   const left=flat(pads[i-1]),right=flat(pads[i]);
   if(Math.abs(p[2]-q[2])<.1||dist<.5||!pads.length)strip(g,owner,p,q,width,mat,extra);
   else{
     const a=lerp(p,q,left/dist),b=lerp(p,q,1-right/dist);
     a[2]=p[2]; b[2]=q[2];
     strip(g,owner,p,a,width,mat,extra);strip(g,owner,a,b,width,mat,extra);strip(g,owner,b,q,width,mat,extra);
   }
   if(i>1)box(g,owner,move(p,0,0,-.16),[width*.78,width*.78,.16],mat,{physics:'floor',...extra});
 }
}
function qualify(g){
 const k=key=>key.startsWith('skill.')||key.startsWith('@')?key:'@'+g.id+'/'+key;
 for(const p of g.parts)for(const t of ['show','hide'])if(p[t])p[t]=k(p[t]);
 for(const a of g.edges){
   for(const f of ['set','not','need','flip','clear','count'])if(a[f])a[f]=a[f].map(k);
   if(a.any)a.any=a.any.map(r=>r.map(k));
   for(const f of ['once','escort','cargo','protectedBy'])if(a[f])a[f]=k(a[f]);
 }
 g.initial=g.initial.map(k);g.temporary=g.temporary.map(k);
 for(const f of ['cargo','escort'])if(g[f])g[f]=k(g[f]);
 for(const m of g.marks)if(m.when)m.when=k(m.when);
 g.visit=k('visited');g.finish={node:g.start,need:[g.visit,...(g.required||[]).map(k)]};g.escape={node:g.start};
 g.prefix='@'+g.id+'/';return g;
}
class District{
 constructor(s,z,sc,plan,progression,frame,L){
   this.z=z;this.sc=sc;this.plan=plan;this.frame=frame;this.s=s;
   this.lang=s.language;this.tr=(ru,en)=>this.lang==='ru'?ru:en;
   this.L=L;this.ctx=plan.context.traits;
   const g=this.g=graph(z.id,'in',s.player,progression.available.map(id=>'skill.'+id));
   g.site=z.id;g.target='out';g.origin=frame.p;
   g.name=z.name;g.traits=this.ctx;g.decisions=plan.decisions;g.absent=plan.context.absent;g.survey=plan.context.measured;
   g.region=z.region;g.building=plan.building;
   g.pins=progression.order.filter(k=>k.at===z.id).map(k=>k.id);
   g.plan=Object.fromEntries(Object.entries(plan.picks).map(([slot,r])=>[slot,r.id]));
   this.local={};this.pads={};this.mat=this.ctx.workshop||this.ctx.maintenance?'iron':this.ctx.shrine?'ivory':this.ctx.bog?'oak':'stone';
   this.deck=this.ctx.water?'timber':this.ctx.workshop?'steel':'flag';
   const noise=key=>sample(s.seed,'bench',z.id,key);
   const shift=this.ctx.heights||this.ctx.buried?1.2:.45;
   this.banks=g.banks=frame.flat?[0,0,0,0]:
     [round(shift*(.48+noise('ridge')*.6)),round(-shift*(.31+noise('low')*.55)),
       round(noise('ribbon')*1.66),round(noise('public')*2.2)];
   this.useSlot('street');
 }
 useSlot(slot){
   const row=this.plan.picks[slot],id=row?.id||slot;
   this.slot=slot;this.rule=row?.id||null;
   const owner=this.owner='route:'+this.z.id+':'+id;
   if(!this.g.elements[owner]){
     const rec=this.g.decisions.find(r=>r.id===id);
     this.g.elements[owner]={id:owner,slot,pattern:row?.id||null,name:row?.title[this.lang]||this.z.name,
       title:row?.title,why:row?.apply,source:rec?.sources,check:row?.check,avoid:row?.avoid,
       site:this.z.id,origin:this.plan.origin,scope:rec?.scope,confidence:row?.confidence,refs:row?.observations||[]};
   }
   return this.rule;
 }
 point(x,y,h=0){
   const {p,u,v}=this.frame;
   if(!this.slot.startsWith('trial.')&&this.slot!=='land'){
     const t=Math.min(1,Math.abs(y)/3.05),side=y<0?0:1;
     h+=this.banks[side]*t;
     y+=(side?1:-1)*t*this.banks[side+2];
   }
   return vec([p[0]+u[0]*x+v[0]*y,p[1]+u[1]*x+v[1]*y,p[2]+h]);
 }
 at(id){return this.g.nodes[id]}
 block(x,y,z,l,w,h,mat=this.mat,opts={}){
   box(this.g,this.owner,this.point(x,y,z),[l,w,h],mat,{angle:this.frame.angle,...opts});
 }
 post(x,y,z,top,mat=this.mat,r=.19,o={}){
   if(top-z>.01)this.block(x,y,z,r,r,top-z,mat,o);
 }
 pointNode(id,p,label){
   check(!Object.hasOwn(this.g.nodes,id),id,'Duplicate exploration anchor');
   this.g.nodes[id]=vec(p);if(label)this.g.labels[id]=label;
   return id;
 }
 node(id,x,y,z=0,name=null,r=1.12,mat=this.deck,opts={}){
   this.local[id]=[x,y,z];this.pointNode(id,this.point(x,y,z),name);
   if(r){
     const half=Array.isArray(r)?r:[r,r];
     this.pads[id]=half;
     this.block(x,y,z-.25,half[0]*2,half[1]*2,.25,mat,{physics:'floor',...opts});
     if(!opts.show&&!opts.hide&&r>1.11)this.post(x,y,-6.3,z-.25,this.mat,.51);
   }
   return id;
 }
 edge(a,b,settings={}){
   return arc(this.g,a,b,{owner:this.owner,...settings});
 }
 go(a,b,opts={}){
   const {via=[],w=1.86,mat=this.deck,build=true,style={},reverse=true,...other}=opts;
   const pv=via.map(v=>this.point(...v));
   if(build){
     const radius=(id,other)=>{
       if(!this.pads[id])return 0;
       const pt=this.local[id],l=Math.hypot(other[0]-pt[0],other[1]-pt[1]);
       return Math.min(...this.pads[id].map((r,i)=>r*l/Math.max(.0001,Math.abs(other[i]-pt[i]))));
     };
     road(this.g,this.owner,[this.at(a),...pv,this.at(b)],w,mat,style,
       [radius(a,via[0]||this.local[b]),...via.map(()=>w*.56),radius(b,via.at(-1)||this.local[a])]);
   }
   return this.edge(a,b,{via:pv,reverse,...other});
 }
 use(at,label,settings={}){
   const p=this.at(at),d=this.g.edges.filter(a=>a.from===at&&a.kind==='use').length;
   const {set=[],not=[],flip,clear,ru,en,handle,paint='brass',...other}=settings;
   const q=handle?this.point(...handle):move(p,.54*Math.cos(d*2.4),.54*Math.sin(d*2.4),.63);
   const action=this.edge(at,at,{kind:'use',label,handle:q,set,not,flip,clear,...other});
   box(this.g,this.owner,move(q,0,0,-.61),[.16,.16,.59],'bronze');
   box(this.g,this.owner,move(q,0,0,-.04),[.26,.24,.16],paint);
   this.g.marks.push({edge:action.id,node:at,at:q,owner:this.owner,kind:'handle',label,when:set[0]});
   return action;
 }
 take(at,flag,ru,en,extra={}){
   return this.use(at,this.tr(ru,en),{set:[flag],not:[flag],...extra});
 }
 barrier(a,b,flag,opts={}){
   const p=this.at(a),q=this.at(b),angle=Math.atan2(q[1]-p[1],q[0]-p[0]);
   const c=lerp(p,q,opts.t??.5),w=opts.width||2.75;
   box(this.g,this.owner,move(c,0,0,-.12),[.28,w,opts.h||2.53],opts.mat||'gate',
     {physics:opts.physics||'barrier',angle,...(flag?{[opts.invert?'show':'hide']:flag}:{})});
   for(const sign of [-1,1])box(this.g,this.owner,move(c,-sign*Math.sin(angle)*w*.49,sign*Math.cos(angle)*w*.49,-.29),
     [.27,.24,2.95],'stone',{angle});
   box(this.g,this.owner,move(c,0,0,2.43),[.39,w+.31,.24],'brass',{angle});
   return c;
 }
 gate(a,b,key,opts={}){
   const {block={},need=[],not=[],...rest}=opts;
   this.barrier(a,b,key,block);
   return this.go(a,b,{...(block.invert?{not:[...not,key],need}:{need:[...need,key],not}),...rest});
 }
 teleport(a,b,opt={}){
   return this.edge(a,b,{kind:'transfer',destination:b,...opt});
 }
 ride(a,b,opt={}){
   const d=distance(this.at(a),this.at(b)),car={width:1.96,seconds:round(d/2),period:round(2*d/2+3),wait:1.5};
   return this.edge(a,b,{kind:'ride',reverse:true,car,...opt});
 }
 gap(name,a,b,skill,h=0){
   const sequence=jumpPlan(skill),d=reach(sequence),x=(this.local[a][0]+this.local[b][0])/2,y=this.local[a][1];
   const before=this.node(name+'1',x-d*.5,y,h,this.tr('Разбег','Run-up'),[1.01,1.16]);
   const after=this.node(name+'2',x+d*.5,y,h,this.tr('После прыжка','Landing'),[1.01,1.16]);
   const need=skill==='chain'?['skill.jump2','skill.dash']:skill==='doubleChain'?['skill.jump3','skill.dash2']:skill==='jump'?[]:['skill.'+skill];
   this.go(a,before);
   this.edge(before,after,{kind:'jump',reverse:true,need,sequence});
   this.go(after,b);
 }
 marker(id,tag,p,opt={}){
   this.g.marks.push({kind:tag,at:this.point(...p),owner:this.owner,node:id,...opt});
 }
}
module.exports={District,graph,arc,box,strip,road,qualify};
