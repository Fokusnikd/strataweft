'use strict';
const {check,own,round,vec,move,distance,point,sample}=require('./core');
const v=(...x)=>vec(x);
const add=(a,b)=>vec(a.map((n,i)=>n+b[i]));
const sub=(a,b)=>vec(a.map((n,i)=>n-b[i]));
const lerp=(a,b,t)=>vec(a.map((n,i)=>n+(b[i]-n)*t));
const xy=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const area=([w,d])=>round(w*d);
function rect(p,w,d){return [p[0]-w/2,p[1]-d/2,p[0]+w/2,p[1]+d/2].map(round)}
function intersects(a,b,pad=0){
  return a[0]<b[2]+pad&&a[1]<b[3]+pad&&a[2]>b[0]-pad&&a[3]>b[1]-pad;
}
// Ownership is a tree. Shared samples, navigable links and evidence are separate references.
class Space {
  constructor(story,phase,sequence) {
    this.seed=story.seed;this.order=Object.fromEntries(story.phases.map((p,i)=>[p.id,i]));
    this.s={phase,sequence,entities:Object.create(null),parts:[],terrain:[],nodes:Object.create(null),edges:[],
      actions:Object.create(null),sites:[],links:[],issues:[],decisions:[],views:[],samples:{},flags:[],references:[]};
    this.lots=[];this.anchors=new Map();this.floor=0;
    this.entity('world','world',story.title,null,[0,0,0],{history:phase.event,confidence:'fact'});
  }
  rng(...args){return sample(this.seed,...args)}
  entity(id,kind,name,parent,p,more={}){
    check(!own(this.s.entities,id)&&point(p)&&(!parent||own(this.s.entities,parent)),id,'Повторный ID, отсутствует владелец или неверная точка / Invalid entity');
    const owner=this.s.entities[parent];
    this.s.entities[id]={id,kind,name,parent,at:vec(p),site:owner?.site||null,children:[],
      origin:owner?.origin||null,confidence:owner?.confidence||'reconstruction',...more};
    if(owner)owner.children.push(id);
    return id;
  }
  part(owner,type,p,mat,props,options={}){
    check(own(this.s.entities,owner)&&point(p)&&mat&&typeof mat==='string',owner,'Неизвестный объект или материал / Unknown material or entity');
    this.s.parts.push({owner,type,p:vec(p),mat,...props,...options});
  }
  box(id,p,w,d,h,mat,o={}){
    check([w,d,h].every(n=>n>.0001&&n<10000),id,'Некорректные габариты '+[w,d,h].join(' × '));
    this.part(id,'box',p,mat,{size:v(w,d,h)},o);
  }
  solid(id,p,w,d,h,mat,o={}){this.box(id,p,w,d,h,mat,{physics:'solid',...o})}
  floorAt(id,p,w,d,mat,t=.18,opts={}){this.box(id,move(p,0,0,-t),w,d,t,mat,{physics:'floor',...opts})}
  drum(id,p,r,R,h,mat,n=8,opts={}){
    check(r>=0&&R>=0&&h>0,id,'Размер круглой опоры');
    this.part(id,'drum',p,mat,{size:v(r,R,h),n},opts);
  }
  detail(id,p,model,size,mat,opts={}){this.part(id,'prop',p,mat,{model,size:vec(size)},opts)}
  run(id,a,b,w,d,mat,opts={}){
    check(xy(a,b)>.001&&w>0&&d>0,id,'Нулевая длина связи / Invalid span');
    this.part(id,'run',a,mat,{end:vec(b),w:round(w),d:round(d)},opts);
  }
  path(id,ps,w,mat,o={}){
    const {t=.14,stairs=false,...opts}=o;
    for(let i=1;i<ps.length;i++){
      const a=ps[i-1],b=ps[i],l=xy(a,b),h=Math.abs(a[2]-b[2]);
      check(h/l<=.68,id,'Уклон слишком велик. Перепад '+round(h)+' H, разбег '+round(l)+' H',['Удлинить подход','Добавить площадку']);
      if(stairs&&h>.22){
        const n=Math.ceil(h/.152);
        for(let j=0;j<n;j++){
          let p=lerp(a,b,j/n),q=lerp(a,b,(j+1)/n);p[2]=q[2]=Math.max(p[2],q[2]);
          this.run(id,p,q,w,t+.16,mat,{physics:'floor',...opts});
        }
      }else this.run(id,a,b,w,t,mat,{physics:'floor',...opts});
      if(i<ps.length-1&&h<.006&&Math.abs(b[2]-ps[i+1][2])<.006)
        this.drum(id,move(b,0,0,-t),w*.525,w*.525,t,mat,12,{physics:'floor',...opts});
    }
  }
  reserve(id,p,w,d,clear=.65){
    const boundary=rect(p,w,d);
    const hit=this.lots.find(l=>intersects(boundary,l.boundary,clear));
    check(!hit,id,'Пересечение участков с '+hit?.id,['Перенести второстепенный корпус','Согласовать новые границы','Сохранить внешние входы и уменьшить ширину']);
    this.lots.push({id,boundary});return boundary;
  }
  node(id,owner,p,role='stop'){
    check(!own(this.s.nodes,id)&&own(this.s.entities,owner)&&point(p),id,'Invalid anchor');
    this.s.nodes[id]={id,owner,at:vec(p),role};return id;
  }
  edge(id,a,b,owner,via=[],opts={}){
    check(own(this.s.nodes,a)&&own(this.s.nodes,b)&&a!==b,id,'Конец перехода отсутствует / Missing endpoint');
    const ps=[this.s.nodes[a].at,...via.map(vec),this.s.nodes[b].at];
    this.s.edges.push({id,a,b,owner,via:via.map(vec),length:round(ps.slice(1).reduce((s,v,i)=>s+distance(v,ps[i]),0)),...opts});
  }
  action(id,kind,name,parent,p,node,opts){
    check(!own(this.s.actions,id)&&own(this.s.nodes,node),id,'Повторная находка или нет подхода / Missing approach');
    // The earliest supported interaction is not a manufacturing date. Reuse the
    // carrier's evidence only when the action explicitly identifies a particular item.
    const item=opts.item?this.s.entities[opts.carrier]:null;
    const origin=item?.origin??opts.made??null;
    const creator=item?.creator??opts.maker??null;
    const owner=this.entity('poi:'+id,'poi',name,parent,p,{role:kind,why:opts.reason,origin,creator,
      availableFrom:opts.availableFrom,carrier:item?.id||null});
    this.s.actions[id]={id,owner,kind,name,at:vec(p),node,range:1.85,requires:[],...opts};
    this.s.entities[owner].action=id;
    return owner;
  }
  focus(owner,name,p,yaw,pitch,span){
    this.s.views.push({owner,name,at:vec(p),yaw,pitch,span});
  }
  alert(entity,reason,field=''){
    this.s.issues.push({entity,field,reason});
  }
  slot(z,role,anchor){this.anchors.set(z+'.'+role,anchor)}
  locate(z,role){const a=this.anchors.get(z+'.'+role);check(a,z+'.'+role,'Для этого типа нет такого места / Unavailable placement',['Сменить роль','Сохранить вещь на складе','Выбрать другой тип']);return a}
  done(){
    for(const a of Object.values(this.s.actions)){
      const end=this.s.nodes[a.node].at;
      check(distance(end,a.at)<=a.range,a.id,'Находка вне досягаемости / Interaction out of reach');
    }
    return this.s;
  }
}
module.exports={Space,v,add,sub,lerp,xy,area,rect,intersects};
