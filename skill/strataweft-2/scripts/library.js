'use strict';
const {asset, ASSETS, check, index, own, clone, at, safeKey, isText, plain, digest, VERSION} = require('./core');
const knowledge=require('./knowledge');
const fs=require('node:fs');
const path=require('node:path');
const patterns='open linear cluster tower vault court hall nave ring terrace cross gallery workshop'.split(' ');
const shapeFields={
  streetWidth:[1.4,8],scale:[.72,2.4],pitch:[.1,1.65],bay:[1.6,7],investment:[.8,1.45],overhang:[.12,1.35],levels:[1,5],
  alignment:['foot','shared','contour','yard','spine','axial','court','freight','grid','ring','radial','bank'],
  roof:'material',wall:'material',lining:'material',emblem:'name',patron:'name',light:'name',threshold:'name',opening:'name',service:'name',support:'name',
  silhouette:'name',screen:'boolean',spire:'boolean',clearAxis:'boolean'
};
function validProperty(k,v) {
  const type=shapeFields[k];
  if(!own(shapeFields,k))return false;
  if(type==='material'||type==='name')return safeKey(v);
  if(type==='boolean')return typeof v==='boolean';
  if(typeof type[0]==='number')return Number.isFinite(v)&&v>=type[0]&&v<=type[1]&&(k!=='levels'||Number.isInteger(v));
  return type.includes(v);
}
function fire(rule,inputs){
  return Object.entries(rule.when).every(([k,v])=>at(inputs,k)===v)
    && !Object.entries(rule.unless||{}).some(([k,v])=>at(inputs,k)===v);
}
class Library {
  constructor(){
    const evidence=asset('evidence');
    this.topology=asset('topology');
    this.cards=evidence.cards; this.sources=evidence.sources;
    this.horizons=index(asset('horizons'),'horizons');
    this.lenses=asset('lenses');
    this.fittings=asset('fittings');this.markers=index(asset('markers'),'markers');
    this.structures=asset('structures');this.bays=asset('bays');
    this.programs=index(asset('programs'),'programs','purpose');
    this.rules=asset('rules');
    const way=asset('wayfinding');
    this.navigation=way.sources; this.paths=way.rules;
    this.byRule=index([...this.rules,...this.paths],'rules');
    const files=fs.readdirSync(path.join(ASSETS,'families')).filter(f=>f.endsWith('.json')).sort();
    this.families=index([...asset('prototypes'),...files.flatMap(f=>asset('families/'+f.slice(0,-5)))],'families');
    this.members=Object.create(null);
    for(const f of Object.values(this.families)){
      check(patterns.includes(f.pattern)&&f.rooms.length===5&&f.span.length===2,f.id,'Unknown family grammar / Ошибка программы');
      for(const id of f.members){
        check(this.cards[id]?.scope && !own(this.members,id),id,'Unknown or duplicate building / Тип уже зарегистрирован или неизвестен');
        this.members[id]=f.id;
      }
    }
    for(const r of Object.values(this.byRule)){
      check(r.version>0&&isText(r.reason)&&isText(r.except)&&Object.keys(r.when).length&&Object.keys(r.set).length,r.id,'Incomplete rule');
      for(const k of r.source)check(this.cards[k]||this.navigation?.[k],k,'Missing reference');
    }
    const applications=knowledge.install(this,validProperty);
    applications.meaning=require('./evidence').install(this);
    applications.inheritance=require('./inheritance').install(this,shapeFields);
    applications.services=require('./facilities').functions;
    applications.equipment=require('./equipment').provisionSets;
    // The coarse service menu and the full set of permissible primary
    // purposes have different roles. A hospital is a valid primary place.
    const groups=asset('purposes');
    this.purposes={};
    for(const id of [...new Set([...Object.keys(this.programs),...Object.keys(groups)])].sort()){
      const group=Object.values(this.cards).filter(r=>r.scope&&r.group===id);
      check(group.length===0?!groups[id]:isText(groups[id]),id,'Empty building group');
      this.purposes[id]={ru:groups[id]||this.programs[id].ru,en:this.programs[id]?.en||id,
       service:!!this.programs[id],prototypes:group.length};
    }
    check(Object.keys(this.members).every(x=>groups[this.cards[x].group]),'group','Missing primary purpose');
    applications.purposes=this.purposes;
    const compiler=digest(fs.readdirSync(__dirname).filter(n=>n.endsWith('.js')).sort()
      .map(n=>[n,fs.readFileSync(path.join(__dirname,n),'utf8').replace(/\r\n/g,'\n')]));
    this.lock={version:VERSION,compiler,topology:digest(this.topology),library:digest({applications,neighbours:require('./neighbours').contacts,markers:this.markers,bays:this.bays,connectivity:require('./partition').goals,fittings:this.fittings,traversal:asset('traversal'),programs:this.programs,structures:this.structures,horizons:this.horizons,sites:this.families,rules:this.byRule,navigation:this.navigation,evidence,lenses:this.lenses})};
  }
  find(text='',limit=18) {
    const terms=text.toLowerCase().split(/\s+/).filter(Boolean);
    const rows=[
      ...Object.values(this.horizons),...this.rules,...this.paths,...Object.values(this.families),...Object.values(this.cards)
    ];
    return rows.map(x=>{
      const label=x.id+' '+[x.ru,x.en,x.name_ru,x.name_en,x.group].filter(Boolean).join(' ').toLowerCase();
      const full=JSON.stringify([x,this.briefs[x.id],this.hands[x.id],this.briefs[x.id]?.jobs.map(k=>this.jobs[k])]).toLowerCase();
      return {id:x.id,name:x.ru||x.name_ru||x.reason,group:x.group||x.pattern||x.target||'horizon',
        family:this.members[x.id],score:terms.reduce((n,t)=>n+(x.id===t?100:label.includes(t)?10:full.includes(t)?1:-1000),0)};
    }).filter(x=>x.score>=0).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id,'en')).slice(0,limit);
  }
  describe(id){
    if(this.cards[id]){
      const card=this.cards[id];
      return {...card,application:this.briefs[id]||this.hands[id],eligibleWhen:this.criteria[id]||this.architecture[id]||this.briefs[id]?.jobs,questions:this.lenses.filter(q=>q.evidence.includes(id)).map(q=>q.id),family:this.members[id]||null,bibliography:card.sources.map(k=>this.sources[card.chapter][k]),
        rules:this.rules.filter(r=>r.source.includes(id)).map(r=>r.id)};
    }
    if(this.families[id])return {...this.families[id],plans:(this.families[id].members.length?this.families[id].members:[id]).map(type=>({type,...this.briefs[type]}))};
    return this.horizons[id]||this.byRule[id]||this.approaches[id]||null;
  }
  family(type) {
    const f=this.families[this.members[type]||type];
    check(f,type,'Неизвестная типология / Unknown typology',['catalog','catalog --id '+type]);
    return f;
  }
  // Each result retains losers and omissions. A local override never edits the reusable catalogue.
  resolve(ctx, culture={}, author={}, extensions=[]){
    const profile=this.horizons[ctx.horizon];
    check(profile,ctx.horizon,'Нет профиля возможностей / Unknown horizon');
    const values={},log=[],sources={};
    function write(r,patch,receiver,rank,why,refs=[],omit=''){
      const d={rule:r,target:receiver,receivers:knowledge.recipients(patch),reason:why,source:refs,applied:{},overridden:{},omitted:omit};
      log.push(d);
      if(omit)return;
      for(const [k,v] of Object.entries(patch)){
        const last=sources[k];
        if(last && last.rank>rank){d.overridden[k]={value:v,by:last.id};continue}
        if(last && last.rank===rank && last.value!==v && !own(author,k))
          check(false,k,'Несовместимые требования '+last.id+' ↔ '+r,['Уточнить применение','Задать свойство явно']);
        if(last){delete last.trace.applied[k];last.trace.overridden[k]={value:last.value,by:r}}
        values[k]=v; sources[k]={rank,trace:d,value:v,id:r};d.applied[k]=v;
      }
    }
    write(profile.id,clone(profile.properties),'structure',0,profile.requires,profile.evidence);
    for(const [key,v] of Object.entries(culture))check(validProperty(key,v),key,'Unknown cultural property / Уточните свойство культуры');
    if(Object.keys(culture).length)write('culture.'+ctx.culture,culture,'culture',1,ctx.motive);
    if(ctx.mandateRecord){
      const a=ctx.mandateRecord;
      write('charter.'+a.id,{patron:a.sponsor,investment:{maintenance:.92,ordinary:1,monumental:1.28}[a.funding],...(a.symbol?{emblem:a.symbol}:{})},'institution',1.08,a.why,[a.claim]);
    }
    if(ctx.capability&&ctx.use==='stewardship'){
      const o=ctx.capability,care=o.access&&o.right&&o.service!=='none';
      write('custody.'+ctx.skillRecord,{service:care?'yard':'screened',threshold:o.access&&o.right?'porch':'lock',light:o.operate&&o.access&&o.right?'strip':'well'},
       'access',1.09,care?'Доступен ремонт с отдельным подводом деталей.':'Предмет охраняют без воспроизводства утраченного ремесла.',[ctx.skillRecord]);
    }
    for(const fact of ctx.practices||[]){
      write('practice.'+fact.ref,fact.patch,fact.target,fact.rank,fact.reason,[fact.ref],fact.omit);
      Object.assign(log.at(-1),{mark:fact.mark,chosenBy:fact.by,mode:fact.mode||'institution',practice:fact.operation,context:fact.where});
    }
    for(const rule of this.rules){
      if(fire(rule,ctx))write(rule.id,rule.set,rule.target,2,rule.reason,rule.source);
      else if(Object.keys(rule.when).length>1 && Object.entries(rule.when).some(([k,v])=>at(ctx,k)===v))
        write(rule.id,{},rule.target,2,rule.reason,rule.source,rule.except);
    }
    for(const r of extensions){
      if(!fire(r,ctx))continue;
      const patch={};
      for(const [k,v] of Object.entries(r.set)){
        check(validProperty(k,v)||k.startsWith('local.')&&safeKey(k)&&isText(v),k,'Неизвестная цель местного свойства / Unsupported extension');
        patch[k]=v;
      }
      write('local.'+r.id,patch,'local',3,r.reason,[r.id]);
    }
    for(const [key,v] of Object.entries(author))check(validProperty(key,v),key,'Недопустимая ручная правка / Invalid override');
    if(Object.keys(author).length)write('author',author,'override',4,'Явная правка автора');
    return {values,log};
  }
}
let shared;
module.exports={Library, library:()=>shared ||= new Library(),fire,patterns,validProperty};
