'use strict';
const {check}=require('./core');
// A partition is a candidate set of physical contacts. The access policy chooses
// which contacts become doors. An inferred adjacency is never cut through a gap.
const goals={
 public:  {avoid:['03'],prefer:['01','04','14'],loops:3,why:'Несколько подходов к общему месту, без входа с улицы в личное помещение.'},
 private: {avoid:['03','04','23'],prefer:['01','13'],loops:0,why:'К личному помещению ведёт контролируемый путь через дом.'},
 filter:  {avoid:['02','03','04','23'],prefer:['01','12'],loops:0,why:'Посетители проходят фильтр до рабочих и закрытых участков.'},
 service: {avoid:['03','24'],prefer:['02','12','14'],loops:1,why:'От входа выделено короткое плечо снабжения без прохода через боковую комнату.'},
 linear:  {avoid:['03','04'],prefer:['01','13'],loops:0,why:'Последовательное прохождение этапов, без короткого входа в конец линии.'},
 work:    {avoid:['04','03'],prefer:['02','12','14'],loops:2,why:'Выдача, сырьё и сборка сходятся у места работы.'},
 ritual:  {avoid:['02','03','23'],prefer:['01','13','14'],loops:1,why:'Главное посещение проходит через зал. Служебный доступ отделён.'},
 split:   {avoid:['03'],prefer:['02','04','12','14'],loops:2,why:'Посетителей и работников встречают разные пороги.'},
 ring:    {avoid:['03'],prefer:['12','14'],loops:4,why:'Обход двора с разных сторон возвращается к исходной двери.'},
 water:   {avoid:['04','03'],prefer:['01','12'],loops:1,why:'Обход воды сохраняет подход к месту обслуживания.'},
 fork:    {avoid:['03'],prefer:['01','12','14'],loops:0,why:'От общей площадки расходятся две независимые ветви.'},
 upper:   {avoid:['02','03'],prefer:['01','13'],loops:1,why:'Высота выделяет главную функцию. Служебная ветвь обходит подъём.'}
};
function program(r,plan,L){
 const {brief:f,ctx:h,values:t}=r;
 const isPublic=h.public!==false&&h.access!=='key'&&h.access!=='permit';
 const ceremonial=h.needs?.includes('procession')||h.belief==='procession';
 const control=!isPublic||h.rights==='monopoly';
 const policy=control?'filter':ceremonial?'ritual':f.policy;
 const geometryControl=r.grid?.controlled??control,geometryCeremony=r.grid?.ceremony??ceremonial;
 const branches=r.planned.some(x=>['latch','secret','drain'].includes(x.kind));
 let layout=f.shape;
 const deep=['under','braced'].includes(t.remnant);
 const wide=plan.w>=19&&plan.d>=15&&(t.bay>=3.2||t.investment>1);
 if(!L.bays[layout])layout='platform';
 if(layout==='arcade'&&(geometryControl||geometryCeremony))layout='aisles';
 if(h.needs?.includes('archive')&&layout!=='crypt')layout='stack';
 if(r.family.pattern==='nave')layout='nave';
 if(wide){
   if(['stock','stack','gallery','study','bank'].includes(layout))layout='alcoves';
   if(['hypostyle','cross','axis','process'].includes(layout))layout='ritual';
   if(['assembly','guild','aisles','sort','comb','yard'].includes(layout))layout='split';
   if(['arena','cloister','courtyard','atrium'].includes(layout))layout='clusters';
   if(['clean','mixer','plant','paired','heat'].includes(layout))layout='multi';
 }
 if((deep||branches)&&r.significance==='full')layout=ceremonial&&plan.d>19?'parade':deep||branches&&f.policy==='ring'?'reveal':'passage';
 if(r.significance==='partial')layout='platform';
 const spec=L.bays[layout],n=spec.rows.length,m=spec.rows[0].length;
 const centre=Math.min(.55,Math.max(.32,plan.w>17&&['nave','ritual','parade','reveal','aisles'].includes(layout)?.505:
   geometryControl?.33:geometryCeremony?.51:f.policy==='work'?.47:f.policy==='public'?.45:.389));
 const side=(1-centre)/2;
 const x=m===5?[.155,.188,.314,.188,.155]:[side,centre,side];
 let y=n===3?[.265,.443,.292]:[.225,.282,.254,.239];
 if(spec.rows.some(s=>s.includes('=')))y=[.205,.285,.277,.233];
 if(f.shape==='pit')y=[.315,.371,.314];
 if(y.length!==n)y=n===3?[.29,.41,.3]:[.245,.265,.242,.248];
 const rules=goals[policy];
 const ban=new Set(rules.avoid),must=new Set();
 if(branches)ban.add('02');
 if(deep||ceremonial)ban.add('03');
 if(branches&&r.planned.some(x=>x.kind==='latch'))ban.add('04');
 return {spec:{...spec,x,y},layout,policy,rules,ban,must,branches,
  grounds:{access:control?'controlled':'open',connection:branches?'side-portals':deep?'previous-foundation':'yard',
    relation:f.land.includes(r.site.terrain)?r.site.terrain:'adapted',service:t.service,threshold:t.threshold,
    section:t.levels>1?'gallery-if-clear':'one-storey'}};
}
const key=(a,b)=>a<b?a+'-'+b:b+'-'+a;
function circulation(out,prog,closed){
 const {rules,ban,must,policy}=prog;
 const roots=new Map(out.map(c=>[c.role,c.role]));
 const top=n=>roots.get(n)===n?n:top(roots.get(n));
 const links=[],shut=[],opens=new Set(),remainder=[];
 for(const c of out)for(const wall of c.adjacent){
  const a=c.role,b=wall.target,t=''+a+b;
  if(a>=b||closed.has(a)||closed.has(b))continue;
  if(ban.has(t)){shut.push([a,b]);continue}
  const order=rules.prefer.indexOf(t);
  if(order!==-1)must.add(key(a,b));
  const core=(a===1||b===1)?(policy==='linear'?1:6):0;
  const linking=c.open||out.find(v=>v.role===b).open;
  const value=order===-1?core+(linking?4:0)+(a===3||b===3?-1:0):100-order;
  links.push({a,b,value});
 }
 links.sort((x,y)=>y.value-x.value||x.a-y.a||x.b-y.b);
 const required=[];
 for(const {a,b} of links){
   const u=top(a),v=top(b);
   if(u!==v||must.has(key(a,b))){
     roots.set(v,u);opens.add(key(a,b));required.push([a,b]);
   }else remainder.push([a,b]);
 }
 const loops=remainder.slice(0,rules.loops);
 for(const [a,b] of loops)opens.add(key(a,b));
 const unreachable=out.filter(c=>!closed.has(c.role)&&top(c.role)!==top(0));
 check(!unreachable.length,prog.layout,'Недостижимая часть плана · '+policy+' · '+unreachable.map(c=>c.role));
 return {gate:(a,b)=>opens.has(key(a,b)),summary:{layout:prog.layout,policy,why:rules.why,required,forbidden:shut,
    loops,partitions:remainder.slice(rules.loops),...prog.grounds}};
}
module.exports={goals,program,circulation};
