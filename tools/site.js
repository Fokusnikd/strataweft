'use strict';
// Build a public, static subset only. Never copy a project directory into Pages.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),base='../skill/strataweft-2/scripts/';
const {review,approve,build,checkWorld}=require(base+'review');
const {html}=require(base+'bundle'),{VERSION}=require(base+'core');
const {draw,png}=require('./render_site');
const {index}=require('./coverage-report');
const digest=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const places=path.join(root,'site');
const lines={
  en:['In a medieval valley next to the river the monks keep an archive. Students copy manuscripts and read the chronicles.',
      'The monks carry books across the river.','The riverside archive','The crossing','Monastery archive'],
  ru:['В средневековой долине у реки монахи ведут архив. Здесь ученики делают копии рукописей и читают летописи.',
      'Монахи перевозят книги через реку.','Архив у реки','Переправа','Монастырский архив']
};
function twoCases(language){
  const [plain,more,title1,title2,name]=lines[language];
  return ['bank','ferry'].map((key,n)=>{
    const input=path.join(root,'docs','examples',key+'-'+language+'.json');
    const story=JSON.parse(fs.readFileSync(input,'utf8'));
    assert.equal(story.story,n?plain+' '+more:plain);
    assert.equal(story.title,n?title2:title1);
    assert.equal(story.sites[0].name,name);
    assert.equal(story.seed,37);
    assert.equal(story.meaning.readBy,'agent');
    const r=review(story);
    assert.equal(r.conflicts.length+r.brief.questions.length,0);
    const w=build(approve(r)),s=w.snapshots.at(-1);
    checkWorld(w);
    assert.equal(s.sites.length,1+n);
    assert.equal(s.sites[0].type,'arch.scriptorium');
    assert.equal(s.sites[0].terrain,'bank');
    assert.ok(w.contribution.direct.includes('soc.community-copies'));
    if(n){
      const second=s.sites[1],service=s.entities[second.owner].services.find(v=>v.shore);
      assert.ok(service && s.nodes[service.shore] && s.links.length);
    }else assert.equal(s.links.length,0);
    return w;
  });
}
function site(source,output) {
  const stem='strataweft-'+VERSION,edition=VERSION.split('.').slice(0,2).join('.');
  const checks=JSON.parse(fs.readFileSync(path.join(source,stem+'-checksums.json')));
  function asset(name){
    const full=path.resolve(source,name);
    assert.ok(full.startsWith(source+path.sep));
    const file=fs.readFileSync(full);
    assert.equal(digest(file),checks[name],name+' checksum mismatch');
    return file;
  }
  const summary=JSON.parse(asset(stem+'-audit.json'));
  const results=index(summary);
  const worlds='worlds-'+edition+'/';
  assert.equal(summary.version,VERSION);assert.equal(results.worlds.length,18);
  assert.equal(results.cards.length,769);assert.equal(summary.viewerGeometry.snapshots,40);
  assert.equal(results.cards.filter(c=>c.role==='direct').length,36);
  assert.equal(results.cards.filter(c=>c.role==='indirect').length,27);
  if(fs.existsSync(output)&&fs.readdirSync(output).length)throw Error('Use a fresh output directory');
  const files={};
  function write(name,value){
    const file=path.join(output,name);
    fs.mkdirSync(path.dirname(file),{recursive:true});
    fs.writeFileSync(file,value,{flag:'wx'});
    files[name]=digest(value);
  }
  const lang='<script>(()=>{const lang=new URLSearchParams(location.search).get("lang");if((lang==="ru"||lang==="en")&&document.documentElement.lang!==lang)(document.getElementById("lang")||document.getElementById("language")).click()})();</script>';
  function view(dest,content){
    const raw=content.toString();
    assert.ok(raw.endsWith('</html>')||raw.trimEnd().endsWith('</html>'));
    write('play/'+dest+'.html',raw.replace(/<\/body>\s*<\/html>\s*$/,()=>lang+'</body></html>'));
  }
  const home=fs.readFileSync(path.join(places,'index.html'),'utf8');
  assert.ok(home.includes(VERSION));
  write('index.html',home);
  for(const name of ['style.css','main.js','seal.svg','terrain.svg','img/cups.png','img/bell.png','img/ford.png']){
    write(name,fs.readFileSync(path.join(places,name)));
  }
  write('.nojekyll','');
  const cups=JSON.parse(asset(worlds+'cups/world.json'));
  checkWorld(cups);
  view('cups',html([cups]));
  for(const id of ['ford','bell'])view(id,asset(worlds+id+'/scene.html'));
  view('library',asset(stem+'-coverage.html'));
  view('worlds',asset('strataweft-3d-'+edition+'.html'));
  write('stories.js','window.examples='+JSON.stringify(lines)+';\n');
  const images=[];
  for(const language of ['en','ru']){
    for(const [i,w]of twoCases(language).entries()){
      const key=i?'ferry':'bank';
      view(key+'-'+language,html([w]));
      const render=png(1024,672,draw(w,1024,672,-.53,-.68));
      if(language==='en'){images[i]=digest(render);write('img/'+key+'.png',render)}
      else assert.equal(images[i],digest(render),'Words changed the physical scene');
      const sample=key+'-'+language;
      const input=fs.readFileSync(path.join(root,'docs','examples',sample+'.json'));
      assert.equal(JSON.parse(input).story,w.story);
      if(i)assert.equal(fs.readFileSync(path.join(root,'docs','examples',sample+'.txt'),'utf8').trimEnd(),w.story);
      write('examples/'+sample+'.json',input);
      write('examples/'+sample+'.txt',w.story+'\n');
    }
  }
  write('build.json',JSON.stringify({version:VERSION,sourceZIP:summary.sourceZIP,files},null,2)+'\n');
  // build.json describes the other files. Check the generated bytes before deployment.
  const recorded=JSON.parse(fs.readFileSync(path.join(output,'build.json'),'utf8')).files;
  assert.deepEqual({...recorded,'build.json':files['build.json']},files);
  assert.ok(!('build.json' in recorded));
  for(const [name,hash] of Object.entries(files)){
    assert.equal(digest(fs.readFileSync(path.join(output,name))),hash,name);
  }
  return files;
}
if(require.main===module){
  if(process.argv.length!==4)throw Error('node tools/site.js <verified release folder> <new site folder>');
  console.log('Verified site',Object.keys(site(path.resolve(process.argv[2]),path.resolve(process.argv[3]))).length,'files including build.json');
}
module.exports={site,twoCases};
