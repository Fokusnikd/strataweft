'use strict';
const {round,own}=require('./core');
// Keep the evidence status independent of the rendering vocabulary. No renderer re-resolves a rule.
function report(B,states,L){
 const s=B.s;
 for(const [k,r] of Object.entries(states)){
   const zone=s.entities['zone:'+k],build=s.entities['building:'+k],t=r.values;
   const all=Object.values(s.entities).filter(e=>e.site===k),parts=s.parts.filter(p=>s.entities[p.owner]?.site===k);
   const first=kind=>all.find(x=>x.kind===kind);
   const find=key=>s.entities[key+':'+k];
   const panel=first('facade')||first('wing');
   const street=find('street'),front=find('front'),portal=find('portal');
   const opening=parts.find(p=>p.model==='window'||p.model==='screen');
   const roof=parts.find(p=>p.type==='roof'),ro=roof&&s.entities[roof.owner];
   const door=all.find(o=>o.kind==='door'&&o.properties?.service);
   const localLink=s.links.find(l=>l.a===k||l.b===k),firstUpper=all.find(e=>e.kind==='level'&&e.level>0);
   const outcomes=[];
   const words=(a,...n)=>[a,...n].join(' ');
   const raw=(key,entity,description,mode='geometry',absent='В выбранной программе нет такого элемента.')=>{
     outcomes.push({key,mode:entity?mode:'unused',entity:entity?.id||null,explanation:entity?description:absent});
   };
   const sources=r.log.flatMap(d=>Object.keys(d.applied).map(prop=>[prop,d.rule]));
   const source=new Map(sources);
   for(const [key,value] of Object.entries(t)){
     switch(key){
       case 'scale':case 'investment':
         raw(key,build,words('Габариты корпуса',build.area.width,'×',build.area.depth,'H. Учитываются минимальные пролёты.'));break;
       case 'streetWidth':raw(key,street,'Входное мощение '+Math.max(2.2,value)+' H. Переходы имеют собственный предел ширины.');break;
       case 'alignment':raw(key,localLink&&s.entities[localLink.owner],localLink?.kind==='road'||localLink?.kind==='pass'?'Способ прокладки влияет на повороты дороги.':'Ось переправы определена подходами и направлением русла.','layout','Нет межзонного перехода.');break;
       case 'support':raw(key,front&&parts.find(p=>p.owner===front.id&&p.physics==='solid')&&front,'Форма и материал опор у входа.');break;
       case 'threshold':raw(key,portal,'Устройство порога и подступа к главной двери.','layout');break;
       case 'wall':case 'lining':raw(key,parts.some(p=>p.mat===value||p.trim===value)?panel||build:null,'Материал присутствует среди частей корпуса.');break;
       case 'silhouette':case 'pitch':case 'roof':case 'overhang':
         raw(key,ro,roof?'Профиль покрытия и габариты '+roof.size.map(n=>round(n)).join(' × ')+' H.':'','geometry','Открытый участок или особая конструкция без общей кровли.');break;
       case 'screen':case 'opening':case 'bay':case 'light':
         raw(key,opening&&s.entities[opening.owner],'Ритм, высота и рисунок наружных проёмов.');break;
       case 'patron':raw(key,find('precinct')||zone,'Заказчик учитывается при отборе назначения. Вместе с культурой определяет допустимые вложения.','context');break;
       case 'emblem':raw(key,find('votive')||front||first('item'),'Знак отмечает изделие или вход в составе общего образца.','context');break;
       case 'levels':raw(key,firstUpper||first('level'),'Отметки выше входа доступны в числе '+all.filter(e=>e.kind==='level'&&e.level>0).length+'. Профиль задаёт возможность, план проверяет место.','layout');break;
       case 'periods':raw(key,build,'Сопоставление периода с возможностями. Отдельно проверяются перенесённые объекты.','context');break;
       case 'service':raw(key,door,door?'Ширина служебного проёма '+door.properties.width+' H.':'');break;
       case 'desk':case 'admission':raw(key,find('bar')||find('class'),'Контроль входа отделён от улицы.','access');break;
       case 'flow':raw(key,s.hydraulics&&s.entities[s.hydraulics.pipe],'Подача в нижний выпуск зависит от соединения и перепада.','state');break;
       case 'office':case 'space':case 'fort':raw(key,build,r.log.find(x=>own(x.applied,key))?.reason,'layout');break;
       case 'remnant':raw(key,find('fabric'),'Связь с прежним сооружением и доступ к его остаткам.');break;
       case 'approach':case 'clearAxis':raw(key,find('votive')||find('square'),'Ширина свободной полосы и разметка перед входом.');break;
       case 'spire':raw(key,find('spire'),'Усилен дальний ориентир над главным залом.');break;
       case 'edge':raw(key,find('bank'),'Граница берега закреплена кладкой.');break;
       case 'tool':raw(key,find('measure'),'Рядом с рабочим местом находится образец меры.');break;
       case 'trace':raw(key,find('scar')||first('poi'),'Метка прежних мастеров под поздней облицовкой.');break;
       default:raw(key,zone,'Локальная запись сохранена для этого мира. Для 3D нужен отдельный способ отображения.','annotation');
     }
     outcomes.at(-1).source=source.get(key);
   }
   for(const a of build.applications){
     for(const ref of a.refs){
       raw('mark.'+ref,s.entities[a.entity],a.why+' '+a.reason,'geometry',a.reason);
       Object.assign(outcomes.at(-1),{source:L.hands[ref]?'practice.'+ref:build.family,status:a.status,target:a.target});
     }
   }
   for(const log of r.log)if(log.practice&&log.omitted)outcomes.push({key:'mark.'+log.source[0],source:log.rule,mode:'excluded',entity:null,explanation:log.omitted});
   if(build.access)outcomes.push({key:'roofEntry',source:r.type,mode:'layout',entity:build.access.via,status:build.access.status,explanation:build.access.why});
   zone.effects=outcomes;
   build.hypothesis={plan:r.family.plan,section:r.family.section,limit:r.family.avoid,inference:r.family.inference,
     evidence:r.family.evidence||[r.type],sources:r.family.sources?.map(q=>({title:q.title,url:q.url}))||[]};
   for(const f of outcomes)if(f.mode==='annotation')B.alert(zone.id,f.explanation,f.key);
 }
}
module.exports={report};
