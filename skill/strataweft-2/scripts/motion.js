/* The browser and headless verifier run these exact contact and access tests. Units are hero heights. */
const Motion=(()=>{
'use strict';
const H=1,R=.184, STEP=.196, DROP=.405, CELL=4, GRAVITY=14, SPEED=3.5, JUMP=4.75, DASH=2.45;
const xy=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const range=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const active=(part,flags)=>!(part.hide&&flags.has(part.hide))&&(!part.show||flags.has(part.show));
const pass=(edge,flags)=>active(edge,flags)&&(edge.needs||[]).every(id=>flags.has(id));
const cell=(x,y)=>Math.floor(x/CELL)*1e6+Math.floor(y/CELL);
function shape(p){
  let [x,y,z]=p.p,[w,d,h]=p.size||[],[a,b,c]=p.end||[];
  if(p.type==='run'){
    let span=Math.hypot(a-x,b-y),u=(a-x)/span,v=(b-y)/span,r=p.w*.5;
    return {part:p,bounds:[Math.min(a,x)-r,Math.min(b,y)-r,Math.max(a,x)+r,Math.max(b,y)+r],
      at(X,Y,k){
        const along=(X-x)*u+(Y-y)*v;
        if(along< -k-1e-6||along>span+k+1e-6||Math.abs((Y-y)*u-(X-x)*v)>r+k+1e-6)return null;
        const top=z+(c-z)*Math.max(0,Math.min(1,along/span));
        return [top-p.d,top];
      }};
  }
  if(p.type==='drum'){
    const r=Math.max(w,d);
    return {part:p,bounds:[x-r,y-r,x+r,y+r],at(X,Y,k){return Math.hypot(x-X,y-Y)<=r+k?[z,z+h]:null}};
  }
  const co=Math.cos(p.angle||0),si=Math.sin(p.angle||0),dx=(Math.abs(w*co)+Math.abs(d*si))/2,dy=(Math.abs(w*si)+Math.abs(d*co))/2;
  return {part:p,bounds:[x-dx,y-dy,x+dx,y+dy],at(X,Y,k){
    const m=Math.abs((X-x)*co+(Y-y)*si)-w/2,n=Math.abs((Y-y)*co-(X-x)*si)-d/2;
    return m<=k+1e-6&&n<=k+1e-6&&(m<=0||n<=0||m*m+n*n<=k*k+1e-9)?[z,z+h]:null;
  }};
}
// Triangles use the same NW-SE diagonal as the renderer. Empty cells remain holes.
function ground(t,x,y){
  const u=(x-t.p[0])/t.step,v=(y-t.p[1])/t.step,i=Math.floor(u),j=Math.floor(v);
  if(i<0||j<0||i>=t.cols||j>=t.rows||t.cut?.[j*t.cols+i])return null;
  const dx=u-i,dy=v-j,k=j*(t.cols+1)+i, zz=t.heights;
  const a=zz[k],b=zz[k+1],c=zz[k+t.cols+2],d=zz[k+t.cols+1];
  const h=dx>dy?a+(b-a)*dx+(c-b)*dy:a+(c-d)*dx+(d-a)*dy;
  return h;
}
class Field{
  constructor(scene,flags=new Set()){
    this.scene=scene;this.flags=flags;this.grid=new Map();this.last=null;
    for(const p of scene.parts){
      if(!p.physics)continue;
      const body=shape(p),[x,y,X,Y]=body.bounds;
      for(let i=Math.floor((x-.4)/CELL);i<=Math.floor((X+.4)/CELL);i++)for(let j=Math.floor((y-.4)/CELL);j<=Math.floor((Y+.4)/CELL);j++){
        const k=i*1e6+j;if(!this.grid.has(k))this.grid.set(k,[]);
        this.grid.get(k).push(body);
      }
    }
  }
  near(x,y){return this.grid.get(cell(x,y))||[]}
  floor(x,y,ceiling,margin=.012){
    let best=-Infinity,owner=null;
    for(const t of this.scene.terrain){
      const h=ground(t,x,y);
      if(h!=null&&h>best&&h<=ceiling+.0001){best=h;owner=t.owner}
    }
    for(const o of this.near(x,y)){
      const p=o.part;
      if(!active(p,this.flags)||p.physics==='barrier'||p.physics==='water')continue;
      const z=o.at(x,y,p.physics==='solid'?0:margin)?.[1];
      if(z!==undefined&&z>best&&z<=ceiling+.0001){best=z;owner=p.owner}
    }
    return {z:best,owner};
  }
  collision(x,y,z,height=H,r=R,water=true){
    for(const t of this.scene.terrain){
      const h=ground(t,x,y);
      if(h!=null&&h>z+.015)return t.owner;
    }
    for(const o of this.near(x,y)){
      const p=o.part;
      if(!active(p,this.flags)||(!water&&p.physics==='water'))continue;
      const hit=o.at(x,y,p.physics==='floor'?.006:r);
      if(hit&&hit[0]<z+height-.003&&hit[1]>z+.004)return p.owner;
    }
    return null;
  }
  settle(pos,up=STEP,down=DROP){
    const [x,y,z]=pos,f=this.floor(x,y,z+up);
    if(f.z<z-down){this.last='edge';return null}
    this.last=this.collision(x,y,f.z);
    return this.last?null:[x,y,f.z];
  }
  // Small swept steps are also used for dashes and test replays.
  walk(p,dx,dy,slide=false,report=null){
    let n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.065)),q=p;
    for(let i=0;i<n;i++){
      const x=q[0]+dx/n,y=q[1]+dy/n;
      let t=this.settle([x,y,q[2]]);
      if(!t&&slide)t=this.settle([x,q[1],q[2]])||this.settle([q[0],y,q[2]]);
      if(!t)break;
      q=t;
      if(report)report(q,this.floor(q[0],q[1],q[2]+.005).owner);
    }
    return q;
  }
  can(id,pos){
    const a=this.scene.actions[id];
    if(!a||this.flags.has(id)||(a.requires||[]).some(r=>!this.flags.has(r)))return false;
    if(range(pos,a.at)>a.range||a.side&&a.side.sign*(pos[a.side.axis]-a.side.boundary)<.08)return false;
    const goal=this.scene.nodes[a.node].at;
    if(range(pos,goal)>a.range+.25)return false;
    // A control can sit on a surface, but cannot be operated through intervening masonry.
    for(let n=1;n<10;n++){
      const f=n/10;
      const idAt=this.collision(pos[0]+(a.at[0]-pos[0])*f,pos[1]+(a.at[1]-pos[1])*f,
        pos[2]+.64+(a.at[2]-pos[2]-.64)*f,.02,.005,false);
      if(idAt&&idAt!==a.owner&&idAt!==a.carrier)return false;
    }
    return true;
  }
  use(id,pos){if(!this.can(id,pos))return false;this.flags.add(id);return true}
  nearest(pos){
    return Object.values(this.scene.actions).filter(a=>this.can(a.id,pos)).sort((a,b)=>range(pos,a.at)-range(pos,b.at))[0];
  }
}
class Walker{
  constructor(field,p,skills={jumps:1,dashes:0}){
    this.field=field;this.p=p.slice();this.skills=skills;this.v=0;this.jumps=0;this.dashes=0;this.flying=false;this.safe=p.slice();this.falls=0;
  }
  jump(){
    if(this.jumps>=this.skills.jumps)return false;
    this.jumps++;this.flying=true;this.v=JUMP;return true;
  }
  dash(x,y){
    const n=Math.hypot(x,y);
    if(!n||this.dashes>=this.skills.dashes)return false;
    this.dashes++;
    for(let i=0;i<48;i++){
      const [a,b,z]=this.p,X=a+x*DASH/n/48,Y=b+y*DASH/n/48;
      if(this.field.collision(X,Y,z))break;
      this.p=[X,Y,z];
    }
    this.flying=true;return true;
  }
  tick(dt,x=0,y=0){
    const n=Math.max(1,Math.ceil(dt/.012)),s=dt/n,l=Math.max(1,Math.hypot(x,y));
    const dx=SPEED*x*s/l,dy=SPEED*y*s/l;
    for(let i=0;i<n;i++){
      const f=this.field,[X,Y,Z]=this.p;
      if(!this.flying){
        const p=f.walk(this.p,dx,dy,true);
        const ground=f.floor(X+dx,Y+dy,Z+STEP).z;
        if(ground<Z-DROP&&!f.collision(X+dx,Y+dy,Z)){this.flying=true;this.jumps=1;this.v=0}
        else {this.p=p;this.safe=p.slice();continue}
      }
      let xx=X+dx,yy=Y+dy;
      if(f.collision(xx,yy,Z)){xx=X;yy=Y}
      const next=Z+this.v*s-GRAVITY*s*s/2;
      this.v-=GRAVITY*s;
      const g=f.floor(xx,yy,Z+.006).z;
      if(this.v<=0&&g>=next&&Number.isFinite(g)&&!f.collision(xx,yy,g)){
        this.p=[xx,yy,g];this.safe=this.p.slice();this.flying=false;this.v=this.jumps=this.dashes=0;
      }else if(!f.collision(xx,yy,next))this.p=[xx,yy,next];
      else if(this.v>0)this.v=0;
      else this.reset();
      if(this.p[2]<this.safe[2]-10)this.reset();
    }
    return this.p;
  }
  reset(){this.p=this.safe.slice();this.flying=false;this.v=this.jumps=this.dashes=0;this.falls++}
}
return {H,R,STEP,DROP,SPEED,JUMP,DASH,GRAVITY,Field,Walker,ground,active,pass,xy,range};
})();
if(typeof module!=='undefined')module.exports=Motion;
