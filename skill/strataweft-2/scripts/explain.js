'use strict';
// Read-only, shared by the command line and the self-contained viewer.
// A saved world can explain its decisions without the compiler or a network.
const Basis=(()=>{
 const labels={
  alternative:['Другой допустимый вариант','Eligible alternative'],excluded:['Исключено','Excluded'],applied:['Применено','Applied'],
  merged:['Объединено','Merged'],adapted:['Приспособлено','Adapted'],replaced:['Заменено','Replaced'],unrealized:['Без воплощения','Unrealized'],
  missing:['Мало оснований','Insufficient evidence'],outside:['Другое назначение','Different primary use']};
 const meanings={
  substitution:['Выбран ближайший совместимый вариант.','A compatible alternative was selected.'],
  prerequisite:['Не подтверждены необходимые условия.','Prerequisites were not established.'],
  authorRefusal:['Сохранён отказ автора.','The author declined this choice.'],
  author:['Тип закреплён автором.','The author fixed the type.'],
  selection:['Подходит для целей места и его времени.','Fits the occupied site and its period.'],
  retained:['Сохранился прежний корпус.','Retained the earlier structure.'],
  role:['Есть сходные признаки, но они играют другую роль.','Matching concepts play a different role here.'],
  purpose:['Для этого действия требуется другое место.','The practice needs a different host.'],
  access:['Доступ запрещён или устройство неисправно.','Access denied or device inoperable.'],
  skill:['Не подтверждено необходимое умение.','The relevant capability is unconfirmed.'],
  claim:['Нет рассказа или местного верования.','No supporting tradition or belief.'],
  constraint:['Есть несовместимое условие.','A constraint rules it out.'],
  tie:['Равная оценка. Выбор воспроизводится по сохранённому зерну.','Equal score. The seed reproduces the tie break.'],
  rank:['Другое решение подошло лучше.','A closer fit was found.'],
  facts:['Действие и его условия подтверждаются рассказом.','The action and its conditions are grounded in the story.'],
  explicit:['Автор указал решение в замысле.','The author specified the decision.'],
  outside:['Не входит в семейства с таким назначением.','Outside the families serving this purpose.'],
  missing:['В этом месте и периоде не хватает оснований.','Missing conditions in this place and period.']
 };
 function describe(w,sc,site,ref,lang=w.language){
   const z=sc.entities['zone:'+site],a=z?.evidence,r=w.lexicon?.records?.[ref];
   if(!r||!a)return null;
   const actual=a.receipts[ref],mode=actual?.mode||(r.signs?'outside':'missing'),reason=actual?.reason||mode;
   const reading=z.history.at(-1).reading;
   const signs=new Set(r.signs?reading.signs:reading.vocabulary);
   const test=r.signs?[r.signs]:r.when;
   const needs=test.map(xs=>xs.filter(q=>!signs.has(q)));
   const basis=actual?.causes||[];
   const facts=w.meaning.facts.filter(q=>basis.includes(q.id));
   const names=ids=>ids.map(id=>w.lexicon.concepts[id]||id);
   const en=Number(lang==='en');
   return {ref,site,phase:a.phase,title:w.citations?.[ref]?.[lang]||r.title,...actual,mode,
    status:labels[mode][en],explanation:meanings[reason]?.[en]||reason,
    criteria:test.map(names),missing:mode==='missing'?needs.map(names):[],
    matched:names(actual?.condition||actual?.traits||[]),basis:facts,
    result:sc.entities[actual?.entity]?.name||null,sharedWith:(actual?.with||[]).map(key=>w.lexicon.records[key]?.title||key),
    sources:w.citations?.[ref]?.sources||[]};
 }
 return {describe,labels,meanings};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Basis;
