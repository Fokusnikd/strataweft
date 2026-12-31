'use strict';
const fs=require('node:fs'),path=require('node:path');
const {check,kind}=require('./core');
const read=f=>fs.readFileSync(path.join(__dirname,'../',f),'utf8').replace(/\r\n/g,'\n');
function inline(s){return JSON.stringify(s).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029')}
function html(worlds,template=null,app=null){
  check(Array.isArray(worlds)&&worlds.length&&worlds.every(w=>w.schema===kind('world')),'viewer','Для 1.7 используйте strataweft-3d-1.7.html / Unsupported world');
  const code=['scripts/motion.js','scripts/route-search.js','scripts/route-motion.js','scripts/route-lab.js',
    'scripts/explain.js','viewer/raster.js','viewer/mesh.js'].map(read).join('\n');
  const base=template||read('viewer/index.html');
  const source=app||['viewer/ui.js','viewer/session.js','viewer/cards.js','viewer/route-panel.js','viewer/app.js'].map(read).join('\n');
  return base.replace('/*STYLE*/',()=>template?'':read('viewer/index.css')+'\n'+read('viewer/routes.css')).replace('/*CODE*/',
    ()=>code+'\nconst WORLDS='+inline(worlds)+';\n'+source);
}
module.exports={html,inline};
