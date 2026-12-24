const test=require('node:test'),assert=require('node:assert/strict');
const T=require('../trend-model.js');
const data=require('../data/current.json');

const snap=(date,values)=>({capturedAt:date+'T06:00:00Z',artists:Object.fromEntries(Object.entries(values).map(([slug,daily])=>[slug,{dailySpotifyStreams:daily,totalSpotifyStreams:daily*1000,sourceDate:date}]))});

test('recent streams use the rolling window, not lifetime totals, and repeated readings count once',()=>{
 const history=[snap('2026-09-01',{a:900}),snap('2026-11-01',{a:100}),snap('2026-11-08',{a:200}),snap('2026-11-15',{a:200}),snap('2026-11-22',{a:300})];
 const rows=T.series(history,'a');
 assert.deepEqual(rows.map(r=>r.date),['2026-09-01','2026-11-01','2026-11-08','2026-11-22']);
 const pace=T.recentPace(rows,'2026-11-22',{...T.DEFAULTS,recentWindowDays:28});
 assert.equal(pace.readings,3);assert.equal(pace.value,200);
});

test('log scale compresses big catalogues and floors small ones at zero',()=>{
 assert.equal(T.logIndex(1e6,1e6),100);
 assert.equal(T.logIndex(5000,1e6),0);
 // Linear scaling would give 100k against a 10M leader 1 point; the log scale gives a third of the range.
 const mid=T.logIndex(1e5,1e7);
 assert.ok(Math.abs(mid-100/3)<1e-9,String(mid));
});

test('momentum compares the latest reading with the artist own baseline and is neutral without one',()=>{
 const history=[snap('2026-10-25',{a:100,b:100}),snap('2026-11-01',{a:100,b:100}),snap('2026-11-08',{a:100,b:100}),snap('2026-11-22',{a:200,b:50})];
 const up=T.momentum(T.series(history,'a'),'2026-11-22'),down=T.momentum(T.series(history,'b'),'2026-11-22');
 assert.equal(up.score,100);assert.equal(down.score,0);assert.equal(up.basis,'latest-4-readings');
 const none=T.momentum(T.series([snap('2026-11-22',{a:100})],'a'),'2026-11-22');
 assert.equal(none.score,50);assert.equal(none.available,false);
 const stale=T.momentum(T.series([snap('2026-08-01',{a:100}),snap('2026-11-22',{a:300})],'a'),'2026-11-22');
 assert.equal(stale.available,false,'baselines older than 8 weeks are not used');
});

test('editorial keeps full weight for 8 weeks, then fades to the floor by week 12',()=>{
 assert.equal(T.editorialFactor('2026-10-05','2026-11-29').factor,1);
 const mid=T.editorialFactor('2026-10-05','2026-12-14').factor;assert.ok(mid<1&&mid>T.DEFAULTS.editorialFloor);
 assert.equal(T.editorialFactor('2026-10-05','2027-01-30').factor,T.DEFAULTS.editorialFloor);
});

test('activity counts only dated, sourced signals and ignores DJ-mix reissues',()=>{
 const artist={slug:'x',name:'Xena'};
 const ctx={releases:[],identities:{x:{tracks:[{artistName:'Xena',trackName:'Song (Mixed)',releaseDate:'2026-11-20T00:00:00Z'},{artistName:'Someone',trackName:'Other (feat. Xena)',releaseDate:'2026-11-20T00:00:00Z'}]}},chart:{weekEnd:'2026-11-12',rows:[[4,'Hit','Xena & Y']]},events:[],concerts:[]};
 const a=T.activity(artist,ctx,'2026-11-22');
 assert.deepEqual(a.signals.map(s=>s.kind),['chart']);assert.equal(a.score,30);
 ctx.identities.x.tracks.push({artistName:'Xena',trackName:'New One',releaseDate:'2026-11-10T00:00:00Z'});
 assert.equal(T.activity(artist,ctx,'2026-11-22').score,70);
 assert.equal(T.activity(artist,{...ctx,chart:{...ctx.chart,weekEnd:'2026-09-01'}},'2026-11-22').score,40,'stale charts do not count');
});

test('the movement cap keeps every ranked artist within the limit and stays a valid permutation',()=>{
 const items=Array.from({length:20},(_,i)=>({id:i,previousRank:i+1}));
 const target=[...items].reverse();
 const out=T.capMovement(target,3);
 assert.equal(new Set(out).size,20);
 out.forEach((x,i)=>assert.ok(Math.abs(i+1-x.previousRank)<=3,`#${x.previousRank} moved to #${i+1}`));
 const fresh=T.capMovement([{id:'new',previousRank:null},...items.slice(0,4)],2);
 assert.equal(fresh[0].id,'new','new entries are not capped');
});

test('smoothing, when turned on, averages earlier editions inside 28 days only',()=>{
 const history=[snap('2026-11-22',{a:100,b:100})];
 const inputs={history,editorial:{a:{score:80,reviewedAt:'2026-11-01'},b:{score:60,reviewedAt:'2026-11-01'}},activity:{},config:{smoothingMaxEditions:4},scoreHistory:{'2026-11-15':{a:10,b:10},'2026-09-01':{a:0,b:0}}};
 const res=T.score([{slug:'a',previousRank:1},{slug:'b',previousRank:2}],inputs,'2026-11-22');
 const a=res.rows.find(r=>r.a.slug==='a');
 assert.equal(a.smoothedEditions,2);assert.ok(Math.abs(a.smoothed-(a.raw+10)/2)<1e-9);
});

test('published edition is v2, capped, bounded and explains every input',()=>{
 const max=data.artists[0].scoreBreakdown.maxMovePlaces;
 assert.deepEqual(data.artists.map(a=>a.rank),Array.from({length:50},(_,i)=>i+1));
 for(const a of data.artists){
  const b=a.scoreBreakdown;
  assert.equal(b.version,2);
  for(const k of ['recentStreams','momentum','editorial','activity'])assert.ok(b.components[k]>=0&&b.components[k]<=100,a.slug+' '+k);
  assert.ok(a.score>=0&&a.score<=100);
  if(Number.isInteger(a.previousRank))assert.ok(Math.abs(a.previousRank-a.rank)<=max,a.slug);
  assert.ok(b.editorial.reviewedAt&&b.recentStreams.to,a.slug);
  for(const s of b.activity.signals)assert.ok(s.date&&s.points>0,a.slug);
 }
 assert.equal(data.meta.rankingMethod.version,2);
});

test('daily editions react to one new reading and ignore earlier scores',()=>{
 const flat=[15,16,17,18,19,20,21].map(d=>snap('2026-11-'+d,{a:100000+d,b:100000+d}));
 const inputs={editorial:{a:{score:70,reviewedAt:'2026-11-01'},b:{score:70,reviewedAt:'2026-11-01'}},activity:{},scoreHistory:{'2026-11-21':{a:99,b:1}}};
 const artists=[{slug:'a',previousRank:1},{slug:'b',previousRank:2}];
 const res=T.score(artists,{...inputs,history:[...flat,snap('2026-11-22',{a:100000,b:135000})]},'2026-11-22');
 assert.deepEqual(res.rows.map(r=>r.a.slug),['b','a'],'a one-day jump changes the order the same day');
 const b=res.rows[0];assert.equal(b.mom.basis,'prior-days');assert.ok(b.mom.score>99);
 assert.equal(b.smoothed,b.raw,'no averaging with earlier editions');assert.equal(b.smoothedEditions,1);
});

test('an edition is scheduled every day and tested before it is published',()=>{
 const yml=require('node:fs').readFileSync('.github/workflows/data-engine.yml','utf8');
 assert.deepEqual(yml.match(/- cron: "[^"]+"/g),['- cron: "0 5 * * *"']);
 assert.match(yml,/JOB=edition; DRY=false; TRIGGER=schedule/);assert.ok(!/weekly/i.test(yml));
 assert.ok(yml.indexOf('npm run refresh:data')<yml.indexOf('- name: Test before publishing\n')||yml.includes('\r\n'));
 assert.ok(yml.lastIndexOf('run: npm test')<yml.indexOf('Daily edition $(date'));
});

test('the Sunday brief compares with an edition about a week old, not yesterday',()=>{
 const {weekAgo}=require('../lib/weekly-brief.cjs'),editions={'2026-12-10':{},'2026-12-17':{x:[4,1]},'2026-12-23':{x:[1,1]}};
 assert.equal(weekAgo('2026-12-24T06:00:00Z',editions).date,'2026-12-17');
 assert.equal(weekAgo('2026-10-01',editions),null);
});

test('momentum from an old reading fades to neutral',()=>{
 assert.deepEqual([0,3,10,30].map(d=>T.momentumFreshness(d)),[1,1,0,0]);
 assert.ok(Math.abs(T.momentumFreshness(5)-5/7)<1e-9);assert.equal(T.momentumFreshness(null),0);
 const history=[9,10,11,12].map(d=>snap('2026-12-'+String(d).padStart(2,'0'),{a:1e5+d})).concat(snap('2026-12-14',{a:2e5}));
 const inputs={history,editorial:{a:{score:70,reviewedAt:'2026-12-01'}},activity:{}},at=d=>T.score([{slug:'a',previousRank:1}],inputs,d).rows[0].mom;
 assert.equal(at('2026-12-15').score,100);assert.equal(at('2026-12-24').score,50);
 assert.equal(at('2026-12-24').unfadedScore,100,'the original signal stays visible');
});

test('the Current 50 page ships a small artist list instead of the embedded chart database',()=>{
 const fs=require('node:fs'),html=fs.readFileSync('current.html','utf8');
 const local=[...html.matchAll(/<script\b[^>]*\bsrc="\/?([^"]+\.js)"/g)].map(m=>m[1]).filter(f=>fs.existsSync(f));
 assert.ok(local.includes('assets/current-artists.js')&&!local.some(f=>/streaming-snapshot|refresh-2026|inline-0[3-9]/.test(f)));
 const total=local.reduce((n,f)=>n+fs.statSync(f).size,0);assert.ok(total<350000,`${total} bytes of page scripts`);
 const c={window:{}};require('node:vm').runInNewContext(fs.readFileSync('assets/current-artists.js','utf8'),c);
 assert.deepEqual([...c.window.AFRI_CURRENT_ARTISTS].map(a=>a.slug),data.artists.map(a=>a.slug));
});
