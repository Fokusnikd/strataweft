'use strict';
// Disputes concern facts, not scores. They must remain visible even if a
// different architectural candidate can be physically assembled.
const {clone,own,digest}=require('./core');
const E=require('./evidence');
function disputes(s,z,h,facts,live){
 const issues=[],en=s.language==='en';
 function add(keys,ru,english){
   issues.push({site:z.id,from:h.from,status:'conflict',source:'meaning',facts:keys.map(f=>f.id),
     why:en?english:ru,corrections:en?['Clarify the subject or dates','Change the conflicting claim or constraint']:
       ['Уточнить действующее лицо или период','Исправить противоречащий факт или условие']});
 }
 const strong=facts.filter(f=>['stated','denied'].includes(f.stance));
 for(const [n,a] of strong.entries())for(const b of strong.slice(n+1)){
   if(a.from!==b.from||E.specificity(a)!==E.specificity(b)||a.role!==b.role||
     a.subject!==b.subject||a.purpose!==b.purpose)continue;
   const overlap=a.tags.some(t=>b.tags.includes(t))||a.role==='access'||a.role==='service';
   if(a.stance!==b.stance&&a.mode===b.mode&&overlap&&
      (a.role!=='access'||a.access===b.access)&&(!a.actor||!b.actor||a.actor===b.actor))
     add([a,b],'В один период действие одновременно установлено и запрещено.','The same action is both asserted and forbidden.');
   if(a.stance==='denied'||b.stance==='denied')continue;
   if(a.role==='rule'&&a.actor!==b.actor&&overlap)
     add([a,b],'Разные распорядители одного права.','Conflicting holders of the same authority.');
   if(a.role==='skill'&&overlap&&((a.state&&b.state&&a.state!==b.state)||
      (a.right!=null&&b.right!=null&&a.right!==b.right&&a.actor===b.actor)))
     add([a,b],'Несовместимые состояния или права на одну вещь.','Conflicting states or rights for one object.');
 }
 const local=live.filter(f=>f.site===z.id&&f.required&&f.role==='service'&&f.stance==='stated');
 for(const fact of local)if(!s.sites.some(t=>t.history.some(q=>q.services?.some(a=>a.facts.includes(fact.id)&&a.parents.includes(z.id)))))
   add([fact],'Обязательная служба осталась без места.','A required service has no host.');
 const access=live.filter(f=>f.role==='access'&&E.material(f));
 if(access.length){
   const primary=access.slice().sort((a,b)=>Number(b.stance==='stated')-Number(a.stance==='stated')||E.specificity(b)-E.specificity(a)||
     s.phases.findIndex(p=>p.id===b.from)-s.phases.findIndex(p=>p.id===a.from))[0];
   const tied=access.filter(f=>f.from===primary.from&&f.stance===primary.stance&&E.specificity(f)===E.specificity(primary));
   if(new Set(tied.map(t=>t.access)).size>1)
     add(tied,'В один период установлены разные правила входа.','Conflicting access rights for one period.');
   if(h.access&&h.access!==primary.access&&!h.recurrence&&h.from===primary.from&&primary.stance==='stated')
     add([primary],'Ручная настройка входа противоречит рассказу.','Authored access contradicts the account.');
 }
 const forbidden=E.restrictions(facts,s.phases.map(p=>p.id));
 const denies=k=>forbidden.some(f=>f.access===k);
 if(['key','public','permit'].every(denies))
   add(forbidden,'Не осталось допустимого способа входа.','No admissible entry method remains.');
 else if(h.access&&denies(h.access)&&!h.recurrence)
   add(forbidden,'Запрещённый способ входа используется.','The selected entry method is forbidden.');
 if(h.type&&h.rejectedTypes?.includes(h.type))add([],'Закреплённое здание одновременно отклонено.','Pinned building is also refused.');
 return issues;
}
function find(s){
 const list=[];
 for(const z of s.sites)for(const h of z.history)list.push(...(h.reading?.disputes||[]));
 return list;
}
function obligations(s,w,L){
 if(!s.meaning)return [];
 const results=[],en=s.language==='en';
 const events=w.snapshots.flatMap(sc=>sc.sites.map(z=>sc.entities[z.owner].evidence));
 for(const f of s.meaning.facts){
   if(!f.required||!E.positive(f))continue;
   const scope=events.filter(v=>v.facts.some(q=>q.fact===f.id));
   const valid=scope.some(v=>v.facts.some(q=>q.fact===f.id&&q.status==='represented')||
     v.services.some(t=>t.facts.includes(f.id))||
     f.role==='access'&&w.snapshots.find(sc=>sc.phase.id===v.phase).entities['zone:'+v.site].authority.access===f.access);
   if(!valid){
     const blocked={site:scope[0]?.site||s.sites.find(t=>f.site===t.id)?.id||s.sites[0].id,from:f.from,source:'meaning',facts:[f.id],
       status:'conflict',why:(en?'No evidence of the required outcome · ':'Нет подтверждения обязательного следствия · ')+f.quote,
       corrections:en?['Clarify the receiver or action','Mark it as context if no physical effect is intended']:
       ['Уточнить действие и место','Снять обязательность, если это только контекст']};
     results.push(blocked);
   }
 }
 return results;
}
function ask(s,ask){
 if(!s.meaning)return;
 const en=s.language==='en';
 for(const f of s.meaning.facts){
   const decision=f.stance==='question'||f.stance==='inferred'&&
     (['skill','rule','belief','change'].includes(f.role)||f.role==='access'&&f.access!=='public');
   if(!decision)continue;
   const key='meaning.'+f.id+'.'+digest(f).slice(0,10);
   ask(key,[37,38,43,45],(en?'Confirm or correct the reading · ':'Подтвердить или уточнить смысл · ')+f.quote,
     f.why||(en?'The answer can change authority, faith or capability.':'От ответа зависят власть, вера или доступные возможности.'));
 }
 for(const q of s.meaning.debate||[])ask('resolve.'+q.id+'.'+digest(q).slice(0,10),[37,38],q.question,q.why,q.options||[]);
}
function retain(old,h,path,kept){
 if(!h)return;
 for(const x of old.influences||[])if(x.decision==='reject'&&!h.influences?.some(t=>t.ref===x.ref)){
   (h.influences??=[]).push(clone(x));kept.push(path+'/influences/'+x.ref);
 }
 for(const id of old.rejectedTypes||[])if(!h.rejectedTypes?.includes(id)&&h.type!==id){
   (h.rejectedTypes??=[]).push(id);kept.push(path+'/rejectedTypes/'+id);
 }
 if(old.properties&&h.properties)for(const [k,v]of Object.entries(old.properties))if(!own(h.properties,k)){
   h.properties[k]=v;kept.push(path+'/properties/'+k);
 }
}
module.exports={disputes,find,obligations,ask,retain};
