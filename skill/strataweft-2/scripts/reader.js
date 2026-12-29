'use strict';
// Deterministic first reading for the interview. The saved, editable facts
// are the boundary between the AI and the offline compiler.
const P=require('./passages'),{own,safeKey}=require('./core');
const E=require('./evidence');
const unique=a=>[...new Set(a)];
const accessFor=q=>P.key.test(q)?'key':P.permit.test(q)?'permit':P.freely.test(q)?'public':null;
const overlap=(p,lo,hi)=>p.offset>=lo&&p.offset<hi;
const inPeriod=(s,z,when)=>z.history.filter(h=>s.phases.findIndex(x=>x.id===h.from)<=when).at(-1)||z.history[0];
function interpret(s,findings,L){
 const blocks=P.pieces(s.story),facts=[],en=s.language==='en';
 const ids=new Set();
 let actor=null,former=null,objects=[];
 // A change of law needs a date, not a new technology tier.
 let toggle=-1;
 if(s.phases.length===1&&blocks.length>1){
  toggle=blocks.findIndex((q,n)=>n>0&&P.late.test(q.quote)&&accessFor(q.quote)&&blocks.slice(0,n).some(b=>accessFor(b.quote)!==accessFor(q.quote)));
  if(toggle>0)s.phases.push({...s.phases[0],id:'age2',name:en?'Change of access':'Смена порядка доступа',event:blocks[toggle].quote});
 }
 const sites=[];
 for(const z of s.sites){
   for(const h of z.history){
    const places=findings.places.filter(q=>q.id===h.purpose);
    sites.push({z,h,places});
    // The proximity pass is a display aid. Reattach action words below by
    // clause, including their role and polarity, before ranking a place.
    delete h.activities;
   }
 }
 let last;
 for(const [n,p] of blocks.entries()){
  const {quote}=p;
  const here=s.phases.findIndex(x=>x.horizon===findings.horizons.filter(y=>y.offset<=p.end).at(-1)?.id);
  const cues=sites.flatMap(x=>x.places.filter(v=>overlap(v,p.offset,p.end)).map(place=>({...x,offset:place.offset})));
  const words=P.tokens(quote,L);
  const hits=findings.activities.filter(q=>overlap(q,p.offset,p.end));
  const front=cues.at(-1)||last||sites[0];
  if(!front)continue;
  const sale=words.includes('trade'),hasRite=P.ritual.test(quote);
  const pick=(key,offset=p.offset)=>{
   const possible=cues.length?cues:[front];
   const distance=q=>Math.abs((q.offset??p.offset)-offset)-Number(P.permits(q.h.purpose,key))*500;
   return possible.slice().sort((a,b)=>distance(a)-distance(b))[0];
  };
  last=front;
  const match=quote.match(P.actor)?.[0];
  if(match)actor=match;
  const earlier=former;
  former={...p,words};
  const related=words.includes('machine')||words.includes('compute')||hits.some(k=>['metal','press','repair'].includes(k.key));
  const subject=words.filter(k=>['machine','metal','compute','facility','print'].includes(k));
  const context=(earlier?.words||[]).filter(k=>['machine','metal','compute','facility','print'].includes(k));
  if(subject.length)objects=subject;
  else if(!context.length&&/(?:е[её]|его|их|\bit\b|\bthem\b)/iu.test(quote))context.push(...objects);
  const target=front.z,when=toggle>0?Number(n>=toggle):Math.max(here,0);
  const named=actor||(hasRite?target.history[0].name:null);
  function add(role,tags,more={},receiver=front){
    if(!tags.length&&role!=='access')return;
    const place=receiver.z;
    let i=Math.max(s.phases.findIndex(x=>x.id===receiver.h.from),when);
    if(findings.conversion&&place.id===findings.conversion.site)i=s.phases.findIndex(x=>x.id===receiver.h.from);
    
    const from=s.phases[i].id;
    const stance=p.negative?'denied':p.myth&&['memory','belief'].includes(role)?'tradition':'stated';
    const fact={site:place.id,from,role,stance,quote,tags:unique(tags).sort(),...(named?{actor:named}:{}),...more};
    const id='f.'+P.digest(fact).slice(0,14);
    if(ids.has(id))return;
    facts.push({id,...fact});ids.add(id);

  }
  const base=words.filter(k=>P.placeTags.has(k));
  if(base.length&&!p.myth)add('place',base,{stance:'stated'});
  const signs=words.filter(k=>!P.placeTags.has(k));
  // A negated occupation concerns the predicate. Being a trader, scribe
  // or smith is not itself denied by "traders do not run a school".
  const start=p.negative?quote.search(P.neg):-1;
  const subjectOnly=start>0?P.tokens(quote.slice(0,start),L).filter(t=>!P.tokens(quote.slice(start),L).includes(t)):[];
  const actorTerms=['trade','writing','craft','assembly','master','elder','elders','teach','keeper'];
  const asSubject=tag=>actorTerms.includes(tag)&&subjectOnly.includes(tag);
  if(p.myth){
    const objectsOfBelief=unique([...words,...(!subject.length?context.filter(v=>v==='machine'):[])]);
    add('belief',objectsOfBelief.length?objectsOfBelief:['memory'],{stance:'tradition'});
    if(words.includes('machine')&&/работающ|действующ|\b(?:functioning|working|operational)\b/iu.test(quote))
      add('skill',['machine'],{mode:'trace',stance:'stated',state:'operating'});
    continue;
  }
  if(p.negative&&words.includes('water')&&/разда|снабжа|пода[ёею]|водопро|suppl|deliver|distribut/iu.test(quote))
    add('service',['water','supply'],{purpose:'supply'});
  if(P.gone.test(quote))add('change',unique(['destruction',...signs]),{stance:'stated'});
  if(P.gone.test(quote))continue;
  const access=accessFor(quote);
  if(access&&!p.negative)add('access',['license'],{access});
  if(hasRite)add('practice',words);
  const buckets=new Map();
  const distribute=(receiver,term)=>{
    if(!buckets.has(receiver.h))buckets.set(receiver.h,{receiver,tags:[]});
    buckets.get(receiver.h).tags.push(term);
  };
  for(const k of signs){
   if(asSubject(k))continue;
   if(['license','repair','machine','compute'].includes(k)&&p.negative)continue;
   if(k==='water'&&!P.fieldMatches(s.story,p.offset,'water','water'))continue;
   distribute(pick(k),k);
  }
  for(const {key,offset}of hits)if(own(L.concepts,key)&&!asSubject(key))distribute(pick(key,offset),key);
  for(const {receiver,tags}of buckets.values()){
    // Stopping a carriage of books does not ban the reading of those books.
    const denied=p.negative&&tags.includes('crossing');
    add('activity',denied?['crossing']:tags,{},receiver);
    if(denied)add('service',['crossing','harbor'],{purpose:'transport'},receiver);
  }
  if(related||context.length||words.includes('revive')||signs.some(tag=>['print','iron','metal','furnace','skill','machine','chip','press','tool','factory','assembly','network','brick','copper','timber','woodblock','ship','flint','stone','power','grain','reserve','wheel'].includes(tag))){
   for(const [mode,re]of Object.entries(P.ability))if(re.test(quote)){
     const tags=unique([...signs.filter(t=>!asSubject(t)),...context]);
     const right=mode==='use'&&/право|разреш|дозвол|уполномоч|authori[sz]|allowed|right to|permitted/iu.test(quote);
      if(tags.length)add('skill',tags,{mode,...(right?{right:!p.negative}:{})});
   }
  }
  if(signs.some(k=>['destruction','reuse','fill','reopen','remove','overlay','excavate','rebuild'].includes(k)))add('change',words);
  if(!p.negative&&words.includes('crossing')&&!sites.some(c=>c.h.purpose==='transport')){
    add('service',['crossing','harbor'],{purpose:'transport',required:true});
  }
  if(!p.negative&&sale&&words.includes('market')&&!sites.some(c=>c.h.purpose==='trade'))add('service',['trade'],{purpose:'trade'});
 }
 s.meaning={version:1,readBy:'offline',facts};
 E.validate(s,L);
}
module.exports={interpret};
