/* Shared by the compiler and the offline inspector. A state is the endpoint of a
 * motion, not a frame. Only observable bits and the local countdown distinguish it. */
const RouteSearch=(()=>{
'use strict';
const hasAll=(f,list)=>!list||list.every(k=>f.has(k));
function satisfied(rule,f){
 return hasAll(f,rule.need)&&!(rule.not||[]).some(k=>f.has(k))&&
   (!rule.any?.length||rule.any.some(row=>hasAll(f,row)))&&
   (!rule.threshold||rule.count.filter(k=>f.has(k)).length>=rule.threshold);
}
function explain(e,st,settings={}){
 const f=st.flags;
 if(st.node!==e.from)return 'position';
 if(settings.ban?.has(e.id)||settings.ban?.has(e.link)||settings.ban?.has(e.owner))return 'closed';
 if(st.time<(e.within||0))return 'expired';
 if(e.afterTime!==undefined&&st.time>e.afterTime)return 'wait';
 if(e.skill&&settings.without?.has(e.skill))return 'skill.'+e.skill;
 for(const k of e.need||[])if(!f.has(k))return k;
 for(const k of e.not||[])if(f.has(k))return '!'+k;
 if(!satisfied(e,f))return e.threshold?'count:'+e.threshold:'either:'+e.any.map(a=>a.join('+')).join('|');
 if(e.once&&f.has(e.once))return 'already';
 return null;
}
function advance(g,st,e,settings={}){
 if(explain(e,st,settings))return null;
 let f=st.flags;
 let t=e.timer??Math.max(0,st.time-(e.ticks??1));
 const expired=st.time>0&&!t;
 if(e.set||e.clear||e.flip||expired||e.to===g.target||e.once){
   f=new Set(f);
   if(expired)for(const k of g.temporary||[])f.delete(k);
   if(e.once)f.add(e.once);
   for(const k of e.clear||[])f.delete(k);
   for(const k of e.set||[])f.add(k);
   for(const k of e.flip||[])if(f.has(k))f.delete(k);else f.add(k);
   if(e.to===g.target)f.add(g.visit||'$visited');
 }
 return {node:e.to,flags:f,time:t};
}
function initial(g,options={}){
 const flags=new Set(options.flags??g.initial??[]);
 for(const k of options.without||[])flags.delete('skill.'+k);
 if(!flags.has('skill.jump2'))flags.delete('skill.jump3');
 if(!flags.has('skill.dash'))flags.delete('skill.dash2');
 return {node:options.start||g.start,flags,time:options.time??0};
}
function goal(g,state,finish=g.finish){
 return (!finish.node||finish.node===state.node)&&satisfied(finish,state.flags);
}
function stateKey(st,reads=null){return JSON.stringify([st.node,st.time,[...st.flags].filter(k=>!reads||reads.has(k)).sort()])}
function backtrace(prev,i){
 const ids=[];
 while(prev[i]){const [j,e]=prev[i];ids.push(e);i=j}
 return ids.reverse();
}
function run(g,options={}){
 const start=initial(g,options),limit=options.limit??55000;
 const graph=new Map(),observed=new Set(),moves=new Set(),flagsSeen=new Set(start.flags);
 for(const e of g.edges){
   if(!graph.has(e.from))graph.set(e.from,[]);
   graph.get(e.from).push(e);
 }
 // Forget an optional souvenir only when no condition, gate, movement or
 // requested destination observes it. This quotients equivalent states.
 const reads=g.observed?new Set(g.observed):null;
 if(reads)for(const rule of [options.finish,options.escape])if(rule){
   for(const key of [...rule.need||[],...rule.not||[],...rule.count||[],...(rule.any||[]).flat()])reads.add(key);
 }
 const all=[start],keys=new Map([[stateKey(start,reads),0]]),prev=[null],incoming=[[]],wins=[],seenAt=new Map(),stop=!!options.first;
 let truncated=false,links=0;
 const parents=Object.create(null),blocks=Object.create(null);
 for(let i=0;i<all.length;i++){
   const st=all[i];observed.add(st.node);
   if(!seenAt.has(st.node))seenAt.set(st.node,i);
   if(goal(g,st,options.finish)){
     wins.push(i);
     if(stop)break;
     if(g.terminal)continue;
   }
   for(const e of graph.get(st.node)||[]){
     const next=advance(g,st,e,options);
     if(!next){
       if(options.explain&&!blocks[e.id])blocks[e.id]=explain(e,st,options);
       continue;
     }
     if(options.pass&&!options.pass(e,st,next))continue;
     const key=stateKey(next,reads);
     let j=keys.get(key);
     if(j===undefined){
       if(all.length>=limit){truncated=true;continue}
       j=all.length;keys.set(key,j);all.push(next);incoming.push([]);prev.push([i,e.id]);
       if(st.flags!==next.flags)for(const k of next.flags)flagsSeen.add(k);
     }
     if(i!==j){incoming[j].push(i);links++}
     if(!moves.has(e.id)){
       moves.add(e.id);parents[e.id]=i;
     }
   }
 }
 const path=wins.length?backtrace(prev,wins[0]):null;
 if(stop)return {status:truncated?'unknown':path?'pass':'blocked',path,states:all.length,blocks};
 // Losing a shrine's optional reward is permitted. Its visitor must still
 // be able to leave it. Mandatory objectives use finish, never just escape.
 const queue=wins.slice();
 const escape=options.escape??g.escape;
 if(escape&&!options.strict)for(const [i,st] of all.entries())if(goal(g,st,escape))queue.push(i);
 const safe=new Set(queue);
 for(let q=0;q<queue.length;q++)for(const u of incoming[queue[q]])if(!safe.has(u)){safe.add(u);queue.push(u)}
 const lost=all.findIndex((_,i)=>!safe.has(i));
 const failure=lost<0?null:{node:all[lost].node,flags:[...all[lost].flags],time:all[lost].time,steps:backtrace(prev,lost)};
 return {status:truncated?'unknown':!path?'blocked':lost>=0?'trap':'pass',states:all.length,arcs:links,successes:wins.length,
   unsafe:truncated?null:all.length-safe.size,failure:truncated?null:failure,path,observed:[...observed],flags:[...flagsSeen],moves:[...moves],blocks,
   toNode:key=>seenAt.has(key)?backtrace(prev,seenAt.get(key)):null,
   toEdge:id=>Object.hasOwn(parents,id)?[...backtrace(prev,parents[id]),id]:null};
}
function play(g,path,options={},transfer=null){
 let state=initial(g,options),distance=0;
 const frames=[],dict=new Map(g.edges.map(e=>[e.id,e]));
 for(const id of path){
   const e=dict.get(id);
   if(!e)return {ok:false,blocked:id,reason:'unknown edge',state,frames};
   const next=advance(g,state,e,options);
   if(!next)return {ok:false,blocked:id,reason:explain(e,state,options),state,frames};
   const action=transfer?.(e,state,next)||{ok:true,length:e.length||0};
   if(!action.ok)return {ok:false,blocked:id,reason:action.reason||'geometry',state,frames,action};
   // The search stores a completion token for an independent excursion.
   // The replay also carries every lasting visible change over the seam.
   if(e.kind==='visit'&&action.local){
     const {prefix,flags}=action.local;
     next.flags=new Set([...next.flags].filter(k=>!k.startsWith(prefix)).concat(flags));
   }
   distance+=action.length||0;
   frames.push({id,start:state.node,end:e.to,flags:[...next.flags],time:next.time,action});
   state=next;
 }
 return {ok:true,state,frames,distance,finished:goal(g,state,options.finish)};
}
// Weighted path for shortcut measurements with all choices frozen.
function distance(g,from,to,flags,ban=new Set()){
 const cost=new Map([[from,0]]),queue=new Set([from]);
 while(queue.size){
   let at=null;
   for(const id of queue)if(at==null||cost.get(id)<cost.get(at))at=id;
   queue.delete(at);if(at===to)return cost.get(at);
   for(const e of g.edges){
     if(e.from!==at||e.to===at||e.kind==='use'||!satisfied(e,flags)||e.within||ban.has(e.id))continue;
     const next=cost.get(at)+e.length;
     if(next<(cost.get(e.to)??Infinity)){cost.set(e.to,next);queue.add(e.to)}
   }
 }
 return null;
}
return {satisfied,explain,advance,initial,goal,run,play,distance,stateKey};
})();
if(typeof module!=='undefined')module.exports=RouteSearch;
