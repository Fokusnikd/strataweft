'use strict';
const {check}=require('./core');
const elevated=['inner','outer','slope'];
const slopes=['ridge','cliff','slope','terrace'];
function modes(history){
 let roof=false,locked=null,origin=null;
 for(const h of history){
  if(!['reuse','restore'].includes(h.change)){roof=false;locked=null;origin=null}
  if(h.type==='arch.roofhouse'||h.needs?.includes('roofEntry')||elevated.includes(h.approach)){
    roof=true;origin??=h.from;
  }
  if(h.approach)locked=h.approach;
 }
 return {roof,locked,origin};
}
// The mandatory entry height is independent of which stair supplies it.
// The least invasive admissible work wins. A pinned stair cannot be swapped.
function accessPlan(r,w,d){
 const {locked,roof,origin}=modes(r.history);
 if(!roof&&r.brief.shape!=='roof')return null;
 const key=r.site.id;
 if(r.significance==='landmark'&&!r.ctx.needs?.includes('roofEntry')&&!locked)return null;
 const natural=slopes.includes(r.site.terrain),wanted=locked||'inner';
 const choices=[
  ['inner',18,16,0,'Внутренний марш отделён стеной от нижнего зала.'],
  ['outer',13,13,2,'Наружный марш освобождает место внутри корпуса.'],
  ['slope',11,12,natural?1:5,'Сход с террасы выходит прямо на верхний настил.']
 ].map(([id,width,depth,cost,why])=>{
   const blocked=[];
   if(locked&&locked!==id)blocked.push('Автор закрепил вариант '+locked);
   if(w<width||d<depth)blocked.push('Нужно '+width+' × '+depth+' H, доступно '+w+' × '+d+' H');
   if(id==='slope'&&!natural)blocked.push('Нет естественного перепада со стороны входа');
   if(r.significance==='landmark')blocked.push('Закрытый корпус не даёт спуска');
   if(r.values.desk||r.values.office||['under','braced'].includes(r.values.remnant))blocked.push('Нужен отдельный служебный или подземный вход');
   if(r.planned.some(a=>['latch','drain'].includes(a.kind)))blocked.push('Боковой проём нарушает единственный вход сверху');
   return {id,width,depth,cost,why,blocked};
 });
 const actual=choices.filter(x=>!x.blocked.length).sort((a,b)=>a.cost-b.cost)[0];
 check(actual,key,'Не сохранён вход с кровли / No roof approach · '+choices.map(c=>c.id+' '+c.blocked.join(', ')).join(' · '),
     ['Увеличить площадку до 13 × 13 H для наружного марша','Оставить обязательный вход сверху и снять привязку марша','Перенести боковой проём в соседний корпус']);
 const missing=choices.find(x=>x.id===wanted);
 return {constraint:'roofEntry',origin:origin||r.origin,requested:wanted,actual:actual.id,
   status:wanted===actual.id?'exact':'substituted',alternatives:choices,
   why:missing?.blocked.length?missing.blocked.join(', ')+' · '+actual.why:actual.why};
}
module.exports={modes,accessPlan};
