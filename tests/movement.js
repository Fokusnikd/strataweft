'use strict';
const assert=require('node:assert/strict');
const base='../skill/strataweft-2/scripts/';
const {compile}=require(base+'compile');
const {asset,round}=require(base+'core');
const {Field,Walker,xy,range,SPEED}=require(base+'motion');
const {route}=require(base+'proof');
const {exercise}=require(base+'traversal');
function controller(scene,trial,rate){
  const f=new Field(scene,new Set(['close:'+trial.closed]));
  let node=scene.start;
  const origin=f.settle(scene.nodes[node].at);
  // Drive the same continuous controller as WASD. No direct position updates, jumps, dashes or resets.
  const hero=new Walker(f,origin,{jumps:0,dashes:0});
  const dt=1/rate,touched=new Set(),used=[];
  let length=0,steps=0;
  function go(target){
    const course=route(scene,node,target,f.flags);assert.ok(course,target);
    for(const {u,v,e} of course){
      for(const next of [...(e.a===u?e.via:e.via.slice().reverse()),scene.nodes[v].at]){
        const limit=Math.ceil(xy(hero.p,next)/SPEED*rate)+4;
        for(let i=0;i<limit&&xy(hero.p,next)>.0001;i++){
          const p=hero.p,r=Math.max(xy(p,next),SPEED*dt);
          hero.tick(dt,(next[0]-p[0])/r,(next[1]-p[1])/r);
          steps++;length+=range(p,hero.p);
          const owner=f.floor(...[hero.p[0],hero.p[1],hero.p[2]+.005]).owner;
          if(owner?.startsWith('link:'))touched.add(owner.slice(5));
          assert.equal(hero.falls,0,e.id);assert.equal(hero.flying,false,e.id);
        }
        assert.ok(xy(hero.p,next)<.005&&Math.abs(hero.p[2]-next[2])<.204,JSON.stringify({edge:e.id,position:hero.p,next,block:f.last}));
      }
      node=v;
    }
  }
  for(const id of trial.actions){
    const action=scene.actions[id];go(action.node);
    assert.equal(f.nearest(hero.p)?.id,id,'Action needs to be available from first person');
    assert.ok(f.use(id,hero.p));used.push(id);
  }
  go(scene.start);assert.deepEqual([...touched],[trial.via]);assert.deepEqual(used,trial.actions);
  assert.ok(range(hero.p,origin)<.005);assert.ok(f.flags.has(trial.goal));
  return {via:trial.via,rate,ticks:steps,distance:round(length),drift:round(range(hero.p,origin)),falls:hero.falls,used};
}
function test(){
  const w=compile(asset('../examples/cups')),scene=w.snapshots.at(-1);
  const runs=w.walks.flatMap(t=>[30,60,120].map(r=>controller(scene,t,r)));
  const f=new Field(scene),[x,y,z]=scene.sites[0].entry;
  assert.equal(f.settle([x-7,y+9.81,z]),null);
  assert.equal(f.last,'foresteps:city');
  const onGrass=[x-8,y+12.25,z],p=f.settle(onGrass);
  assert.ok(p);
  const supports=new Set();
  const q=f.walk(p,5,0,false,(_,id)=>supports.add(id));
  assert.ok(xy(p,q)>4.95);
  assert.deepEqual([...supports],['terrain:city']);
  assert.ok(Math.abs(q[2]-p[2])>.0001);
  for(const name of ['city.arcade.high','city.arcade.under','city.loft']){
    const node=scene.nodes[name];
    assert.ok(node&&f.settle(node.at),name);
  }
  const wall=new Field({terrain:[],parts:[{type:'box',p:[0,0,-.1],size:[6,3,.1],owner:'floor',physics:'floor'},
    {type:'box',p:[0,0,0],owner:'wall',size:[.12,3,2],physics:'solid'}]});
  const player=new Walker(wall,[-1,0,0],{jumps:1,dashes:1});
  assert.ok(player.dash(1,0));assert.ok(player.p[0]<-.2);assert.equal(player.dash(1,0),false);
  return {controller:runs,offRoad:round(xy(p,q)),maneuvers:exercise()};
}
if(require.main===module)console.log(JSON.stringify(test(),null,2));
module.exports={test,controller};
