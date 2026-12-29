const UI=(()=>{
'use strict';
const icons={
 book:'M12 6Q6 2 2 5v15q5-3 10 0 5-3 10 0V5q-4-3-10 1v14',
 map:'m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15',
 fly:'M3 10 21 3l-7 18-3-8zM11 13 21 3',
 walk:'M11 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm-6 8 2-5 5-1 3 4 4 1m-7-5-2 7 5 2 2 5m-7-7-4 7',
 examine:'M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5M7 12a5 5 0 1 1 10 0 5 5 0 1 1-10 0zm5-1v2m-1-1h2',
 open:'M3 18V5h7l2 3h8v3M2 20l3-9h17l-3 9z',
 help:'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0m7-3a3 3 0 1 1 5 2.4Q12 13 12 14v.5m0 3v.2',
 panel:'M3 4h18v16H3zM14 4v16',compare:'M3 4h7v16H3zM14 4h7v16h-7M12 2v20',
 pin:'M12 22C8 17 4 13 4 9a8 8 0 0 1 16 0c0 4-4 8-8 13ZM9 9a3 3 0 1 0 6 0 3 3 0 0 0-6 0',
 eye:'M2 12Q12-3 22 12 12 27 2 12ZM9 12a3 3 0 1 0 6 0 3 3 0 0 0-6 0',
 roof:'m2 10 10-7 10 7m-18 3 8 5 8-5M4 17l8 5 8-5',
 layers:'m2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
 moon:'M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z',
 mono:'M2 12a10 10 0 1 0 20 0 10 10 0 0 0-20 0m10-10v20m3-17v14m3-11v8',
 plus:'M4 12h16M12 4v16',minus:'M4 12h16',home:'m2 11 10-8 10 8M5 10v11h14V10m-9 11v-7h4v7',
 back:'M21 12H3m7-7-7 7 7 7',next:'m9 5 7 7-7 7',x:'m6 6 12 12M6 18 18 6',
 clock:'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M12 6v6l4 2',
 route:'M2 7a3 3 0 1 0 6 0 3 3 0 1 0-6 0m14 10a3 3 0 1 0 6 0 3 3 0 1 0-6 0M8 7h8q5 0 4 5m-4 5H7q-5 0-4-5',
 target:'M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M12 1v5m0 12v5M1 12h5m12 0h5',
 chest:'M3 9q0-5 4-5h10q4 0 4 5v10H3zM3 11h18M7 4v15M17 4v15m-5-8v3',
 drop:'M12 2c-3 5-7 9-7 12a7 7 0 0 0 14 0c0-3-4-7-7-12z',
 gear:'M5 12a7 7 0 1 0 14 0 7 7 0 1 0-14 0M2 12h20M12 2v20M5 5l14 14M19 5 5 19',
 latch:'M5 11h14v10H5zm3 0V7a4 4 0 0 1 8 0v1m-4 7v2',
 secret:'m3 9 9-6 9 6v11H3zm6 11V11h6v9',
 trace:'M12 2 3 12l9 10 9-10zM12 8v5m0 3v.2',
 ok:'m4 12 5 5 11-11',play:'M7 4v16l13-8z',pause:'M8 4v16m8-16v16',
 flag:'M5 22V3m0 1q4-2 8 0t7 0v9q-4 2-7 0t-8 0',undo:'M3 10a9 9 0 1 1 3 9M3 4v6h6',
 marker:'m12 2 9 10-9 10-9-10zM9 12h6',grid:'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z'
};
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const icon=(k,more='')=>'<svg aria-hidden="true" class="icon '+more+'" viewBox="0 0 24 24"><path d="'+(icons[k]||icons.marker)+'"/></svg>';
const btn=(cmd,label,glyph,cls='',words=true,more='')=>'<button class="'+cls+'" data-cmd="'+esc(cmd)+'" title="'+esc(label)+'" aria-label="'+esc(label)+'" '+more+'>'+icon(glyph)+(words?'<span>'+esc(label)+'</span>':'')+'</button>';
const option=(key,t,sel=false)=>'<option value="'+esc(key)+'"'+(sel?' selected':'')+'>'+esc(t)+'</option>';
const actionIcon=k=>({drain:'drop',inlet:'gear',permit:'latch',key:'latch',relic:'chest',latch:'latch',secret:'secret',trace:'trace',chest:'chest'})[k]||'marker';
const human=v=>String(v).replace(/[_.:-]+/g,' ').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,x=>x.toUpperCase());
function init(id,t,glyph,show=false){const e=$(id);e.innerHTML=icon(glyph)+(show?'<span>'+esc(t)+'</span>':'');e.title=t;e.setAttribute('aria-label',t)}
function notify(msg,ms=3300){clearTimeout(notify.t);const el=$('notice');el.textContent=msg;el.hidden=false;notify.t=setTimeout(()=>el.hidden=true,ms)}
return {$,esc,icon,btn,init,option,actionIcon,human,notify};
})();
