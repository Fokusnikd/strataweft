'use strict';
// The local reader proposes transferable evidence. Acceptance is a separate,
// structured operation. A title, an answer in prose or an etymology is never a gate.
const {accepts}=require('./knowledge');
const {sample}=require('./core');
const cues=[
 ['roof',/кровл|крыш|roof|hatch|люк/iu],['procession',/шестви|процесси|procession|паломник|pilgrim/iu],
 ['pilgrimage',/паломнич|pilgrimage/iu],['reserve',/запас|склад|хранилищ|хранят|stor(?:age|ehouse)|reserve/iu],
 ['license',/разрешен|запор|ключ|закрыт|пропуск|только.{0,12}допуск|permit|locked|\bkey\b/iu],
 ['assembly',/собран|совет|площад[ьи]|assembly|council|plaza/iu],
 ['offering',/подношен|приношен|offering/iu],['vow',/обет|клятв|oath|\bvow/iu],
 ['metal',/металл|литей|чугун|плавил|metal|smelt/iu],['compute',/вычислен|данных|дата.центр|comput|server/iu],
 ['water',/канал|рек[аиуе]|вод[ауыо]|river|water/iu],['harbor',/пристан|причал|harbou?r|pier/iu],
 ['grain',/зерн|grain/iu],['burial',/погреб|усыпальниц|grave|burial/iu],
 ['repair',/ремонт|почин|repair|maintenan/iu],['study',/обуч|ученик|teach|apprentice/iu],
 ['copy',/копии|перепис|cop(?:y|ies)|scribe/iu],['watch',/страж|watch|guard/iu],
 ['reading',/чтен|читальн|reading/iu],['refuge',/бежен|укрыти|refuge/iu],['garden',/сад[ауые]?|garden/iu]
];
const gloss=language=>(ru,en)=>language==='en'?en:ru;
function matchJobs(text,findings,L){
 const found=[];
 const near=off=>findings.places.reduce((b,x)=>!b||Math.abs(off-b.offset)>Math.abs(off-x.offset)?x:b,null);
 for(const [key,label] of Object.entries(L.jobs)){
   const re=cues.find(t=>t[0]===key)?.[1]||new RegExp('(?<!\\p{L})(?:'+key+'|'+label+')(?!\\p{L})','iu');
   for(const m of text.matchAll(new RegExp(re.source,'giu'))){
     if(!require('./passages').fieldMatches(text,m.index,key,m[0]))continue;
     found.push({key,label,quote:m[0],offset:m.index,purpose:near(m.index)?.id||'council'});
   }
 }
 return found.sort((a,b)=>a.offset-b.offset);
}
function interpret(s,findings,L){
 const tr=gloss(s.language),text=s.story;
 findings.activities=matchJobs(text,findings,L);
 const roof=findings.activities.some(a=>a.key==='roof')&&/спуск|через|поднима|сходят|вход|подъ[её]м|enter|climb|ascend|descend|through|via|entry|go down/iu.test(text);
 const shrine=s.sites.find(z=>z.history[0].purpose==='worship'),store=s.sites.find(z=>z.history[0].purpose==='store');
 const reuse=shrine&&store&&/позже|спустя|преврат|переустро|передел|служит|теперь|потом|после|later|became|reuse|converted|now |turned into/iu.test(text);
 const relic=/реликви|relic/iu.test(text);
 for(const z of s.sites)for(const h of z.history){
   const rows=findings.activities.filter(q=>q.purpose===h.purpose);
   const keys=[...new Set(rows.map(x=>x.key))];
   if(keys.length)h.activities=keys;
   if(keys.includes('license')&&/за ключ|только с|под замком|заперт|locked|key required|requires? a (?:permit|key)/iu.test(text)){
     h.access='key';h.needs=['inside','locked'];
   }
 }
 if(reuse){
   if(s.phases.length===1){
     const p=s.phases[0];
     s.phases.push({...p,id:'age2',name:tr('После переустройства','After conversion'),event:tr('Уточнить, как изменился круг хранителей.','Confirm who took over the site.')});
   }
   const early=shrine.history[0],late=store.history.at(-1);
   early.from=s.phases[0].id;
   late.change='reuse';late.from=s.phases.at(-1).id;late.reason=tr('Сверить, переоборудовали ли прежний зал для хранения.','Confirm reuse of the hall for storage.');
   late.needs=[...new Set([...(late.needs||[]),'inside','archive'])];
   shrine.history=[early,late];s.sites=s.sites.filter(z=>z!==store);
   if(s.player.start===store.id)s.player.start=shrine.id;
   findings.conversion={site:shrine.id,from:early.from,to:late.from,reason:late.reason};
 }
 const host=shrine||s.sites.find(z=>z.history.some(h=>h.activities?.includes('roof')))||s.sites[0];
 if(roof){
   for(const h of host.history)h.needs=[...new Set([...(h.needs||[]),'inside','roofEntry'])];
   findings.threshold={site:host.id,needs:'roofEntry'};
 }
 if(relic){
   const z=shrine||(roof?host:s.sites.at(-1)),h=z.history.at(-1);
   h.needs=[...new Set([...(h.needs||[]),'inside','relic'])];
   s.journey={objective:'relic',destination:z.id,return:true,name:tr('Дойти до реликвии','Reach the relic'),
     reason:tr('Проверить, кто может пройти к реликвии и вернуться.','Test who can reach the relic and return.')};
 }
 if(s.sites.length>1&&/дв[ае].{0,18}(?:пут|дорог|подход|переправ)|two.{0,18}(?:path|route|approach|crossing)/iu.test(text)){
   s.journey??={objective:'survey',destination:s.sites.at(-1).id,return:true,name:tr('Обследовать оба пути','Survey both paths'),
     reason:tr('Достичь цели по одному пути, когда другой закрыт.','Reach the goal while one way is shut.')};
   if(s.journey.destination!==s.player.start)s.journey.approaches=2;
 }
}
function words(s){
 const stop=/^(этот|того|после|теперь|между|или|сво|для|через|with|from|after|that|when|what|the)$/;
 return new Set((s.toLowerCase().match(/\p{L}{4,}/gu)||[]).filter(x=>!stop.test(x)).map(x=>x.slice(0,5)));
}
function related(s,z,h,L){
 const tr=gloss(s.language),tags=words([s.story,h.reason,...(h.activities||[]).flatMap(k=>[k,L.jobs[k]])].filter(Boolean).join(' '));
 const roll=[];
 for(const a of Object.values(L.hands)){
   if(a.chapter==='layers'?h.change==='found':!a.rooms.some(k=>accepts(h.purpose,k)||h.relatedGroups?.includes(k)))continue;
   const card=L.cards[a.ref];
   const label=words([card.name_ru,card.name_en,a.title,a.english,card.group,a.operation].join(' '));
   const terms=[...tags].filter(q=>label.has(q));
   const score=terms.length*5+Number(h.activities?.includes(a.operation))*4+Number(a.chapter==='layers'&&h.change!=='found')*2;
   const why=tr('Занятие · ','Activity · ')+(L.programs[h.purpose]?.[s.language]||h.purpose)+(terms.length?tr(' · совпали основы слов ',' · matching stems ')+terms.join(', '):'');
   roll.push({ref:a.ref,chapter:a.chapter,operation:a.operation,terms,score,why,
     title:tr(a.title,a.english),target:a.target,condition:a.condition,limit:a.limit,apply:a.set,
     sample:sample(s.seed,z.id,h.from,a.ref)});
 }
 const sorted=roll.sort((a,b)=>b.score-a.score||a.sample-b.sample);
 return sorted.filter((v,i)=>sorted.findIndex(w=>w.operation===v.operation)===i).slice(0,4).map(({sample,...a})=>a);
}
const topics=[
 ['periods','horizon'],['skills','manufacture'],['supply','network'],['skills','competence'],
 ['patron','authority'],['patron','funding'],['truth','account'],['belief','practice'],
 ['customs','household'],['journey','terrain'],['journey','function'],['threshold','structure'],
 ['objects','item'],['strata','layer']
];
function lensIndex(L){return L.lenses.map((l,i)=>({id:l.id,question:topics[Math.floor(i/6)][0],aspect:topics[Math.floor(i/6)][1]}))}
function follow(s,draft,L,ask){
 const tr=gloss(s.language),list=s.sites.flatMap(z=>z.history),open=list.some(h=>h.confidence==='proposal');
 const relevant=(...types)=>list.some(h=>types.includes(h.purpose));
 const askFor=(key,m,w,...options)=>ask(key,lensIndex(L).filter(x=>x.question===key).map(x=>x.id),m,w,options);
 if(!open)return;
 if(list.some(h=>h.needs?.includes('roofEntry'))||draft.findings?.threshold)
   askFor('threshold',tr('Единственный вход идёт сверху или по кровле проходит только обряд?','Is the roof the only entrance or a ritual stop?'),
     tr('Определяет, допустима ли боковая дверь.','Decides whether a side door is admissible.'),tr('Вход сверху','Roof only'),tr('Обычный вход и отдельный обряд','Ordinary entrance with separate rite'));
 if(draft.findings?.conversion&&!draft.war)
   askFor('strata',tr('Хранилище заняло прежний зал или стоит отдельно?','Was the hall converted or is the store a separate building?'),tr('От этого зависит сохранность стен и высота входа.','Determines which walls and entrances survive.'));
 if(!s.machine&&relevant('supply','science','industry','transport')&&list.some(h=>!h.supply))
   askFor('supply',tr('Какая поставка нужна постоянно и что случится при её утрате?','Which supply must continue and what happens if it stops?'),
    tr('Проверяет, уместны ли порт, производство или неработающий остаток.','Distinguishes a port, an operating plant and a surviving shell.'));
 if(relevant('housing','burial')&&list.some(h=>!h.belief&&!h.institution))
   askFor('customs',tr('Где заканчивается общая территория и кого допускают дальше?','Where does public space end and who may go further?'),
     tr('Определяет двор, место поминовения или закрытый порог.','Selects a common court, a memorial or a private threshold.'));
 if(!s.items?.length&&(s.journey?.objective==='relic'||/образец|артефакт|одинаков|artifact|identical|copies/iu.test(s.story)))
   askFor('objects',tr('Это единственная вещь или у неё есть копии с разной историей?','Is this object unique or do local copies have distinct histories?'),
     tr('Определяет общий образец, поздние повреждения и владельца.','Distinguishes a shared pattern, later damage and ownership.'));
}
module.exports={interpret,related,follow,lensIndex};
