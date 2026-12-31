#!/usr/bin/env node
// Offline build. Research observations are evidence, never direct commands.
// Each expression grounds one prerequisite in one or more world facts.
// Alternatives use |, conjunctions use +. The selected builder still has to
// establish the spatial condition (e.g. room for an actual bridge).
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),load=id=>JSON.parse(fs.readFileSync(path.join(root,'research/topology',id+'.json'),'utf8'));
const rules=`
hub public|market junction|public
connector roads+crossing|terraces+quarters
converge divided|slope service|water|assembly
multi-entry quarters|enclosure public+staff|trade
serial-boundary hierarchy+enclosure
common-control public+roads waterworks|authority
bypass barrier|ruin ledge|maintenance
substitute authority|locks guild+trade|documents+signal
latch staff|guard quarters|procession
inside-key rear+quarters keys
deferred-door locks archive|school
nested-loop quarters+roads guild+guard
lift-loop heights|shaft hoist
layer-loop buried|reused slope|service
round-trip cargo|pilgrims home|public
earned-exit incident refuge|port
exit-choice ferry|roads treaty|refuge
through-house housing trade|roads
back-entry rear staff|goods
service workshop|store maintenance|cargo
window facade+heights terrace|scaffold
roof-chain roofs+quarters
catwalk hall|ravine timber|scaffold
underside deck|bridge hollow
vertical-pocket ledge|well relics|tribute
small-access vent skill.shrink
tiers heights|terraces mixed|housing
over-under crossing bridge|aqueduct
parallel-height service|assembly slope|ridge
mid-exit hoist terraces
climb-line scaffold+heights|shaft+ladder
chimney shaft braces
climb-around barrier cliff|terrace
perch vista|danger heights|ridge
reverse-goal tower ravine|ruin
dual-descent bank|depth roads+cliff|terraces+port
drop-cover ledge+scaffold depth|cliff
drop-after roofs|pit chamber|buried
below-edge cliff|ledge cave|balcony
catch-fall skill.grapple depth|pit
safe-fall pit+pool|depth+cushion
split-slide chute slope+divided
release-floor trapdoor cellar|well
early-entry unfinished|ruin skill.jump2|skill.dash|skill.hover
commit collapse+depth|frontier+cliff
deploy-anchor tools+timber bank|ravine
reach-chain skill.jump2+skill.dash|skill.jump3+skill.dash2 ledge|ravine
moving-step rail|hoist crossing|depot
flight airspace skill.flight|skill.hover
submerge water+pool skill.swim
support-gate ice|bog insulation
exposure danger|wind shelter|guard
refuge danger|fumes refuge
remedy fumes|ice tools
exposed-return frontier|ruin shelter|home
landmark public|tower|heights
preview vista|terrace crossing|pilgrims
trace ruinsign|sediment hollow|bank
breadcrumb streets+roads|procession+quarters
gesture statues archive|buried
sound bell|resonance hall|well
hazard-code fumes+workshop|danger+quarry
feedback remote power|waterworks
transition mixed|border tunnel|canal
false-route vista barrier
false-end ruin|archive cellar|cave
void-clue quarters+facade buried|cellar
disguised-control craft+staff locks|workshop
double-secret relics+tribute vault|archive
hidden-region ruinsign+buried frontier|refuge
hidden-retreat cave shelter|refuge
threshold-cache guard|trade goods|tools
off-axis streets|procession ledge|balcony
terminus burial|store relics|documents|goods
repeat-cell school|guild quarters+mixed
indexer crane depot|canal
invert-deck deck gears+danger
redirect waterworks|wind cracked+sluice
counterweight hoist+gears cargo+well
under-lift hoist+shaft cellar
moving-target cargo+rail depot
power-budget power+grid workshop+lights
remote-release remote locks+staff|sluice
inside-control secure enclosure+gearbox
drain flooded|pool cellar|buried|depth
power-cut grid+barrier power+maintenance
remove-hazard fumes|danger vent+maintenance
release-event incident locks|refuge
obstruction tunnel|canal debris
breach cracked tools|siege
break-link collapse+bridge ledge|scaffold
grown-link growth|assembly quarry+ravine|bank+ruin
raise-network sluice|crane divided+depot
timed-gate tide|curfew crossing|port
timing cycle+gears shelter
temporary reserve grid+power|sluice+water
timed-network bell+curfew divided+quarters
glass-start glazing archive+secure
lost-network port+roads siege|flooded
changed-floor reused+home debris+terrace
changed-view reused+public ruinsign+archive
invitation documents|guest authority|enclosure
affiliation guild|order hierarchy|guard
favour village relief
price-bypass toll trade|goods
bargain trade treaty|scarcity
rendezvous port|assembly ferry+signal
spoken-gate signal+guard order|curfew
overhear balcony+quarters archive|treaty
escort pilgrims|refuge siege|evacuation
knowledge archive+school ritual|locks
distributed-clue ruinsign+documents school+archive
registry archive+quarters trade+documents
perimeter-key rear+guard keys+enclosure
supply-key cargo+tunnel secure
fitted-token relics+craft shrine+locks
compound-key order+keys authority+documents
typed-lock guild+keys staff+secure
wearable insulation|uniform border|guard
distributed-signal divided+signal authority+assembly
local-set shrine+assembly tribute
accumulate trade+store quota
carry cargo+staff goods+store
remote-hit vista+ravine tools+crane
tool-hint school+tools workshop+public
capture detention refuge+guard
portal-surface portal shrine|station
register station+roads trade|port
relay station+depot roads+port
memory echo+reused relics|statues
state-bypass tide|curfew canal+barrier
time-shift phasegate+reused mixed+ruin|buried+mixed
`.trim().split('\n').map(r=>r.split(' '));
const names=`
public общественное место
market рынок
junction узел дорог
roads дороги
crossing переправа
terraces ярусные террасы
quarters кварталы
divided разделённый участок
slope склон
service служебный двор
water вода
assembly место сбора
enclosure ограда
staff персонал
trade торговля
hierarchy иерархия
waterworks гидротехническая служба
authority власть
barrier преграда
ruin руины
ledge уступ
maintenance обслуживание
locks замки
guild цеховое братство
documents документы
signal сигнальная служба
guard охрана
procession шествие
rear тыльный двор
keys ключи
archive архив
school школа
heights перепад высот
shaft шахта
hoist подъёмник
buried погребённые постройки
reused повторное использование
cargo грузы
pilgrims паломники
home место возвращения
incident происшествие
refuge убежище
port пристань
ferry паром
treaty договор
housing жильё
goods товары
workshop мастерская
store склад
facade фасад
terrace терраса
scaffold леса
roofs кровли
hall зал
ravine овраг
timber древесина
deck настил
bridge мост
hollow свободный объём внизу
well колодец
relics реликвии
tribute подношения
vent вентиляция
skill.shrink уменьшение
mixed смена функции
aqueduct акведук
ridge гребень
ladder лестница
braces распорки
cliff утёс
vista обзор
danger угроза
tower башня
bank берег
depth глубина
pit яма
chamber помещение
cave пещера
balcony балкон
skill.grapple захват троса
pool бассейн
cushion мягкий настил
chute лоток
trapdoor люк
cellar подвал
unfinished незавершённое строительство
skill.jump2 двойной прыжок
skill.dash рывок
skill.hover зависание
collapse обвал
frontier рубеж
tools инструменты
skill.jump3 тройной прыжок
skill.dash2 двойной рывок
rail рельсовый путь
depot погрузочный двор
airspace воздушный объём
skill.flight полёт
skill.swim плавание
ice лёд
bog трясина
insulation защитное снаряжение
wind ветер
shelter укрытие
fumes испарения
ruinsign следы руин
sediment отложения
streets улицы
statues статуи
bell колокол
resonance эхо помещения
quarry каменоломня
remote дистанционное управление
power энергия
border граница
tunnel туннель
canal канал
craft ремесло
vault хранилище
burial погребение
crane кран
gears шестерни
cracked трещины
sluice затвор
grid энергосеть
lights освещение
secure охраняемый контур
gearbox передача
flooded затопление
debris завал
siege осада
growth рост
tide прилив
curfew комендантский час
cycle рабочий цикл
reserve запас
glazing остекление
guest гость
order орден
village поселение
relief помощь
toll пошлина
scarcity дефицит
evacuation эвакуация
ritual ритуал
shrine святилище
uniform форма
quota норма сбора
detention заключение
portal портал
station станция
echo доступ к воспоминанию
phasegate переход между эпохами
`.trim().split('\n').map(x=>[x.split(' ')[0],x.slice(x.indexOf(' ')+1)]);
const slots={
 network:'junction',return:'exit',fabric:'terrain',vertical:'terrain',descent:'terrain',traversal:'terrain',
 sight:'cue',hidden:'secret',works:'threshold',alteration:'threshold',timing:'threshold',
 social:'threshold',proof:'threshold',tasks:'threshold',worlds:'threshold'
};
function pack(){
 const vocabulary=load('vocabulary').context, cards=load('patterns'), indexed=new Map(rules.map(([id,...when])=>[id,when]));
 const traits=Object.fromEntries(names.map(([key,ru])=>[key,{ru,en:key.replace(/^skill\./,'').replaceAll('-',' ')}]));
 Object.assign(traits['skill.jump2'],{en:'double jump'});
 Object.assign(traits['skill.jump3'],{en:'triple jump'});
 Object.assign(traits['skill.dash2'],{en:'second dash'});
 Object.assign(traits['phasegate'],{en:'period gate'});
 Object.assign(traits['ruinsign'],{en:'ruin markings'});
 const used=new Set(),terms=new Set();
 const patterns=cards.map(r=>{
   const when=indexed.get(r.id);
   assert(when&&when.length===r.requires.length&&slots[r.family],r.id);
   indexed.delete(r.id);
   const conditions=r.requires.map((key,i)=>{
     assert(vocabulary[key]);terms.add(key);
     const any=when[i].split('|').map(s=>s.split('+'));
     for(const v of any.flat()){assert(Object.hasOwn(traits,v),v);used.add(v)}
     return {key,any};
   });
   const {id,family,scale,title,apply,avoid,check,observations}=r;
   return {id,family,slot:slots[family],scale,title,conditions,apply,avoid,check,observations,
     combine:r.application.combine,confidence:r.support.spread};
 });
 assert.equal(indexed.size,0);assert.equal(used.size,names.length);
 assert.equal(terms.size,Object.keys(vocabulary).length);
 assert.equal(patterns.length,132);assert.equal(terms.size,245);
 return {schema:'strataweft.topology/1',traits,vocabulary,patterns};
}
if(require.main===module){
 const out=path.join(root,'skill/strataweft-2/assets/topology.json'),data=pack(),text=JSON.stringify(data)+'\n';
 if(process.argv.includes('--write'))fs.writeFileSync(out,text);
 else assert.equal(fs.readFileSync(out,'utf8').replace(/\r\n/g,'\n'),text,'stale topology asset');
 console.log('topology',data.patterns.length,'conditions',Object.keys(data.vocabulary).length,'traits',names.length);
}
module.exports={pack};
