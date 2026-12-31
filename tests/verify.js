#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const base='../skill/strataweft-2/scripts/';
const {asset,VERSION,clone,digest}=require(base+'core');
const {library}=require(base+'library');
const {example}=require(base+'world');
const {review,approve,build}=require(base+'review');
const {walkCups,river}=require('./routes');
const coverage=require('./coverage');
const root=path.resolve(__dirname,'../skill/strataweft-2');
function independent(){
 const story=example('cups');
 const previous=build(approve(review(story))),alternate=clone(story);
 alternate.title='Neutral title';alternate.story='Unrelated text';alternate.language='en';
 const second=build(approve(review(alternate)));
 function geometry(w){
   return w.snapshots.map(s=>digest({parts:s.parts,nodes:s.nodes,terrain:s.terrain,edges:s.edges}));
 }
 assert.deepEqual(geometry(previous),geometry(second));
 for(const directory of ['viewer','scripts']){
   for(const filename of fs.readdirSync(path.join(root,directory))){
     if(!filename.endsWith('.js'))continue;
     const code=fs.readFileSync(path.join(root,directory,filename),'utf8');
     assert.doesNotMatch(code,/Дорога двух чаш|Горло реки|['"]cups['"]|['"]cup[s]?17['"]|procession16|['"]permit17['"]/i,filename);
   }
 }
 const literal=fs.readFileSync(path.join(root,'references/format.md'),'utf8');
 const snippets=[...literal.matchAll(/```json\s*\n([\s\S]*?)```/g)].map(x=>JSON.parse(x[1]));
 assert.equal(snippets.length,2);assert.ok(build(approve(review(snippets[0]))).snapshots.length);
 return {titleAndLanguageIndependent:true,exampleInDocumentation:true};
}
function run(){
 const report={version:VERSION,lock:library().lock,
   unit:'H',scope:'Programmatic checks, no browser observations inferred.',examples:asset('../examples/index').map(e=>e.id)};
 function step(key,fn){
   process.stderr.write(key+' … ');
   report[key]=fn();
   process.stderr.write('OK\n');
 }
 step('cups',()=>{const result=walkCups();for(const p of result.proofs){p.tracePoints=p.trace.length;delete p.trace}return result});
 step('river',river);
 step('motion',require('./movement').test);
 step('geography',require('./geography').test);
 step('catalog',coverage.evidence);
 step('history',require('./history').test);
 step('matrix',coverage.matrix);
 step('comparison',()=>require('./comparison').probe(report.matrix));
 step('transfer',require('./transfer').matrix);
 step('planning',require('./planning').test);
 step('variations',require('./variations').test);
 step('authoring',require('./authoring').test);
 step('semanticSelection',require('./meaning-matrix').matrix);
 step('causalTests',require('./causality').test);
 step('readings',require('./independent').test);
 step('independence',independent);
 step('viewerGeometry',require('./renderer').test);
 step('topology',require('./route-suite').test);
 report.limits=[
  'The 132 paired route stories are targeted fixtures. Original, frozen and new showcase stories are reported separately.',
  'Reachability enumerates discrete states in the compiled model. Swept trajectories and sightline samples are finite tests.',
  'One representative context per architectural observation, plus partial and exterior only where supported.',
  'The 32 seed sweep is for the cups story. Capability cases are isolated fixtures.',
  'The 769 catalogue cases probe selection, refusal and implementation on structured inputs. They are not a free-text benchmark.',
  'The 12 independent prompts, rubric and one agent extraction are fixed. The audit distinguishes the first execution from later regression checks. No fresh client model is run during offline tests.',
  'No exhaustive author combinations, artwork reconstruction, combat, engine runtime or usability trial.'
 ];
 return report;
}
if(require.main===module){
 const report=run();
 if(process.argv[2]){
   const filename=path.resolve(process.argv[2]);
   fs.writeFileSync(filename,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 }
 console.log(JSON.stringify({version:report.version,proofs:report.cups.proofs.map(p=>[p.touched,p.length,p.drift]),
   views:report.viewerGeometry.snapshots,records:report.catalog.cards,types:report.matrix.members,failed:0}));
}
module.exports={run,independent};
