'use strict';
const {move}=require('./core');
const {arch}=require('./route-network');
const {line,hearing}=require('./route-motion');
const {active,Field,range}=require('./motion');
const {play}=require('./route-search');
const {box}=require('./route-space');
function hide(d){
 const k=d.useSlot('secret'),{tr,g}=d;if(!k)return;
 const place=(id,x,y,h=0,r=1)=>d.node(id,x,y,h,tr('Укрытие','Hiding place'),r);
 const foot='d';
 function chest(node,key='find'){
    const p=d.at(node);
    for(const [z,mat] of [[0,'oak'],[.29,'brass']])box(g,d.owner,move(p,.49,.42,z),[.63,.47,z?.13:.33],mat,{hide:key});
    d.take(node,key,tr('Забрать находку','Collect find'),'Collect find',{paint:'gold'});
    d.marker(node,'find',d.local[node],{when:key});
 }
 const seam=(from,to,flag='secret',ru='Проверить шов',en='Inspect seam',mat='stone')=>{
   d.take(from,flag,ru,en,{paint:'bronze'});
   d.gate(from,to,flag,{w:1.53,block:{mat}});
 };
 const clue=(node,dx,dy)=>{
   const [x,y,z]=d.local[node];
   for(const s of [0,.43,.86])d.block(x+dx+s*.44,y+dy,z,.22,.42,.045,'brass');
   d.marker(node,'trace',[x+dx,y+dy,z+.05]);
 };
 switch(k){
 case 'false-end':
   place('alcove',23,11);place('recess',18,15);
   d.go(foot,'alcove');clue('alcove',-.84,.72);seam('alcove','recess');chest('recess');break;
 case 'void-clue':
   place('nearWall',21,12);place('room',16,14,0,2.01);d.go(foot,'nearWall');
   for(const y of [11.8,16.42])d.block(16,y,-.43,5.86,.24,3.16,d.mat);
   for(const x of [14,16,18])d.block(x,11.61,.72,.76,.15,1.21,'glass');
   d.block(16,14,2.8,6,5,.33,'tile',{layer:'roof'});
   clue('nearWall',-.53,0);seam('nearWall','room');chest('room');break;
 case 'disguised-control':
   place('hide',23,12);clue(foot,.46,.68);
   d.block(21.75,7.58,0,.83,.61,.74,'oak');
   seam(foot,'hide','shift','Сдвинуть чашу на столе','Move the bowl on the table','timber');chest('hide');break;
 case 'double-secret':
   place('alcove',23,12);place('recess',17,15,.38);
   clue(foot,.41,.7);seam(foot,'alcove');chest('alcove');
   d.take('alcove','second','Осмотреть дно','Inspect the lining',{need:['find']});
   d.gate('alcove','recess','second');d.take('recess','ledger','Прочесть завещание','Read the last will');break;
 case 'hidden-region':
   place('yard',23,14,1.25,2.13);place('shop',16,16,1.25,1.85);place('home',12,17,1.25,1.49);
   clue(foot,.44,.39);seam(foot,'yard');d.go('yard','shop');d.go('shop','home');
   arch(d,16,16,1.25);d.take('shop','chart','Получить карту службы','Get a service chart');
   d.take('home','aid','Найти убежище','Find shelter',{need:['chart']});break;
 case 'hidden-retreat':
   place('safe',22,13,.18,1.83);clue(foot,.43,.82);seam(foot,'safe');
   d.block(22,13,2.55,4.35,4.07,.26,'slate',{layer:'roof'});
   d.edge('safe','safe',{kind:'rest',seconds:4,set:['rest'],not:['rest'],label:tr('Отдохнуть','Rest')});
   d.gate('in','safe','rest',{via:[[-3.58,6,1.19],[-2.45,15,1.55],[13,18,1.23]],block:{t:.92},w:1.33});
   break;
 case 'threshold-cache':
   place('cache',-.5,10,.28);
   d.go('c','cache',{w:1.21});chest('cache');clue('c',-.74,.46);break;
 case 'off-axis':
   place('edge',25,9.86,-.56);place('pocket.side',27,13,-1.1);
   d.go(foot,'edge',{w:1.48});d.go('edge','pocket.side',{w:1.35});clue('edge',-.31,.56);chest('pocket.side');break;
 case 'terminus':
   place('grave',22,13.14);d.go(foot,'grave',{via:[[24.17,10,0]],w:1.43});
   d.post(22,13.86,0,1.9,d.mat,.54);
   d.take('grave','record','Снять оттиск имени','Take an impression of the name');break;
 case 'repeat-cell':
   for(const [x,n,r] of [[1,'c','lesson'],[23,foot,'later']]){
     place(r,x,12);clue(n,.34,.7);
     d.take(n,r,'Нажать на знакомый знак','Press the matching sign',{need:r==='later'?['lesson']:[]});
     d.gate(n,r,r);chest(r,'prize'+r);
   }
   break;
 default:throw Error('Unknown secret '+k);
 }
}
// Pillars and parapets can occlude a cue even when the player can walk
// through them. Find the front face of a signal before its stand or shade.
function facings(g,flags=new Set(g.initial),planned=false){
 const cues=g.marks.filter(m=>m.kind==='cue');
 const parts=g.parts.filter(p=>p.type==='box'&&p.layer!=='collision'&&(planned||!p.physics)).map(p=>{
   const lamp=cues.find(m=>p.owner===m.owner&&range(m.at,p.p)<.01);
   return {...p,physics:'solid',owner:lamp?'signal.'+lamp.at.join(','):p.owner};
 });
 return new Field({parts,terrain:[]},flags);
}
function signs(d){
 const k=d.useSlot('cue'),{g}=d;if(!k)return;
 const signal=(id,p,target,opts={})=>{
   d.marker(id,'cue',p,{target,...opts});
   d.block(...p,.33,.36,.42,opts.mat||'light',{...(opts.when?{show:opts.when}:{})});
 };
 switch(k){
 case 'landmark':{
   const obstacles=facings(g,undefined,true);
   const positions=[[23,1.35],[24.65,1.34],[25.35,-.75],[23.18,-1.36],[22.72,.92]];
   const options=[5.61,7.21,8.75].flatMap(h=>positions.map(([x,y])=>[x,y,h]));
   const [x,y,h]=options.find(([x,y,h])=>['a','c'].every(n=>!line(obstacles,move(g.nodes[n],0,0,.83),d.point(x,y,h+.18))))||options[0];
   d.post(x,y,-.25,h-.01,d.mat,.76);
   d.block(x,y,h-.24,1.24,1.24,.24,'brass');
   d.block(x,y,h+.46,1.03,1.03,.15,d.mat);
   signal('a',[x,y,h],'out');
   d.marker('c','cue',[x,y,h],{target:'out'});break;
 }
 case 'preview':
   signal('in',[3.1,-6,1.47],'a');d.post(3.1,-6,0,1.54,'copper');
   for(const x of [2.12,3.88])d.post(x,-7,0,2.06,'copper',.27);
   d.block(3,-7,2.04,2.34,.64,.21,d.mat);break;
 case 'trace':
   for(const i of [1,2,3,4,5,6])d.block(i*.42,-i,.015-.48*Math.min(1,(i-1)/1.9,(7-i)/1.9),.58,.44,.08,'silt');
   d.block(2.8,-6,0,.63,.51,.45,'copper');
   signal('in',[2.8,-6,.43],'a',{mat:'brass'});break;
 case 'breadcrumb':
   for(const [a,b,x,y,h] of [['in','c',2.42,6.47,3.37],['c','d',20.62,6.46,3.37],['d','out',22.2,5.75,2.38]]){
     signal(a,[x,y,h],b);d.post(x,y,0,h,'wood');d.block(x,y,h-.13,.31,.31,.13,'copper');
     d.block(x,y,h+.42,.55,.55,.13,'tile');
   }
   break;
 case 'gesture':{
   const n=g.marks.find(m=>m.kind==='find')?.node||'out',p=d.local[n];
   const x=18.92,y=8.36,a=Math.atan2(p[1]-y,p[0]-x),r=.84;
   d.post(x,y,-2,.33,'stone',.71);d.post(x,y,.33,1.51,'bronze',.43);
   d.post(x,y,1.51,1.87,'stone',.35);
   for(let i=0;i<=5;i++)d.block(x+r*Math.cos(a)*i/5,y+r*Math.sin(a)*i/5,1.31,.21,.21,.16,'brass');
   signal('d',[x+r*Math.cos(a),y+r*Math.sin(a),1.27],n,{direction:[Math.cos(a),Math.sin(a)]});break;
 }
 case 'sound':
   signal('a',[11,-5,3],'b',{sound:true,compare:'b'});d.post(11,-5,0,3.05,'iron');
   d.block(11,-5,2.37,.81,.81,.56,'brass');
   d.block(18.32,-6.46,1.29,.28,1.48,1.43,d.mat,{physics:'solid'});
   for(const y of [-5.81,-7.11])d.post(18.32,y,-.63,1.29,'iron',.16);
   d.post(19.62,-6.24,-.42,1.04,'brass');
   signal('b',[19.62,-6.24,1.04],'out',{mat:'gold'});break;
 case 'hazard-code':
   // The first example is harmless. Both approaches to the dusty work
   // floor repeat its colours. Either extraction lever clears both ends.
   d.block(.88,.74,0,.63,.54,.32,'black');
   d.block(.88,.74,.32,.49,.32,.19,'red');
   for(const [x,n] of [[4,'a'],[20,'b']]){
     d.block(x,-6.12,0,.63,.54,.32,'black');signal(n,[x,-6.12,.32],n==='a'?'b':'a',{mat:'red'});
     d.take(n,'extract','Очистить воздух','Ventilate the work floor',{handle:[d.local[n][0],-7.83,.63]});
     for(const e of g.edges)if(e.from===n&&g.elements[e.owner]?.slot==='terrain'&&e.from!==e.to){
       (e.need??=[]).push('extract');
     }
     for(let j=0;j<3;j++)d.block(x,-7.87,.18+j*.32,.62-j*.11,.55,.28,'silt',{hide:'extract'});
   }
   break;
 case 'feedback':{
   const target=g.edges.find(e=>e.kind==='use'&&e.set?.length);
   if(!target)d.take('c','readout','Подать сигнал','Send signal');
   const key=target?.set[0]||'readout';
   d.block(2,5,1.67,.5,.44,.59,'red',{hide:key});
   d.post(2,5,-.16,1.71,'iron');signal('in',[2,5,1.67],'c',{when:key});break;
 }
 case 'transition':
   for(const [x,mat] of [[-.69,'brick'],[.61,'steel']])d.post(x,1.55,-1.11,2.61,mat,.63);
   d.block(-.04,1.55,2.36,1.87,.66,.24,d.mat);
   signal('c',[.61,1.55,2.62],'in');signal('a',[-.69,1.55,2.62],'in',{mat:'brass'});break;
 case 'false-route':
   d.node('dead',-5.31,-2.7,0,d.tr('Глухой проход','Blind passage'));d.go('in','dead',{w:1.12});d.barrier('dead','a',null,{t:.21,mat:'rock',width:1.99});
   d.block(-4.37,-3.17,.52,1.02,.24,.16,'oak');
   signal('dead',[-4.37,-3.17,.68],'a',{mat:'red'});break;
 default:throw Error('Unknown cue '+k);
 }
}
function sightline(g,m){
 return {eye:move(m.kind==='edge'?m.at:g.nodes[m.node],0,0,.83),
   point:m.kind==='cue'?move(m.at,0,0,.18):move(g.nodes[m.target],0,0,.7)};
}
function sight(g,f,solution){
 const read=[],decor=g.marks.some(m=>m.kind==='cue')&&facings(g);
 for(const m of g.marks.filter(m=>m.kind==='cue'||m.kind==='view'||m.kind==='edge')){
   const {eye,point:centre}=sightline(g,m);
   const initial=f.flags;
   let switchTest;
   if(m.when){
     // A clear line to an unlit lamp is not feedback. Reach the actual
     // control, then compare the two pieces of geometry at this indicator.
     const edge=g.edges.find(e=>e.set?.includes(m.when)&&solution?.moves.includes(e.id));
     const path=edge&&solution.toEdge(edge.id);
     const replay=path&&play(g,path);
     const lamp=g.parts.find(p=>p.owner===m.owner&&p.show===m.when);
     const stop=g.parts.find(p=>p.owner===m.owner&&p.hide===m.when);
     const before=new Set(replay?.frames.at(-2)?.flags||g.initial);
     if(replay?.ok)f.flags=replay.state.flags;
     const changed=!!(replay?.ok&&lamp&&stop&&active(stop,before)&&!active(lamp,before)
       &&active(lamp,f.flags)&&!active(stop,f.flags));
     switchTest={when:m.when,command:edge?.id,path,changed};
   }
   if(decor)decor.flags=f.flags;
   const probe=target=>{
     const front=m.kind==='cue'?line(decor,eye,target):null;
     return line(f,eye,target)||(front&&front!=='signal.'+m.at.join(',')?front:null);
   };
   let point=centre,obstruction=probe(point);
   if(obstruction&&m.kind==='cue'){
     for(const h of [.34,.1]){
       const q=move(m.at,0,0,h);
       if(!probe(q)){point=q;obstruction=null;break}
     }
   }
   read.push({from:m.node,to:m.target,kind:m.kind,owner:m.owner,eye,point,
     visible:!obstruction&&(!m.when||switchTest.changed),obstruction,
     ...switchTest,
     ...(m.sound?{volume:hearing(f,eye,point),other:m.compare,
       behind:hearing(f,move(g.nodes[m.compare],0,0,.83),point)}:{})});
   f.flags=initial;
 }
 return read;
}
module.exports={signs,hide,sight,sightline};
