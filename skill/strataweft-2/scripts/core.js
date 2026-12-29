'use strict';
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const VERSION = '2.2.0', SCHEMA = 'strataweft.';
const kind = s => SCHEMA + s + '/2';
const ASSETS = path.resolve(__dirname, '../assets');
const read = f => JSON.parse(fs.readFileSync(f,'utf8').replace(/^\ufeff/,''));
const asset = f => read(path.join(ASSETS, f + '.json'));
const clone = x => JSON.parse(JSON.stringify(x));
const own = (o,k) => !!o && Object.hasOwn(o,k);
const plain = x => x !== null && typeof x==='object' && !Array.isArray(x);
const keyRE = /^[a-zA-Z][a-zA-Z0-9._-]{0,86}$/;
const safeKey = k => typeof k==='string' && keyRE.test(k) && !k.split('.').some(s=>['prototype','__proto__','constructor',''].includes(s));
class Conflict extends Error {
  constructor(at,reason,options=[]) {
    super(at+' · '+reason+(options.length?'\n↳ '+options.join(' / '):''));
    this.name='Conflict'; this.at=at; this.reason=reason; this.options=options;
  }
}
function check(ok,at,reason,options) {
  if(!ok) throw new Conflict(at,reason,options);
}
function schema(obj,k) {
  check(obj && obj.schema===kind(k),'schema','Ожидается '+kind(k)+'. Unsupported format. Для мира 1.7 используйте world.py и strataweft-3d-1.7.html. Исходник сохранён без изменений.');
}
function index(items,where,key='id') {
  check(Array.isArray(items),where,'Expected a list / Нужен список');
  const byId=Object.create(null);
  for(const row of items){
    const id=row?.[key];
    check(safeKey(id) && !own(byId,id),where,'Invalid or duplicate ID / Ошибка идентификатора '+String(id));
    byId[id]=row;
  }
  return byId;
}
function stable(value) {
  if(Array.isArray(value))return '['+value.map(x=>stable(x)??'null').join(',')+']';
  if(plain(value))return '{'+Object.keys(value).sort().filter(k=>value[k]!==undefined).map(k=>JSON.stringify(k)+':'+stable(value[k])).join(',')+'}';
  return JSON.stringify(value);
}
const digest = value => crypto.createHash('sha256').update(stable(value)).digest('hex');
// Keyed samples are independent of unrelated insertions in another room or district.
function sample(seed,...keys) {
  let a=2166136261;
  for(const c of JSON.stringify([seed,...keys]))a=Math.imul(a^c.charCodeAt(0),16777619);
  a=Math.imul(a^(a>>>16),0x21f0aaad); a=Math.imul(a^(a>>>15),0x735a2d97);
  return ((a^(a>>>15))>>>0)/4294967296;
}
const round = x => Math.round(x*10000)/10000 || 0;
const vec = p => p.map(round);
const point = (p,n=3) => Array.isArray(p) && p.length===n && p.every(x=>Number.isFinite(x)&&Math.abs(x)<100000);
const distance = (a,b) => Math.hypot(...a.map((v,i)=>v-b[i]));
const move = (p,x=0,y=0,z=0)=>vec([p[0]+x,p[1]+y,p[2]+z]);
const at = (o,path) => path.split('.').reduce((x,k)=>own(x,k)?x[k]:undefined,o);
const isText = x => typeof x==='string' && !!x.trim();
function lintKeys(o,allowed,where) {
  const bad=Object.keys(o).filter(k=>!allowed.includes(k));
  check(!bad.length,where,'Неиспользуемые поля / Unsupported fields: '+bad.join(', '),['Добавьте к заметкам notes','Опишите новое свойство в extensions']);
}
function changes(a,b,p='',out=[]){
  if(a===b)return out;
  if(Array.isArray(a)&&Array.isArray(b)&&[...a,...b].every(plain)){
    const key=['id','from'].find(k=>[a,b].every(rows=>rows.every(x=>isText(x[k]))&&new Set(rows.map(x=>x[k])).size===rows.length));
    if(key){
      const keys=t=>t.map(x=>x[key]),before=keys(a),after=keys(b);
      if(stable(before)!==stable(after))out.push({path:p+'/@order',before,after});
      return changes(Object.fromEntries(a.map(x=>[x[key],x])),Object.fromEntries(b.map(x=>[x[key],x])),p,out);
    }
  }
  if(plain(a)&&plain(b)){
    for(const k of new Set([...Object.keys(a),...Object.keys(b)]))changes(a[k],b[k],p+'/'+k,out);
  }else if(stable(a)!==stable(b))out.push({path:p,before:a??null,after:b??null});
  return out;
}
module.exports={VERSION,ASSETS,kind,read,asset,clone,own,plain,safeKey,Conflict,check,schema,index,stable,digest,
  sample,round,vec,point,distance,move,at,isText,lintKeys,changes};
