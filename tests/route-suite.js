'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {VERSION}=require('../skill/strataweft-2/scripts/core');
function test(){
 const project=require('../skill/strataweft-2/scripts/library').library();
 const actual=require('../tools/pack_topology').pack();
 assert.deepEqual(project.topology,actual,'rebuild the shipping catalogue');
 const safety=require('./route-safety').test();
 const corpus=require('./route-worlds').test();
 const cases=require('./route-matrix').test();
 assert.equal(corpus.library,cases.library);
 assert.deepEqual(corpus.cards.map(c=>c.id),cases.pairs.map(c=>c.id));
 return {version:VERSION,conditions:Object.keys(actual.vocabulary).length,traits:Object.keys(actual.traits).length,
    safety,corpus,cases};
}
if(require.main===module){
 const r=test();
 if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(r,null,2)+'\n',{flag:'wx'});
 console.log({version:r.version,positive:r.cases.automatic,negative:r.cases.negative,
    commands:r.cases.commands,stories:r.corpus.groups.all.stories,verified:r.corpus.groups.all.verified});
}
module.exports={test};
