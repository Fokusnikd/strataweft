'use strict';
// Bake examples in a fresh output directory. Rendering does not resolve a rule at runtime.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const scripts='../skill/strataweft-2/scripts/';
const {asset,digest,VERSION}=require(scripts+'core'),{html}=require(scripts+'bundle');
const {example}=require(scripts+'world'),{review,approve,build,verifyWorld}=require(scripts+'review');
const dest=path.resolve(process.argv[2]);
const edition=VERSION.split('.').slice(0,2).join('.');
const out=(name,data)=>{
 const file=path.join(dest,name);fs.mkdirSync(path.dirname(file),{recursive:true});
 fs.writeFileSync(file,typeof data==='string'?data:JSON.stringify(data,null,2)+'\n',{flag:'wx'});
};
const clone=x=>JSON.parse(JSON.stringify(x));
const worlds=[],ref={};
for(const entry of asset('../examples/index')){
 const src=example(entry.id),proposal=review(src),design=approve(clone(proposal)),world=build(clone(design));
 verifyWorld(clone(world));
 require('../tests/continuity').compare(entry.id,world);
 worlds.push({...world,label:entry.label});
 const folder='worlds-'+edition+'/'+entry.id+'/';
 out(folder+'story.json',src);out(folder+'design.json',design);out(folder+'world.json',world);
 out(folder+'review.json',proposal);
 if(src.meaning)out(folder+'scene.html',html([world]));
 ref[entry.id]={name:entry.label,path:folder,approved:design.signature,world:world.contentDigest,phases:proposal.geometries};
}
out('worlds-'+edition+'/index.json',{version:VERSION,examples:ref});
out('strataweft-3d-'+edition+'.html',html(worlds));
const studies=asset('../examples/routes').map(entry=>{
 const src=example(entry.id),world=build(approve(review(src)));
 if(!ref[entry.id]){
   const folder='routes-'+edition+'/'+entry.id+'/';
   out(folder+'story.json',src);out(folder+'world.json',world);
 }
 return {...world,label:entry.label};
});
out('strataweft-routes-'+edition+'.html',html(studies));
console.log('Offline examples',worlds.length,'snapshots',worlds.reduce((k,w)=>k+w.phases.length,0));
