const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const E=require('../alltime-evidence.js'),{pick,parse}=require('../scripts/refresh-breakout.cjs');
const file={checkedAt:'2027-01-01',nominationWeight:.25,bodyWeights:{Big:10,Small:1},artists:[
  {slug:'a',name:'A',awards:{Big:[4,4]},wikiLanguages:40,activeFrom:2000},{slug:'b',name:'B',awards:{Small:[1,4]},wikiLanguages:10,activeFrom:2010},
  {slug:'c',name:'C',awards:{},wikiLanguages:3,activeFrom:2020},{slug:'d',name:'D',awards:{Big:[1,1]},wikiLanguages:null,activeFrom:null}]};
test('evidence score rewards bigger awards, reach and career length, and treats unknowns as average',()=>{
  const r=E.score(file,{a:90,b:60,c:50}),by=Object.fromEntries(r.rows.map(x=>[x.slug,x.score]));
  assert.ok(by.a>by.b&&by.b>by.c);assert.ok(Number.isFinite(by.d)&&by.d<by.a&&by.d>by.c);
});
test('All-Time 100 keeps every editor mark and never places an artist below it',()=>{
  const all=require('../data/all-time.json').artists,marked=all.filter(a=>a.mark!=null);
  assert.equal(marked.length,46);assert.ok(marked.every(a=>a.score>=a.mark));
  assert.equal(all.filter(a=>a.basis==='evidence').length,50);assert.ok(all.some(a=>a.slug==='omah-lay'));
  for(let i=4;i<all.length;i++)assert.ok(all[i-1].score>=all[i].score,all[i].slug);
});
test('breakout plays use the original recording only',()=>{
  const s=(title,streams,featured=false)=>({title,streams,daily:1,id:title,featured});
  const songs=[s('Hit',100),s('Hit - Remix',60),s('Hit (Deluxe)',99.5),s('Hit x Other Mashup',50),s('Hitman',500),s('Hit (feat. Me)',80,true)];
  const t=pick(songs,{song:'Hit',match:'^hit( |$)',ownOnly:true});
  assert.equal(t.streams,100);assert.equal(t.altered,false);assert.equal(t.title,'Hit');
  const only=pick([s('Hit - Remix',60),s('Hit - Edit',20)],{song:'Hit',match:'^hit( |$)'});
  assert.equal(only.streams,60);assert.equal(only.altered,true);
  assert.equal(pick(songs,{song:'None',match:'^none'}),null);assert.deepEqual(parse('<p>error</p>'),{date:null,songs:[]});
});
test('every breakout pick states its basis, and ranked rows carry a source and date',()=>{
  const {artists}=require('../data/breakout-songs.json'),counts=require('../data/breakout-streams.json').artists,html=fs.readFileSync('breakout-songs.html','utf8');
  for(const a of artists){assert.ok(['sourced','first-hit','editor-pick'].includes(a.basis));assert.equal(a.source===null,a.basis==='editor-pick',a.slug);}
  for(const [slug,c] of Object.entries(counts)){assert.ok(c.streams>0&&/^\d{4}-\d\d-\d\d$/.test(c.date)&&c.source.startsWith('https://'),slug);}
  assert.equal(artists.find(a=>a.slug==='ayra-starr').song,'Bloody Samaritan');assert.ok(html.includes('What is a breakout song?'));
  assert.equal((html.match(/class="table-rank"/g)||[]).length,Object.keys(counts).length);assert.ok(!/—/.test(html.match(/<main[\s\S]*<\/main>/)[0]));
});
