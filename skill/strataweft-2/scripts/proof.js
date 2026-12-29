'use strict';
const {Field,range,xy,pass}=require('./motion');
const {check,round,vec}=require('./core');
function route(scene,from,to,flags){
  const dist=new Map([[from,0]]),pending=new Set([from]),prev=new Map();
  while(pending.size){
    const u=[...pending].reduce((a,b)=>dist.get(a)<=dist.get(b)?a:b);
    pending.delete(u);
    if(u===to)break;
    for(const e of scene.edges){
      if(!pass(e,flags)||e.a!==u&&e.b!==u||e.oneWay&&e.a!==u)continue;
      const v=e.a===u?e.b:e.a,cost=dist.get(u)+e.length;
      if((dist.get(v)??Infinity)<=cost)continue;
      dist.set(v,cost);prev.set(v,{u,v,e});pending.add(v);
    }
  }
  if(!dist.has(to))return null;
  const steps=[];
  for(let n=to;n!==from;){const k=prev.get(n);steps.unshift(k);n=k.u}
  return steps;
}
function traverse(scene,field,pos,e,forward,contact){
  const target=scene.nodes[forward?e.b:e.a].at;
  let length=0,p=pos,contacts=new Set();
  for(const t of [...(forward?e.via:e.via.slice().reverse()),target]){
    let last=p;
    const result=field.walk(p,t[0]-p[0],t[1]-p[1],false,(q,support)=>{
      length+=range(last,q);last=q;
      if(support)contacts.add(support);
      if(contact)contact(q,support);
    });
    if(xy(result,t)>.012||Math.abs(result[2]-t[2])>.203)
      return {ok:false,blocked:field.last||'height',pos:vec(result),target:t,length,contacts:[...contacts]};
    p=result;
  }
  return {ok:true,pos:vec(p),length,contacts:[...contacts]};
}
function auditEdges(scene,flags=new Set()){
  const field=new Field(scene,flags),failures=[];
  for(const e of scene.edges){
    for(const forward of e.oneWay?[true]:[true,false]){
      const node=scene.nodes[forward?e.a:e.b],p=field.settle(node.at);
      const result=p?traverse(scene,field,p,e,forward):{ok:false,pos:node.at,blocked:field.last};
      if(pass(e,flags)!==result.ok)failures.push({edge:e.id,forward,expected:pass(e,flags),...result});
    }
  }
  return failures;
}
class Walk {
  constructor(scene,initial=[]){
    this.s=scene;this.field=new Field(scene,new Set(initial));this.node=scene.start;
    this.pos=this.field.settle(scene.nodes[this.node].at);
    check(this.pos,this.node,'Нет опоры на старте');
    this.origin=this.pos.slice();this.actions=[];this.length=0;this.steps=[];this.touched=new Set();
    this.trace=[{at:vec(this.pos),distance:0}];
  }
  go(target){
    const path=route(this.s,this.node,target,this.field.flags);
    check(path,target,'Нет пути от '+this.node);
    for(const {u,v,e} of path){
      const start=this.pos;
      const result=traverse(this.s,this.field,start,e,e.a===u,(p,support)=>{
        if(xy(p,this.trace.at(-1).at)>.35)this.trace.push({at:vec(p)});
        if(support?.startsWith('link:'))this.touched.add(support.slice(5));
      });
      check(result.ok,e.id,'Физический проход закрыт '+JSON.stringify(result));
      this.pos=result.pos; this.length+=result.length;this.node=v;
      if(e.link)check(result.contacts.includes('link:'+e.link),e.link,'Тело не коснулось заявленного перехода');
      this.steps.push({id:e.id,a:u,b:v,link:e.link,at:this.pos,length:round(result.length)});
      this.trace.push({at:this.pos});
    }
    return this;
  }
  act(id){
    const a=this.s.actions[id];check(a,id,'Нет действия');
    this.go(a.node);
    check(this.field.use(id,this.pos),id,'Действие недоступно в точке '+this.pos);
    this.actions.push(id);this.trace.push({at:this.pos,action:id});
    return this;
  }
  end(goal=null){
    this.go(this.s.start);
    const drift=range(this.pos,this.origin);
    check(drift<.015&&(!goal||this.field.flags.has(goal)),this.node,'Возврат или цель не подтверждены');
    return {actions:this.actions,steps:this.steps,touched:[...this.touched],flags:[...this.field.flags],
      length:round(this.length),start:this.origin,end:this.pos,drift:round(drift),goal,trace:this.trace};
  }
}
module.exports={route,traverse,auditEdges,Walk};
