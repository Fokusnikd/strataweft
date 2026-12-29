'use strict';
// Conservative cues for the initial interview. The coauthor can replace these
// readings with scoped facts in the draft. No match here selects an evidence ID.
const {digest,own}=require('./core');
const {english}=require('./evidence');
const {permits,jobs}=require('./understanding');
const placeTags=new Set('river valley mountain ridge wetland lake island sea bank'.split(' '));
const actor=/(?:наставник(?:и|а|ов)?|officials?|mentors?|teachers?|монах\p{L}*|братств\p{L}*|сёстр\p{L}*|сестр\p{L}*|мастер(?:а|ов|иц[аы]?|ом)?|горожан\p{L}*|торговц\p{L}*|импери\p{L}*|священн\p{L}*|деревн\p{L}*|хранител\p{L}*|совет\p{L}*|семь[яие]|жител\p{L}*|общин\p{L}*|люди|род[ауы]?|цех\b|писц\p{L}*|старейши\p{L}*|гильди\p{L}*|monks?|brotherhood|craftspeople|sisters?|masters?|clerks?|priests?|people|villagers?|families|townsfolk|guardians?|scribes?|traders?|council|guild|clergy|elders?|keepers?|citizens?|merchants?)(?!\p{L})/iu;
const legend=/по предани|сказан|легенд|будто|рассказыва|верят|поверь|почита|считают|считали|миф(?:ы|е|а)?\b|\b(?:legends?|myths?|believe[sd]?|believed|tell(?:s|ing)? (?:\w+ ){0,3}that|told (?:\w+ ){0,3}that|tales?|rumou?red|stories|revere[sd]?|is said|said that|think|worshipped as)\b/iu;
const late=/спуст[яи]|затем|после |позже|позднее|теперь|ныне|потом|прежде|раньше|\b(?:later|previously|now|afterwards|thereafter|used to)\b/iu;
const permit=/(?:только|лишь|пускают|разрешен|разрешён|выда[ею]т|огранич|допуск|нужен|предъяви|по пропуск|only|restrict|require|permit|licensed|admit|issued|issues|reserved).{0,46}(?:знак|пропус|разреш|допус|писц|хранит|читател|permit|pass\b|token|licensed|licence|license|reader|scribe)|только (?:для )?(?:жрец|посвящ)|по грамот|\bby permission\b/iu;
const freely=/доступ(?:ен)? всем|для всех|общедоступ|вход свобод|открыт[аы]? (?:для )?всех|всех пуска|всем желающ|\b(?:open to all|free entry|welcome everyone|anyone can enter|public access)\b/iu;
const key=/под замком|только с ключ|нужен ключ|заперт|на ключ|\b(?:needs? a key|key is required|under lock|locked)\b/iu;
const ability={
 make:/изготов|созда[вюл]|сдела|оживля|воскреш|плав(?:ят|ить|ит)|выплавля|выков|выреза|клепа|обжиг|производя|производил|дела[юе]|собирают|построи|печата|строят|\b(?:builds?|built|produces?|cast|casts|forge[sd]?|makes?|make|smelts?|manufacture[sd]?|print(?:s|ed|ing)?)\b/iu,
 repair:/чинить|чинят|почин|ремонт|заменя|смен[аы] детал|исправл|\b(?:repairs?|fix(?:ing|es)?|mend[sed]*|overhaul|maintain|service)\b/iu,
 use:/включ|эксплуатир|пользова|запус[кт]|работа(?:ет|ют)|управля[юе]т|использ|\b(?:start|run|operate|use|works?|used|running|operates|activate|switch on)\b/iu,
 teach:/обуча|обучить|учат|учит\b|переда[ют].{0,14}(?:знани|умени|навык)|\b(?:teaches|teach|train|trains|teaching|taught)\b/iu,
 understand:/понима|знают как|объясн|\b(?:know how|explain|understand[sd]?)\b/iu,
 trace:/остатк|уцелел|сохранил|заброш|реликт|артефакт|\b(?:remains?|survived|relic|disused|abandoned|leftover)\b/iu};
const ritual=/религи|молит|паломни|процесси|храм|обет|ритуал|шестви|жертв|святын|святилищ|алтар|обряд|поклон|подношен|prayer|pilgrims?|procession|temple|vow|ritual|sacrifice|shrine|altar|offerings?|worship/iu;
const neg=/опасн\p{L}* (?:для )?(?:переправ|переход)|\b(?:unsafe|impassable|too dangerous|impossible|hazardous) (?:to |for )?(?:cross(?:ing)?|ferr\w*)|никто|нет\b|отказа|отменил|перестал|никогда|утерян|разучил|запрещ|запретил|больше не|без права|(?:^|\s)(?:не|нет|без)(?=\s)|\b(?:no|never|without|not|cannot|can't|can't|neither|forbidden|banned|lost the ability|unable|stopped|no longer)\b/iu;
const gone=/сгоре|разрушен|уничтожен|не восстанов|остались лишь руин|\b(?:burnt down|burned down|destroyed|in ruins|was razed)\b/iu;
const cut=/[^.!?;\n,]+/gu;
function pieces(text){
 const result=[];
 for(const m of text.matchAll(new RegExp(cut.source,cut.flags))){
  for(const sub of m[0].split(/(?=\s+(?:но |зато |а теперь |а после |(?:и|или) (?:не |никто )|but |yet |and (?:no |nobody |never )))/iu)){
   const quote=sub.trim();
   if(!quote)continue;
   const offset=m.index+m[0].indexOf(sub)+sub.indexOf(quote);
   result.push({quote,offset,end:offset+quote.length,negative:neg.test(quote),myth:legend.test(quote)});
  }
 }
 return result;
}
function local(text,off){
 const parts=pieces(text);
 return parts.find(p=>off>=p.offset&&off<p.end)||{quote:'',negative:false,myth:false};
}
function refine(text,hints){
 const corpus=pieces(text);
 const at=pos=>corpus.find(t=>pos>=t.offset&&pos<t.end)||{};
 hints.places=hints.places.filter(x=>{
   const part=at(x.offset),q=part.quote||'';
   if(gone.test(q))return false;
   // Place words may identify the sponsor or wider setting rather
   // than a request for a second building in the same clause.
   if(x.id==='housing'&&/город|деревн|пос[её]л|village|town|city/iu.test(x.quote)&&
       hints.places.some(y=>y.id!=='housing'&&at(y.offset)===part)&&
       !/(?:город|деревн|пос[её]л|village|town|city)\p{L}*\s+(?:и |или |and |or )/iu.test(q))return false;
   if(x.id==='council'&&/совет|council/iu.test(x.quote)&&
       /совет\s+(?:вел|выда|сверя|провер|след|запре|разреш|установ)|council\s+(?:controls?|checks?|weighs?|grants?|issues?|inspects?|forbids?|ruled?|decided?|manages?)/iu.test(q)&&
       hints.places.some(y=>y.id!==x.id))return false;
   if(part.negative&&neg.test(q.slice(0,x.offset-part.offset)))return false;
   if(x.id==='repair'&&/механизм/iu.test(x.quote)&&!ability.repair.test(q))return false;
   if(x.id==='repair'&&ability.repair.test(q)&&part.negative)return false;
   return true;
 });
 hints.horizons=hints.horizons.filter(x=>{
   const part=at(x.offset);
   if(!part.quote)return true;
   if(x.id==='industry'&&/машин|machin/i.test(x.quote)&&(/древн|былых|старинн|ancient|old |lost |relic/i.test(part.quote)||part.myth||part.negative))return false;
   return true;
 });
}
function fieldMatches(text,offset,key,match){
 const f=local(text,offset),q=f.quote;
 if(f.negative||f.myth||gone.test(q))return false;
 if(key==='water'&&/рек|river/iu.test(match))return false;
 if(key==='water'&&!/напо|пить|орош|разда|подач|теч|шлюз|водопровод|водосбор|питьев|водоснабж|drinking|irrigat|supply|sluice|distribute|waterworks/iu.test(q))return false;
 return true;
}
const strips={
 copy:'копи(?:и|ю|й|я|р)|перепис(?:ыв|чи|ать)|списки книг|книгопис|дубликат|cop(?:y|ies|ying|ied|yists?)|transcrib|duplicate',
 manuscript:'рукопис|кодекс|манускрип|книг|books?|manuscripts?|codic',
 writing:'перепис|писец|писцы|писцов|письмен|пергамент|scribes?|writ|copying|transcrib',
 revive:'оживля|воскреш|возвращать к жизни|resurrect|revive',sun:'солнц|sun(?![a-z])',reading:'чтени|чита|книг|читальн|рукопис|books?|reading|library|reader',
 archive:'архив|летопис|хроник|архивари|archive|chronicle',
 records:'описи|летопис|запис[ияей]|хроник|documents?|records?',
 preserve:'храня|сохран|пряч|берегут|сберег|хран[ия](?!тел)|keep(?!er)|safe|store|preserv',
 study:'обуч|ученик|учениц|учат|наставни|школ|учени[яю]|teach|school|pupils?|study|training|learn',
 teach:'обуч|настав|учат|переда[еёю]т.{0,16}(?:знани|навык|ремесл)|teach|train|mentor',
 apprentice:'подмастерь|учени|помощник|apprentice|pupil|student',
 water:'воду|водо|вода|воды|water|irrigat',
 ferry:'паром|переправля|перевоз|ferry|ferries|ship(?:ping|ped)? across',
 harbor:'пристан|причал|гаван|pier|harbou?r|quay',
 crossing:'переправ|перевоз|возил|перевез|мост|cross(?:es|ed|ing)?(?![a-z])|across|bridge|ferry|ferries',
 sea:'моря|море|морск|sea|ocean',river:'река|реке|реки|реку|речн|рекой|river|stream',
 mountain:'горе|горы|склон|горн|mountain|hill',valley:'долин|valley',lake:'озер|озёр|lake',
 worship:'бог[иау]|божеств|поклон|worship|deity|god',shrine:'алтар|святил|ниша|shrine|altar',
 memory:'памят|поминан|memory|remembrance',prayer:'молит|молят|prayer|pray',
 offering:'дары|жертвоприно|поднош|принош|offerings?',procession:'процесси|шестви|procession',sacrifice:'жертв|sacrifice',
 statue:'стату|истукан|идол|statue|idol',relic:'реликви|святын|relic',death:'смерт|погибел|death',
 stone:'камен|камн|stone',burial:'погреб|кладбищ|погост|склеп|могил|гробниц|burial|tomb|grave|crypt',
 grain:'зерн|пшениц|урожай|grain|wheat',reserve:'запас|хран(?!ител)|склад|амбар|резерв|store|reserve(?!d)|warehouse|granary',
 assembly:'совет|собран|собира[ею]т|assembly|council|gather',public:'публичн|общедоступ|всем|на виду|любой|любому|людях|всех|public|anyone|openly|everyone',
 judgment:'верша[тю]|споры|рассужив|судят|разреша[юе]т спор|disput|tribunal|judg',
 trade:'торг|товар|купц|купе[цч]|базар|торжищ|рынок|market|trade|merchants?|goods',measure:'взвеш|весов|весы|меры|мерил|weigh|scales?|measures?',
 market:'рынок|базар|торжище|market',commission:'заказ|commission',master:'мастер(?!ск)|master',craft:'ремесл|кузнец|кузнецк|кузниц|мастерск|smith|craft',
 metal:'металл|желез|олов|сталь|медн|чугун|metal|iron|steel|copper',iron:'желез|iron',
 smelt:'плав[кяи]|smelt',furnace:'горн(?:е|а)?(?: |$)|печи|печь|плавильн|furnace|kiln|forge',fire:'огонь|огня|огнём|fire',
 print:'печата|типограф|книгопечат|печатн|print|press',movable:'литер|наборн|подвижн.{0,8}шрифт|movable type',
 machine:'машин|механизм|привод|оруди[ея]|engine|machine|device',compute:'вычисл|обработк.{0,10}данных|компьютер|дата.центр|comput|data cent',
 facility:'комплекс|центр|база|помещени|facility|centre|center|compound',network:'сеть|сети|network',
 repair:'ремонт|почин|чинит|замен[ая]|repair|mend|fix',
 roof:'кровл|крыш|roof',ritual:'обряд|ритуал|rite|ritual',home:'жиль|жилищ|домашн|household|dwelling|home',
 storage:'хранен|склад|storage',timber:'деревян|брев|wooden|timber',masonry:'кладк|masonry',vow:'клятв|обет|oath|vow',
 reuse:'использ.{0,10}снов|повторно|вторичн|переустро|reuse|reclaimed',destruction:'разруш|уничтож|разбомб|destruction|destroy',
 fill:'засып|завал|infill|buried',buried:'засып|погреб[её]н|buried',license:'допуск|пропуск|разрешени|permit|pass(?:es)?(?: |$)|licensed'
};
const forms=Object.entries(strips).map(([tag,v])=>[tag,new RegExp('(?<!\\p{L})(?:'+v+')','iu')]);
const exact=new WeakMap();
function tokens(quote,L){
 if(!exact.has(L)){
  const names=new Map();
  for(const [id,ru]of Object.entries(L.concepts))for(const v of [english(id),ru]){
   if(!v.includes(' ')&&v.length>3)names.set(v,id);
  }
  exact.set(L,names);
 }
 const terms=new Set();
 for(const w of quote.toLowerCase().match(/\p{L}+/gu)||[]){
  const tag=exact.get(L).get(w);if(tag&&!['bank','work','make'].includes(tag))terms.add(tag)
 }
 for(const [k,re]of forms)if(re.test(quote)&&own(L.concepts,k))terms.add(k);
 return [...terms];
}
module.exports={actor,legend,late,permit,freely,key,ability,ritual,neg,gone,pieces,placeTags,refine,fieldMatches,tokens,digest,permits,jobs,strips};
