/* Local low-poly vocabulary. One node address per pickable batch. */
const Atelier=(()=>{
'use strict';
const {tint,blend,rgb}=Draw3D, {lerp,dist,point,clamp}=Spatial;
const materials={stone:0xc0aa89,limestone:0xe5cfa8,iron:0x566976,ceramic:0x99c7c2,timber:0xa26439,
 bronze:0xb07948,reed:0xc0965d,clay:0xcf7348,glass:0x80bdc1,basalt:0x616c74,brick:0xa65439};
const styles={
 medieval:[0xc8b28f,0x28656a,0xb86132,0xf7b54f],renaissance:[0xe7cfa5,0xb65235,0x437774,0xf7cc69],
 technological:[0x839fa5,0x35526a,0x25a9b5,0x8affea],ruin:[0x899386,0x445965,0x9a713e,0xe79f48]
};
const gold=0xe3a54c,teal=0x39ccbc,ink=0x26323b,iron=0x354653;
function hash(s){let h=7;for(const c of s)h=(Math.imul(h,31)+c.charCodeAt(0))>>>0;return h}
function random(s){let a=hash(s);return ()=>((a=Math.imul(a,1664525)+1013904223>>>0)/4294967296)}
function hull(pts){
 pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 function half(ps){
  const h=[];
  for(const p of ps){
   while(h.length>1){
    const a=h.at(-2),b=h.at(-1);
    if((b[0]-a[0])*(p[1]-a[1])-(p[0]-a[0])*(b[1]-a[1])>0)break;
    h.pop();
   }
   h.push(p);
  }
  return h.slice(0,-1);
 }
 return half(pts).concat(half(pts.slice().reverse()));
}
function build(doc,g,state,profile){
 const r=doc.records,w=doc.world,M=Draw3D.mesh();
 const {group,block:B,beam,quad,tri,drum:D,shadow,cap,rect,join,ring}=M;
 const val=id=>r[r[id]?.decision]?.values||{};
 const era=z=>w.sites[w.zones[z].site].era;
 function style(k){
  const preset=doc.profile?.eras?.[k]?.preset;
  const resolved=doc.knowledge?.styles[k];
  return profile.eras[k]||(Object.hasOwn(styles,resolved)?resolved:null)||[].concat(preset).find(v=>Object.hasOwn(styles,v))||'medieval';
 }
 const J=Object.values(g.parts),H=Object.values(g.spaces),edges=Object.values(g.edges);
 const fixed=(p,s,c)=>B(...p,...s,c);
 const ground={};
 const zoneColor=z=>styles[style(era(z))];
 const lamps=(x,y,z,c,h=1.1)=>{
  D(x,y,z,.17,.16,.16,iron,6);D(x,y,z+.16,.105,.062,h-.16,iron,6);
  D(x,y,z+h,.17,.13,.32,c,6);D(x,y,z+h+.32,.24,0,.23,iron,6);
 };
 function tree(x,y,z,h,col){
  shadow(x+.08*h,y+.05*h,z,h*.23,h*.19,0x385346);
  D(x,y,z,h*.046,h*.029,h*.43,0x534538,5);
  for(let i=0;i<3;i++)D(x,y,z+h*(.21+.19*i),h*(.25-.04*i),h*.015,h*.48,tint(col,1+i*.12),6,i*.3);
 }
 // Eroded terraces, cut from the hull of all connected exterior and interior bounds.
 if(g.land)landscapeArt(g,state,M,tree);
 else for(const [z,Z] of Object.entries(g.zones)){
  const rng=random(z),pts=[],hs=H.filter(s=>s.zone===z);
  const h=ground[z]=Math.min(...hs.map(b=>b.p[2]))-.27;
  for(const b of hs){
   const [x,y]=b.p;
   for(const p of b.path||[b.p])pts.push(...rect(p[0],p[1],h,b.s[0]+6,(b.path?b.s[0]:b.s[1])+6));
  }
  for(const e of edges)if(e.zone===z&&e.path.length&&g.spaces[e.b].zone===z)for(const p of e.path)pts.push(...rect(...p.slice(0,2),h,5,5));
  const border=hull(pts), outline=[],center=[0,1].map(k=>(Z.extent[k]+Z.extent[k+2])*.5);
  for(let j=0;j<border.length;j++){
   const a=border[j],b=border[(j+1)%border.length],cnt=Math.ceil(dist(a,b)/4.2);
   for(let n=0;n<cnt;n++){
    const p=lerp(a,b,n/cnt);
    outline.push([p[0]+(rng()-.5)*1.8,p[1]+(rng()-.5)*1.8,h]);
   }
  }
  group(Z.id,z,null,'terrain');
  const shelf=outline.map(([x,y])=>[x,y,h-1.1-rng()*.9]);
  const toe=shelf.map(([x,y])=>[center[0]+(x-center[0])*(.96+rng()*.09),center[1]+(y-center[1])*(.96+rng()*.09),h-7-rng()*3]);
  const base=toe.map(([x,y])=>[center[0]+(x-center[0])*.87,center[1]+(y-center[1])*.89,h-12]);
  const palette=[0x556852,0x536c61,0x586954,0x546b5e],green=palette[hash(z)%4];
  const frozen=val('zone:'+z).condition==='frozen';
  join(base,toe,0x233842,.11);cap(base,0x21313f);
  for(let j=0;j<outline.length;j++){
   const i=(j+1)%outline.length,[x,y]=outline[j];
   const rock=tint(0x54606a,.75+rng()*.5);
   tri(shelf[i],shelf[j],toe[i],rock);tri(shelf[j],toe[j],toe[i],tint(rock,.81));
   quad(outline[j],outline[i],shelf[i],shelf[j],tint(0x75634f,.76+rng()*.4));
   tri(outline[j],outline[i],[...center,h],tint(frozen?0xbdd3cc:green,.98+rng()*.035));
   const blocked=edges.some(e=>e.path.some((p,m)=>m&&Spatial.near([x,y],p,e.path[m-1]).d<e.width*.5+3));
   if(!blocked&&rng()<.61)tree(x,y,h,2+rng()*4.4,rng()<.13?0xb86831:rng()<.6?0x17483d:0x327064);
   else if(!blocked)D(x,y,h,.5+rng()*1.2,.36,.35+rng()*1.1,rock,5);
  }
  // Keep every planted cluster clear of the measured passage and street envelopes.
  const placed=[];
  for(let j=0;j<135;j++){
   const a=border[Math.floor(rng()*border.length)],b=border[Math.floor(rng()*border.length)];
   const p=lerp(lerp(a,b,rng()),[...center,h],.11+rng()*.38);
   if(hs.some(s=>s.path?s.path.some((v,i)=>i&&Spatial.near(p,s.path[i-1],v).d<s.s[0]/2+2.6):Spatial.inside(s,p,2.3))||
    edges.some(e=>e.path.some((v,i)=>i&&Spatial.near(p,e.path[i-1],v).d<e.width*.5+2.3))||
    placed.some(q=>dist(q,p)<2.7))continue;
   placed.push(p);
   const [x,y]=p;
   const base=frozen?0x9faeb8:rng()<.45?0x556749:0x476751;
   shadow(x,y,h,2.5,1.9,base);
   if(j%4===0){
    D(x,y,h,1.82,.78,rng()*1.9+.55,tint(0x88908a,.82+rng()*.3),6,.47);
    D(x+1.18,y,h,.94,.31,.87,0x8f9485,5);
   }else{
    const size=2.1+rng()*4.25;
    tree(x,y,h,size,j%5===0?0xd18438:j%3===0?0x376754:0x266057);
    if(j%2===0)tree(x+1.18,y+.6,h,size*.67,0x387660);
   }
  }
  for(const b of hs)if(!b.path){
   shadow(b.p[0]+.9,b.p[1]+.8,h,b.s[0]*.85,b.s[1]*.81,0x374d42);
   B(b.p[0],b.p[1],h-.12,b.s[0]+.65,b.s[1]+.65,b.p[2]-h+.08,0x7b7767,0,.96);
  }
 }
 function deck(a,b,width,col,rails,bridge,stair){
  const len=dist(a,b)||1,dir=[(b[1]-a[1])/len,(a[0]-b[0])/len];
  const side=(p,n,z=0)=>[p[0]+n*dir[0],p[1]+n*dir[1],p[2]+z];
  const num=stair||Math.max(1,Math.min(65,Math.ceil(len/1.9)));
  const thickness=bridge?.62:.24;
  beam(a,b,width,thickness,tint(col,.79));
  for(let k=0;k<num;k++){
   const p=lerp(a,b,k/num),q=lerp(a,b,(k+1)/num);
   if(stair)p[2]=q[2]=(p[2]+q[2])*.5;
   beam(side(p,0,.022),side(q,0,.022),width*.98,stair?.18:.04,tint(col,k%2?.98:1.07));
  }
  for(const sign of [-1,1]){
   const p=side(a,sign*width*.48),q=side(b,sign*width*.48);
   beam(side(p,0,.07),side(q,0,.07),.12,.15,tint(col,.7));
   if(!rails||len<2.6)continue;
   const steps=Math.max(1,Math.round(len/(bridge?5:3.4)));
   const u=lerp(p,q,Math.min(.43,(width*.5+.05)/len)),v=lerp(q,p,Math.min(.43,(width*.5+.05)/len));
   beam(side(u,0,.66),side(v,0,.66),.12,.11,bridge?gold:iron);
   for(let j=0;j<=steps;j++){
    const t=lerp(u,v,j/steps);
    B(...t,.18,.18,.73,tint(col,.85));
    if(bridge&&j%2===0)lamps(...t,0xffcb65,.87);
   }
  }
  if(bridge)for(let i=1,n=Math.ceil(len/8);i<n;i++){
   const p=lerp(a,b,i/n);
   if(g.land&&!g.land.piers.some(a=>dist(a.p,p)<.01))continue;
   D(p[0],p[1],p[2]-12,.98,.56,11,0x666969,7);D(p[0],p[1],p[2]-1.25,.56,1.38,.86,tint(col,.79),7);
  }
 }
 for(const s of H){
  const {p:[x,y,z],s:[a,b,h],id,zone,level}=s,values=val(id);
  const [wall,roof,trim,shine]=zoneColor(zone);
  group(id,zone,level);
  if(s.path){
   for(let i=1;i<s.path.length;i++){
    const p=s.path[i-1],q=s.path[i];
    deck(p,q,a,values.surface==='plates'?0x8fa8ac:0xbfa587,false,false,s.stairs?.[i-1]||0);
    D(...p,a*.5,a*.5,.02,0xaa987e,8);
    if(i%2){
     if(g.land){
      const mid=lerp(p,q,.5),k=(a*.5+.28)/dist(p,q);
      mid[0]+=(q[1]-p[1])*k;mid[1]-=(q[0]-p[0])*k;
      const base=Land.sample(g.land,...mid);
      if(base&&Land.closest(mid,s.path).d>a*.5+.12)lamps(...base.p,shine,1.5);
     }else lamps(p[0]-a*.52,p[1],p[2],shine,1.5);
    }
   }
   continue;
  }
  const paving=values.material==='ceramic'?0x729297:level?0x918473:0xa59b81;
  B(x,y,z-.28,a,b,.255,tint(paving,.7));
  const nx=Math.min(12,Math.ceil(a/1.5)),ny=Math.min(12,Math.ceil(b/1.5));
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
   const px=x-a/2+(i+.5)*a/nx,py=y-b/2+(j+.5)*b/ny;
   B(px,py,z-.07,a/nx-.022,b/ny-.022,.07,tint(paving,.93+((13*i+j*3)%7)*.02));
  }
  if(!level||['aisle','votive','nave','hall','vault'].includes(s.kind)){
   const R=Math.min(a,b)*.29;
   for(const [m,c] of [[1,iron],[.89,gold],[.82,roof],[.42,wall],[.31,trim]])
    cap(ring(x,y,z+.013+(1-m)*.012,R*m,8),c);
  }
  if(!level){
   for(const dx of [-1,1])for(const dy of [-1,1]){
    const X=x+dx*(a*.5+.36),Y=y+dy*(b*.5+.3);
    B(X,Y,z,.77,.77,1,wall);B(X,Y,z+1,.98,.98,.23,trim);lamps(X,Y,z+1.23,shine,1.2);
   }
  }
  if(s.kind==='channel'){
   // The drain, sill and high-water mark outlive the preview flood.
   const wide=a>=b,across=Math.min(a,b),len=Math.max(a,b);
   const grate=(u,v,d,l,w,h,c)=>B(x+(wide?u:v),y+(wide?v:u),z+d,wide?l:w,wide?w:l,h,c);
   for(const i of [-1,1]){
    grate(0,i*across*.34,0,len,.095,.036,0x526565);
    for(let j=0;j<4;j++){
     const u=j*len*.23-len*.345;
     grate(u,i*across*.41,0,len*.2,.115,.045,0x47797c);
    }
   }
   for(const u of [-len*.31,0,len*.31]){
    grate(u,0,0,.82,across*.5,.03,iron);
    for(let n=-3;n<=3;n++)grate(u+n*.106,0,.03,.06,across*.48,.032,0x889497);
    for(const j of [-1,1])grate(u,j*across*.244,.03,.86,.08,.041,0xb69056);
   }
  }
  if(state.wet(id)){
   group(id,zone,level,'water');
   B(x,y,z,a-.01,b-.01,.85,0x15627a);
   const rng=random(id);
   for(let j=0;j<7;j++)for(let i=0;i<11;i++){
    const u=x+a*((i+.5)/11-.5),v=y+b*((j+.5)/7-.5);
    B(u,v,z+.85,a/11,b/7,.01,tint(0x208fa8,.88+.18*rng()));
    if(rng()>.72)B(u,v,z+.861,a*(.02+.07*rng()),.035,.012,0x8fe8d8);
   }
  }
 }
 function landmark(kind,x,y,z,w,d,base,c,trim){
  const m=Math.min(w,d),a=Math.max(.24,m*.16);
  if(kind==='foundry'||kind==='machine'){
   for(const sign of [-1,1]){
    D(x+sign*a,y,z,a*.48,a*.36,a*2.75,kind==='machine'?iron:0x884937,6);
    D(x+sign*a,y,z+a*2.64,a*.51,a*.51,.3,kind==='machine'?teal:gold,6);
   }
  }else if(kind==='rampart'){
   for(let j=0;j<6;j++)B(x+(j/5-.5)*w*.9,y+d*.47,z,w*.09,.42,.85,base);
  }else if(kind==='beacon'){
   D(x,y,z,a,a*.72,a*2,base);D(x,y,z+2*a,a*.73,a*.73,.9,0xffda81);D(x,y,z+2*a+.9,a*1.15,0,a*1.5,c);
  }else if(kind==='water'){
   D(x,y,z,a*1.3,a*1.3,.5,trim);D(x,y,z+.5,a*1.15,a*1.15,.04,teal);
  }else if(kind==='trade'||kind==='archive'||kind==='hospital'||kind==='hall'){
   B(x,y,z,.09,.09,2.32,iron);B(x+a*.51,y,z+1.26,a,.1,.9,
    {hospital:0xe5d5b4,trade:0xbe4a25,hall:0x526098,archive:0x328478}[kind]);
  }else if(kind==='orchard')tree(x,y,z,3.3,0x277154);
  else if(kind==='rock')D(x,y,z,a*1.9,a*.42,1.7,0x7b858c,5);
  else if(kind==='sepulchre')D(x,y,z,.33,.14,1.12,0x526584,5);
  else if(kind==='sanctuary'){D(x,y,z,.12,.12,1.15,gold);D(x,y,z+1.15,.22,.6,.38,0xffc05d)}
 }

 for(const item of J){
  const s=g.spaces[item.owner],{id,role,zone,p:[x,y,z],s:[w0,d,h]}=item;
  const key=s?.place?'structure:'+zone+'.'+s.place:item.owner;
  const fam=r[key]?.template?.slice(6),form=r[key]?.form;
  const period=style(w.sites[r[key]?.site]?.era||era(zone));
  const [wall,tile,accent,shine]=styles[period];
  const theme=g.parts[key]?.family;
  const crypt=theme==='sepulchre'||s?.family==='funerary';
  const skin=doc.knowledge?val(key.replace('structure:','facade:')):{};
  const properties=doc.knowledge?val(key):{};
  const lens=profile.eras[w.sites[r[key]?.site]?.era||era(zone)];
  const tech=!lens&&properties.structure?properties.structure==='shell':period==='technological';
  const roof=crypt?0x475774:fam==='sanctum'?tile:hash(zone)%2?tile:accent;
  const material=lens?null:materials[skin.material||properties.material];
  const stone=material||(crypt?0xa5aba2:wall),trim=tint(stone,.69);
  const open=s&&(!s.place||['open','yard','courtyard'].includes(form));
  if(!s){
   if(!['trace','facade'].includes(role))continue;
   // Façade records describe the extent of the entire frontage, never a solid wall.
   // Detailed buildings use the actual cut walls and the entrance trim below.
   if(id.startsWith('facade:')||item.rooms?.length)continue;
   group(id,zone,null);
   B(x,y,z,w0,d,role==='trace'?.4:h,stone);
   landmark(item.family,x,y,z+(role==='trace'?.4:h+1),w0,d,stone,roof,trim);
   if(role==='facade')B(x,y,z+h,w0+.42,d+.45,1,roof,0,.6);
   continue;
  }
  const level=s.level;
  if(role==='wall'||role==='lintel'){
   if(open&&role==='lintel')continue;
   group(id,zone,level,open?'solid':'wall');
   const a=item.axis,sg=item.sign,w=a===0?d:w0;
   const plank=(pos,off,start,width,deep,height,c)=>{
    B(x+(a?pos:off),y+(a?off:pos),z+start,a?width:deep,a?deep:width,height,c);
   };
   const tall=open?.46:h;
   plank(0,0,0,w,.16,tall,role==='wall'?stone:trim);
   plank(0,0,tall-.18,w+.16,.31,.2,trim);
   if(s.kind==='channel'&&role==='wall'){
    plank(0,-sg*.085,0,w,.06,.84,0x5d7874);
    plank(0,-sg*.093,.84,w,.065,.06,0x93b1a5);
    if(w>1.3)for(let i=1;i<=7;i++)plank(w*.26,-sg*.13,i*.15,i%2?.13:.29,.04,.037,iron);
   }
   if(role==='lintel'){
    plank(0,-sg*.11,0,w,.16,.12,gold);
    continue;
   }
   group(id,zone,level,'base');
   plank(0,0,0,w,.32,.22,trim);
   group(id,zone,level,open?'solid':'wall');
   if(open||w<1.1)continue;
   const slots=clamp(Math.round(w/(skin.bayWidth||(tech?3.7:2.2))),1,12);
   for(let i=0;i<=slots;i++){
    const at=w*(i/slots-.5);
    plank(at,sg*.14,.06,.24,.38,h-.06,tint(stone,1.12));
    plank(at,sg*.22,.03,.4,.5,.45,trim);
    if(i===slots||w/slots<1.19)continue;
    const mid=at+w/slots*.5;
    const wid=skin.openings==='slits'?.26:skin.openings==='ribbon'||tech?w/slots*.69:Math.min(1.18,w/slots*.45);
    plank(mid,0,.74,wid+.18,.22,1.14,iron);
    plank(mid,0,.82,wid,.24,.94,shine);
    plank(mid,0,.8,.07,.26,1.03,trim);
    plank(mid,0,1.28,wid,.26,.07,trim);
    plank(mid,0,.67,wid+.35,.34,.12,trim);
    if(skin.openings==='arched'){
     for(let j=0;j<7;j++){
      const angle=j*Math.PI/6;
      plank(mid+wid*.51*Math.cos(angle),0,1.76+.39*Math.sin(angle),wid*.25,.33,.2,tint(stone,1.12));
     }
    }else if(!tech)plank(mid,0,1.86,wid+.23,.32,.14,tint(stone,1.15));
   }
  }else if(role==='roof'&&!open){
   group(id,zone,level,'roof');
   B(x,y,z-.1,w0,d,.24,trim);
   B(x,y,z+.12,w0-.05,d-.06,.13,gold);
   if(!tech&&(item.profile==='vaulted'||s.kind==='vault'||s.kind==='aisle'||crypt)){
    const radius=Math.min(w0,d)*.5-.3,rise=Math.min(.84,s.s[2]*.25);
    const arc=(i,u)=>[x+(w0<d?radius*Math.cos(i):u),y+(w0<d?u:radius*Math.cos(i)),z-rise-.12+rise*Math.sin(i)];
    for(const offset of [-.31,0,.31])for(let j=0;j<8;j++){
     const u=offset*Math.max(w0,d);
     beam(arc(j*Math.PI/8,u),arc((j+1)*Math.PI/8,u),.16,.15,j===3||j===4?gold:stone);
    }
   }
   if(doc.knowledge&&item.profile==='vaulted'){
    for(let i=0;i<10;i++){
     const u=(i+.5)/5-1;
     B(x+u*w0*.5,y,z+.22,w0*.105,d,h*Math.sqrt(1-u*u)+.04,tint(roof,1-.08*u));
    }
   }else if(tech||item.profile==='flat'){
    B(x,y,z+.25,w0,d,.45,roof);
    for(let i=-1;i<=1;i++)B(x+w0*i*.21,y,z+.7,w0*.14,d*.7,.22,0x52989e);
   }else{
    const tower=['votive','hall','bell','control','nave','stage','aisle'].includes(s.kind)||form==='tower';
    const tiers=tower?4:3;
    for(let j=0;j<tiers;j++){
     const fraction=1-j*.73/tiers;
     B(x,y,z+.24+h*j/tiers,w0*fraction+.13,d*fraction+.13,h/tiers+.015,tint(roof,1+.08*j),0,1-.73/(tiers*fraction));
    }
    if(tower){
     const R=Math.min(w0,d)*.18,Z=z+h+.2;
     D(x,y,Z,R,R,1.55,stone,8);D(x,y,Z+1.51,R*1.3,R*1.3,.18,gold);
     D(x,y,Z+1.7,R*1.46,R*.57,1.4,roof,8);D(x,y,Z+3.1,R*.6,.06,1.85,tint(roof,1.17),8);
     D(x,y,Z+4.92,.16,.06,.6,gold,6);
     for(let i=0;i<4;i++){
      const X=x+(i%2-.5)*(w0-.68),Y=y+(i<2?-.5:.5)*(d-.68);
      D(X,Y,z,.65,.54,1.7,stone,6);D(X,Y,z+1.67,.83,.04,2.15,roof,6);D(X,Y,z+3.8,.12,.01,.45,gold,5);
     }
    }else{
     B(x,y,z+h+.21,w0*.3,d*.3,.21,accent);
     if(crypt){
      D(x,y,z+h+.36,1.06,.69,.98,roof,8);D(x,y,z+h+1.34,.69,.09,.54,tint(roof,1.22));
      D(x,y,z+h+1.87,.11,.04,.67,gold,5);
     }
    }
   }
   // Fixed teaching instruments and the signal drum give different roof lines at map scale.
   const apex=z+(tech||item.profile==='flat'?.94:h+.43);
   if(s.kind==='lecture'){
    const R=Math.min(w0,d)*.405, copper=tech?0x4d91a1:0x439189;
    D(x,y,apex,R*1.12,R*1.08,.32,trim,12);
    D(x,y,apex+.32,R,R,1.4,wall,12);
    for(let j=0;j<12;j++){
     const a=Math.PI*j/6;
     D(x+R*Math.cos(a),y+R*Math.sin(a),apex+.4,.27,.24,1.4,stone,6);
    }
    D(x,y,apex+1.69,R*1.08,R*1.09,.22,gold,12);
    const Y=apex+1.91;
    for(let j=0;j<6;j++){
     const radius=n=>Math.sqrt(1-n*n/36)*R;
     D(x,y,Y+j*R/6,radius(j),radius(j+1),R/6,tint(copper,1+.05*j),12);
    }
    for(let j=0;j<9;j++){
     const u=j*Math.PI*2/9;
     beam([x+R*Math.cos(u),y+R*Math.sin(u),Y],[x+.09,y,Y+R+.4],.13,.13,gold);
    }
    D(x,y,Y+R,.39,.16,1.36,gold,8);
    B(x,y,Y+R+1.22,R*1.14,.18,.18,gold);
    D(x+R*.53,y,Y+R+1.15,.32,.21,.4,shine,8);
   }else if(doc.knowledge&&form==='tower'&&s.kind==='lookout'){
    const R=Math.min(w0,d)*.34;
    D(x,y,apex,R*1.2,R*.84,4,stone,8);D(x,y,apex+4,R*1.1,R*1.1,.42,trim,8);
    D(x,y,apex+4.42,R*.78,R*.78,2.22,shine,8);
    for(let a=0;a<8;a++)D(x+R*.88*Math.cos(a*.7854),y+R*.88*Math.sin(a*.7854),apex+4.43,.11,.11,2.22,iron,5);
    D(x,y,apex+6.6,R*1.15,.15,2.5,roof,8);
    D(x,y,apex+9,.14,.09,2.3,gold,6);B(x+.88,y,apex+10,1.9,.12,.79,accent);
   }else if(g.parts[key]?.rooms[0]===s.id||s.kind==='gate')
    landmark(theme,x,y,apex,w0,d,stone,roof,trim);
  }
 }
 for(const e of edges){
  const id=e.id,s=g.spaces[e.a],t=g.spaces[e.b],enabled=state.open(id);
  const cross=s.zone!==t.zone,level=cross?null:s.level;
  const isBridge=e.kind==='bridge'||cross;
  const col=e.kind==='return'?0xb48247:isBridge?0xc49665:e.kind==='seam'?0x735c73:0x9f9180;
  group(id,s.zone,level,'route');
  if(e.mode!=='walk'){
   for(const p of [s,t]){
    const [x,y,z]=p.p;
    const c=e.mode==='gap'?0xf24a44:enabled?teal:gold;
    group(id,p.zone,p.level,'route');
    cap(ring(x,y,z+.054,.89,12),c);cap(ring(x,y,z+.059,.76,12),iron);
    if(e.mode==='action')break;
    for(const side of [-1,1])B(x+side*.8,y,z,.14,.14,1.9,c);
    B(x,y,z+1.9,1.9,.18,.19,c);
    if(e.kind==='lift')for(const i of [-.56,.56])B(x+i,y,z,.052,.052,3,iron);
   }
   continue;
  }
  for(const seg of e.segments.map(id=>g.parts[id])){
   deck(seg.from,seg.to,e.width,col,true,isBridge,seg.steps);
   if(['crawl','arcade','spiral'].includes(e.kind)){
    const [p,q]=[seg.from,seg.to],bearing=Math.atan2(q[1]-p[1],q[0]-p[0]);
    const height=e.kind==='crawl'?1.14:2.5;
    for(let i=1,n=Math.ceil(dist(p,q)/2.8);i<n;i++){
     const [u,v,h]=lerp(p,q,i/n);
     for(const sign of [-1,1])B(u-sign*e.width*.48*Math.sin(bearing),v+sign*e.width*.48*Math.cos(bearing),h,.16,.15,height,iron);
     if(e.kind!=='spiral')B(u,v,h+height,.28,e.width+.18,.23,col,bearing);
    }
   }
   if(seg.id!==e.segments.at(-1))B(seg.to[0],seg.to[1],seg.to[2]-.22,e.width,e.width,.235,col);
  }
  // Thick arch piers make entrance silhouettes legible even at world scale.
  for(const [i,k] of e.ends.entries()){
   const p=g.ports[k],b=g.spaces[p.host],a=p.axis;
   if(b.path)continue;
   const [x,y,z]=p.p;
   group(id,b.zone,b.level,'route');
   const door=(dx,dz,width,depth,height,c)=>B(x+(a?dx:0),y+(a?0:dx),z+dz,a?width:depth,a?depth:width,height,c);
   for(const sign of [-1,1]){
    door(sign*(p.width*.5+.07),0,.17,.37,1.87,0x706957);
    if(isBridge||e.kind==='threshold')door(sign*(p.width*.5+.07),1.43,.21,.43,.28,0xffb851);
   }
   door(0,1.82,p.width+.42,.44,.22,e.kind==='return'?gold:0x685c4a);
   const face='facade:'+b.zone+'.'+b.place;
   if(g.zones[b.zone].entry===b.id&&r[id]?.source==='approach'&&g.parts[face]){
    group(face,b.zone,b.level,'wall');
    const palette=styles[style(w.sites[r[g.parts[face].owner]?.site]?.era||era(b.zone))];
    door(0,2.04,p.width+.74,.62,.16,palette[1]);
    door(0,2.2,p.width+.42,.55,.07,palette[2]);
    for(const offset of [-1,0,1])door(offset*p.width*.35,2.06,.13,.65,.11,gold);
    group(id,b.zone,b.level,'route');
   }
   if(!enabled&&g.barriers?.[id]){
    const gate=g.barriers[id].gates[i];
    if(gate){door(0,0,gate.width,.13,gate.height,iron);door(0,.81,gate.width,.17,.17,0xc87332)}
   }else if(!enabled||e.kind==='seam'){
    if(e.kind==='seam'&&enabled){door(0,.012,p.width,.23,.05,teal);continue}
    for(let j=-p.width*.43;j<=p.width*.47;j+=.21)door(j,0,.082,.12,1.86,iron);
    door(0,.81,p.width,.15,.17,0xc87332);
   }
   if(!e.both&&i===1)door(0,1.65,p.width,.15,.09,0xdb6c3f);
  }
 }
 for(const k of Object.keys(g.markers)){
  if(!k.startsWith('action:')||g.markers[k].related)continue;
  const m=g.markers[k],s=g.spaces[m.owner],[x,y,z]=m.p;
  group(k,s.zone,s.level,'control');
  D(x,y,z,.22,.17,.56,iron,6);
  const p=[x+(state.local.has(k)?.26:-.26),y,z+.98];
  beam([x,y,z+.56],p,.08,.08,gold);D(...p,.12,.12,.16,state.local.has(k)?teal:0xff8038,6);
 }
 for(const item of Object.values(g.items)){
  const {id,p,s,zone}=item,obj=r[id],v=r[item.variant],host=g.spaces[item.owner];
  const type=v.typeRef.slice(5),prop={...v.properties,...obj.local};
  const override={...profile.types[v.typeRef],...profile.variants[item.variant],...profile.instances[id]};
  const mat=override.material||prop.material;
  const styleKey=style(obj.origin.era),palette=styles[styleKey];
  const main=materials[mat]||palette[0],metal=styleKey==='technological'?0x57d8d8:gold;
  const broken=['worn','damaged','overgrown'].includes(prop.condition);
  const body=broken?tint(main,.76):main,light=palette[3],dark=tint(body,.53);
  const angle=Math.atan2(-item.facing[0],item.facing[1]);
  const at=(a,b,c)=>[p[0]+a*s[0]*Math.cos(angle)-b*s[1]*Math.sin(angle),p[1]+a*s[0]*Math.sin(angle)+b*s[1]*Math.cos(angle),p[2]+c*s[2]];
  const box=(x,y,z,w,d,h,col)=>B(...at(x,y,z),s[0]*w,s[1]*d,s[2]*h,col,angle);
  const lathe=(z,a,b,h,col,n=8)=>D(...at(0,0,z),a*s[0],b*s[0],s[2]*h,col,n);
  const rendered=group(id,zone,host?.level,'object');
  rendered.appearance={source:item.variant,era:obj.origin.era,style:styleKey,material:materials[mat]?mat:null,
   finish:prop.finish,condition:prop.condition,door:null,visualOverride:!!override.material};
  shadow(p[0],p[1],p[2]+.025,s[0]*.54,s[1]*.52,0x544b40);
  const form=override.shape||type;
  // The maker's emblem remains on the case even when a later owner replaces a door.
  function emblem(symbol,c,base=.89){
   if(!symbol||symbol==='none')return;
   const stripe=(x,z,w,h)=>box(x,.566,base+z,w,.024,h,c);
   if(symbol==='palm'||symbol==='reed'){
    stripe(0,0,.095,.026);
    for(let j=-2;j<=2;j++)stripe(j*.038,.018,.022,.074-.017*Math.abs(j));
   }else if(symbol==='knot'||symbol==='seal'){
    for(const i of [-1,1]){stripe(i*.056,.007,.016,.066);stripe(0,.034+i*.029,.105,.012)}
    if(symbol==='knot')stripe(0,-.009,.018,.098);
   }else for(let j=-2;j<=2;j++)stripe(j*.037,.011+.012*(j%2),.031,symbol==='wave'?.019:.059-.014*Math.abs(j));
  }
  switch(form){
   case 'cabinet':case 'rack':
    box(0,0,0,.98,.92,1,dark);box(0,0,.925,1,1,.075,body);
    for(let i of [-1,1])box(.45*i,0,.04,.095,1,.9,body);
    if(form==='rack'){for(let i=1;i<5;i++)box(0,.45,i*.19,.9,.12,.06,body);break}
    for(const side of [-1,1]){
     const wood=prop.parts?.door?.material,door=materials[wood]||body;
     if(wood&&materials[wood])rendered.appearance.door=wood;
     box(.213*side,.475,.092,.402,.08,.788,door);
     if(wood||v.shape!=='case.sealed'){
      for(let i=0;i<4;i++)box(.213*side,.524,.14+i*.175,.33,.05,.155,tint(door,.9+i*.04));
     }else box(.213*side,.52,.64,.22,.045,.11,teal);
     for(const z of [.24,.74])box(.356*side,.552,z,.075,.08,.035,metal);
     box(.064*side,.57,.43,.046,.1,.13,metal);
    }
    if(Object.values(g.markers).some(m=>m.carrier===id&&m.part==='door'&&m.mark==='scale')){
     box(-.21,.566,.647,.276,.024,.097,iron);
     for(let i=-4;i<=4;i++)box(-.21+i*.029,.583,.657,i?.009:.018,.015,i%2?.038:.08,i?0xe9d39d:0xffab3b);
    }
    box(0,.51,.91,.8,.06,.022,metal);
    emblem(prop.symbol,prop.finish==='incised'?dark:metal);
    if(obj.components.lock)box(0,.592,.38,.13,.12,.112,iron);
    break;
   case 'coffin':case 'chest':
    box(0,0,0,1,1,.67,dark);box(0,0,.1,1,.98,.5,body);
    if(g.finds&&Object.values(g.finds).some(f=>f.carrier===id&&state.has(f.id))){
     box(0,-.45,.62,1,.12,.81,body);box(0,0,.675,.87,.8,.04,ink);
    }else{box(0,0,.7,1,1,.21,body);box(0,0,.91,.84,.91,.09,body);}
    for(const i of [-1,1])box(.32*i,0,0,.085,1.034,.978,form==='chest'?metal:dark);
    box(0,.52,.48,.18,.08,.18,metal);break;
   case 'stool':case 'bench':case 'table':case 'lectern':
    for(const i of [-1,1])for(const j of [-1,1])box(.38*i,.34*j,0,.11,.18,.82,dark);
    box(0,0,.8,1,1,.2,body);if(form==='lectern')box(0,0,.97,.64,.65,.05,0xe9d69f);break;
   case 'statue':
    lathe(0,.5,.46,.11,dark);lathe(.11,.42,.4,.1,metal);
    lathe(.21,.36,.17,.39,body);lathe(.59,.18,.27,.17,body);
    if(!broken){lathe(.76,.12,.17,.1,body);lathe(.86,.17,.12,.08,body);lathe(.94,.19,.05,.06,metal)}
    else lathe(.75,.165,.103,.03,dark);
    for(let i of [-1,1])box(.24*i,.19,.55,.115,.49,.105,body);
    D(...at(0,.36,.6),s[0]*.13,s[0]*.31,s[2]*.083,metal,8);break;
   case 'brazier':
    for(const i of [-1,1])box(.26*i,0,0,.1,.45,.36,iron);
    lathe(.29,.29,.49,.29,body);lathe(.58,.49,.49,.06,metal);
    lathe(.64,.37,0,.36,light,5);break;
   case 'lamp':
    lathe(0,.19,.12,.36,iron);lathe(.35,.22,.49,.2,metal);lathe(.55,.38,.18,.34,light);
    lathe(.89,.33,0,.11,iron);break;
   case 'urn':
    lathe(0,.24,.49,.47,dark);lathe(.47,.49,.25,.34,body);lathe(.81,.22,.31,.14,metal);lathe(.95,.31,.24,.05,body);break;
   case 'basin':case 'bowl':case 'planter':
    lathe(0,.33,.22,.19,dark);lathe(.19,.21,.45,.67,body);lathe(.86,.46,.45,.12,prop.parts?.rim?iron:metal);
    lathe(.98,.38,.38,.01,prop.condition==='frozen'?0xbbf8ff:form==='planter'?0x478355:0x3795ab);break;
   case 'bell':
    lathe(0,.15,.15,.1,iron);lathe(.1,.46,.29,.53,body);lathe(.63,.29,.15,.24,metal);lathe(.87,.1,.1,.13,iron);break;
   case 'anvil':
    box(0,0,0,.82,.8,.19,dark);box(0,0,.19,.4,.56,.54,iron);box(0,0,.73,1,1,.27,iron);break;
   case 'console':case 'board':case 'mark':case 'relief':
    box(0,0,0,1,.74,1,body);box(0,.4,.18,.81,.10,.68,form==='console'?0x194352:dark);
    for(let i=0;i<4;i++)box(0,.47,.25+i*.145,i%2?.4:.62,.07,.064,form==='console'?teal:metal);
    break;
   case 'barrier':case 'gauge':case 'winch':
    for(let i of [-1,1])box(.34*i,0,0,.18,.65,.96,dark);
    for(let i=1;i<=4;i++)box(0,.2,i*.21,1,.4,.092,body);
    if(form==='winch')lathe(.26,.36,.36,.44,metal);break;
   case 'orrery':case 'sundial':case 'hourglass':
    lathe(0,.41,.38,.07,dark);lathe(.07,.15,.09,.25,metal);
    if(form==='hourglass'){
     lathe(.27,.29,.06,.31,light);lathe(.58,.06,.29,.34,light);lathe(.92,.38,.38,.08,dark);
     for(const a of [-1,1])box(.33*a,0,.05,.05,.06,.92,metal);
    }else if(form==='sundial'){
     lathe(.31,.49,.47,.12,body);box(0,0,.42,.055,.26,.56,metal);
     for(let a=0;a<12;a++)box(.37*Math.cos(a*Math.PI/6),.37*Math.sin(a*Math.PI/6),.43,.05,.05,.03,dark);
    }else{
     lathe(.3,.065,.065,.47,dark);lathe(.71,.05,.13,.14,gold);lathe(.85,.13,.04,.14,gold);
     for(let i=0;i<3;i++){
      const a=2.23*i+.41,dx=(.27+.075*i)*Math.cos(a),dy=(.27+.075*i)*Math.sin(a),h=.37+i*.155;
      beam(at(0,0,h),at(dx,dy,h),.027,.028,metal);D(...at(dx,dy,h),s[0]*.08,s[0]*.05,.105,[teal,body,light][i],6);
     }
    }break;
   case 'microscope':case 'press':case 'abacus':
    box(0,0,0,.98,.96,.12,dark);
    if(form==='abacus'){
     for(const i of [-1,1])box(i*.46,0,.11,.085,.5,.81,body);
     for(let i=0;i<4;i++){
      box(0,0,.24+i*.175,.89,.1,.041,metal);
      for(let j=0;j<5;j++)box(-.34+j*.104+(j<i?0:.24),0,.20+i*.175,.077,.37,.12,j<i?body:gold);
     }
    }else{
     box(0,-.31,.09,.19,.27,.9,body);box(0,-.05,.86,.31,.76,.115,dark);
     box(0,.09,.32,.78,.71,.073,body);lathe(.53,.16,.19,.35,metal);
     if(form==='press')box(0,0,.45,.71,.48,.08,dark);
     else box(0,.09,.405,.27,.29,.035,light);
    }break;
   case 'vitrine':case 'reliquary':case 'server':case 'loom':case 'packstand':case 'toolwall':
    box(0,0,.01,.99,.94,.1,body);box(0,0,.9,.99,.94,.1,dark);
    for(const i of [-1,1])box(i*.45,0,.09,.087,.88,.81,body);
    if(form==='loom'){
     for(let i=-4;i<=4;i++)box(i*.087,0,.08,.024,.094,.81,i%2?metal:light);
     box(0,.1,.48,.94,.19,.071,body);
    }else if(form==='toolwall'){
     box(0,0,.1,.9,.42,.8,dark);
     for(let i=-2;i<=2;i++){box(i*.16,.33,.24,.035,.4,.45,body);box(i*.16,.35,.61,.121,.43,.11,metal)}
    }else if(form==='server'){
     box(0,0,.08,.84,.83,.81,iron);
     for(let i=0;i<7;i++){box(0,.43,.16+i*.102,.78,.07,.07,dark);box(-.31,.49,.17+i*.102,.13,.05,.024,teal)}
    }else{
     box(0,-.45,.1,.86,.065,.82,dark);box(0,0,.29,.82,.84,.078,metal);
     if(form!=='packstand'){lathe(.36,.14,.23,.24,metal);lathe(.6,.23,.11,.2,light)}
    }break;
   case 'register_desk':case 'mapdesk':case 'cot':case 'pallet':case 'reedmat':
    if(form==='reedmat'||form==='pallet'){
     for(let i=-4;i<=4;i++)box(i*.109,0,.08,.097,1,.83,i%2?body:dark);
    }else{
     for(const i of [-1,1])for(const j of [-1,1])box(i*.4,j*.38,0,.12,.14,.68,dark);
     box(0,0,.62,1,1,.17,form==='cot'?0xe6d6be:body);
     box(0,form==='cot'?-.32:0,.8,.72,form==='cot'?.24:.56,form==='cot'?.18:.04,form==='cot'?light:0xe8cc8f);
     if(form!=='cot')for(const i of [-1,1])box(i*.33,0,.82,.08,.71,.075,metal);
    }break;
   case 'crate':case 'seedbox':case 'ballot':case 'salvage_bin':case 'battery':case 'oven':
    box(0,0,.03,.98,.97,.84,body);box(0,0,.86,1,1,.12,dark);
    if(form==='oven'){box(0,.5,.22,.69,.07,.42,ink);box(0,.55,.23,.53,.04,.14,0xf58f39)}
    else if(form==='battery')for(const i of [-1,1])box(.34*i,0,.94,.12,.21,.065,i<0?teal:metal);
    else if(form==='ballot')box(0,0,.98,.6,.1,.02,ink);
    else for(const i of [-1,1])box(.33*i,.49,.03,.095,.06,.87,dark);
    break;
   case 'turbine':case 'tackle':case 'valve':
    lathe(0,.24,.16,.45,dark);lathe(.43,.065,.065,.45,metal);
    for(let a=0;a<8;a++){
     const x=Math.cos(a*.25*Math.PI),y=Math.sin(a*.25*Math.PI);
     beam(at(0,0,.74),at(.42*x,.42*y,.74),.039,.037,metal);
     D(...at(.4*x,.4*y,.67),s[0]*.084,s[0]*.077,.12,body,6);
    }
    break;
   case 'buoy':case 'washstand':case 'censer':case 'chalice':
    lathe(0,.37,.16,.13,dark);lathe(.13,.13,.1,.33,metal);lathe(.46,.12,.49,.36,body);
    lathe(.82,.49,form==='buoy'?.11:.49,.16,metal);if(form!=='buoy')lathe(.98,.39,.38,.02,form==='washstand'?teal:ink);break;
   case 'beacon_lens':case 'pitlamp':
    lathe(0,.4,.28,.26,dark);lathe(.26,.4,.44,.51,light);lathe(.77,.46,.16,.23,metal);
    for(const i of [-1,1])box(.37*i,0,.24,.06,.12,.56,iron);break;
   case 'breaker':case 'tablet':case 'screen':
    box(0,0,0,.97,.88,.98,body);
    for(let i=-2;i<=2;i++)box(i*.17,.45,.26,.081,.15,form==='screen'?.68:.48,dark);
    if(form==='breaker')for(const i of [-1,0,1])box(i*.27,.53,.57,.15,.3,.13,i?metal:teal);
    break;
   case 'marker':
    box(0,0,0,1,1,.12,iron);box(0,0,.12,.83,.82,.88,0xb96748);
    box(0,.43,.45,.64,.085,.41,ink);box(0,.48,.61,.085,.025,.185,gold);
    box(0,.48,.51,.085,.025,.055,gold);break;
   default:
    group(id,zone,host?.level,'unresolved');
    box(0,0,0,1,1,1,0xe5795a);box(0,.51,.42,.75,.03,.12,ink);
  }
  if(broken&&form!=='statue')for(let j=0;j<3;j++)box(.2-j*.08,.56,.17+j*.06,.14,.03,.03,dark);
 }
 return M.batches;
}
return {build,materials,styles};
})();
