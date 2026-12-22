const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {history,timeline,missingWeeks}=require('../lib/artist-editions.cjs');
const limits=require('../lib/rate-limit.cjs');
const artist={slug:'x',name:'A & B',rank:4,score:80},edition={asOf:'2026-10-05T09:00:00Z'};
const editions={'2026-09-07':{x:[7,91.9]},'2026-09-14':{x:[5,92]},'2026-09-28':{x:[6,90]}};
const response=()=>({code:200,headers:{},setHeader(k,v){this.headers[k]=v;},status(c){this.code=c;return this;},json(b){this.body=b;return this;},end(){return this;}});

test('rank history never bridges a week without a saved edition',()=>{
  assert.deepEqual(missingWeeks('2026-09-14','2026-09-28'),['2026-09-21']);
  assert.deepEqual(missingWeeks('2026-10-19','2026-11-09'),['2026-10-26','2026-11-02']);
  assert.deepEqual(missingWeeks('2026-09-07','2026-09-14'),[]);
  const rows=timeline(artist,edition,editions);
  assert.deepEqual(rows.map(r=>r.movement.text),['No previous edition','Up 2','Not comparable after a gap','Up 2']);
  const html=history(artist,edition,editions);
  assert.equal((html.match(/<line /g)||[]).length,2,'one line per pair of consecutive editions, none across the gap');
  assert.equal((html.match(/class="rank-gap"/g)||[]).length,1);
  assert.match(html,/No saved edition for the week of 21 September 2026/);
  assert.match(html,/A &amp; B/);
  assert.match(html,/Peak rank<\/span><strong>#4/);
});
test('an edition that leaves the artist out is not reported as a missing edition',()=>{
  const rows=timeline(artist,edition,{...editions,'2026-09-14':{}});
  assert.equal(rows[1].movement.text,'Not in the Current 50');assert.equal(rows[1].rank,null);assert.deepEqual(rows[1].missing,[]);
  const html=history(artist,edition,{'2026-09-21':{x:[6,90]},'2026-09-28':{}});
  assert.match(html,/Unlisted/);assert.ok(!html.includes('<line '));
});
test('every plotted rank stays inside the chart for all current artists',()=>{
  const data=require('../data/current.json');
  for(const a of data.artists){
    const html=history(a,data);
    for(const [,left,top] of html.matchAll(/class="rank-point[^>]*left:([-\d.]+)%;top:([-\d.]+)%/g))assert.ok(+left>=0&&+left<=100&&+top>=0&&+top<=100,a.slug);
    assert.ok(!/NaN|undefined|Infinity/.test(html),a.slug);
  }
});
test('the daily job tests exactly the files it publishes',()=>{
  const yml=fs.readFileSync('.github/workflows/data-engine.yml','utf8'),at=s=>{const i=yml.indexOf(s);assert.ok(i>0,s);return i;};
  assert.ok(at('collect-daily-readings.py')<at('git restore -- .'));
  assert.ok(at('git restore -- .')<at('Test before publishing nightly readings'));
  const kept=[...yml.match(/git restore -- \..*/)[0].matchAll(/':!([^']+)'/g)].map(m=>m[1]).sort();
  const published=yml.match(/git add (data\/stream-history\.json.*)/)[1].trim().split(/\s+/).filter(f=>f!=='data/data-health.json').sort();
  assert.deepEqual(kept,published);
  assert.ok(!yml.includes('compile-2026-releases.py'),'the daily job must not rebuild one derived table and leave its partner stale');
});
test('public endpoints answer 429 after the limit and recover in the next window',()=>{
  limits.reset();const req={headers:{'x-real-ip':'192.0.2.1'}},rule={max:2,windowMs:1000};
  assert.ok(limits.allow(req,response(),'t',rule,0));assert.ok(limits.allow(req,response(),'t',rule,10));
  const res=response();assert.equal(limits.allow(req,res,'t',rule,20),false);assert.equal(res.code,429);assert.equal(res.headers['Retry-After'],'1');
  assert.ok(limits.allow({headers:{'x-real-ip':'192.0.2.2'}},response(),'t',rule,20),'other visitors are unaffected');
  assert.ok(limits.allow(req,response(),'t',rule,1000));limits.reset();
});
test('sponsor inquiries, the waitlist and the Last.fm proxy are limited',async()=>{
  const call=async(service,query,body)=>{const res=response();await require('../lib/product-'+service+'.cjs')({method:body?'POST':'GET',headers:{'x-real-ip':'192.0.2.9'},query,body},res);return res.code;};
  const key=process.env.LASTFM_API_KEY;process.env.LASTFM_API_KEY='test';
  try{
    for(const [service,query,body,max] of [['sponsors',{action:'inquiry'},{},5],['stats',{action:'waitlist'},{},5],['stats',{action:'lastfm',user:'!'},null,60]]){
      limits.reset();for(let i=0;i<max;i++)assert.equal(await call(service,query,body),400);
      assert.equal(await call(service,query,body),429);
    }
  }finally{if(key===undefined)delete process.env.LASTFM_API_KEY;else process.env.LASTFM_API_KEY=key;limits.reset();}
});
test('the Spotify refresh token never reaches localStorage and old copies are removed',async()=>{
  const storage=init=>{const m=new Map(Object.entries(init));return {m,getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};};
  const local=storage({afri_stats_refresh:'old'}),session=storage({afri_stats_verifier:'v',afri_stats_state:'s'}),window={AFRI_MUSIC_CONFIG:{spotifyClientId:'id'}};
  const context={window,localStorage:local,sessionStorage:session,location:{origin:'https://example.test'},URLSearchParams,URL,TextEncoder,Uint8Array,btoa,crypto,Date,Error,fetch:async()=>({ok:true,json:async()=>({access_token:'a',refresh_token:'new',expires_in:3600})})};
  context.globalThis=context;vm.runInNewContext(fs.readFileSync('stats-providers.js','utf8'),context);
  assert.equal(local.getItem('afri_stats_refresh'),null);
  const providers=Object.values(window).find(v=>v?.spotify)||Object.values(window).flatMap(v=>v&&typeof v==='object'?Object.values(v):[]).find(v=>v?.spotify);
  await providers.spotify.finish('code','s');
  assert.equal(session.getItem('afri_stats_refresh'),'new');assert.equal(local.m.size,0);
});
test('security headers cover every page while the chart widget stays embeddable',()=>{
  const rules=require('../vercel.json').headers,csp=rules.find(r=>r.headers.some(h=>h.key==='Content-Security-Policy'));
  const matches=path=>new RegExp('^'+csp.source+'$').test(path);
  assert.ok(matches('/')&&matches('/current/wizkid')&&matches('/api/rankings'));assert.ok(!matches('/api/widget'));
  assert.ok(rules[0].source==='/(.*)'&&rules[0].headers.some(h=>h.key==='X-Content-Type-Options'));
});
test('the Lite mode suggestion waits for first-visit onboarding to close',()=>{
  assert.match(fs.readFileSync('onboarding.js','utf8'),/afri:onboarding-closed/);
  assert.match(fs.readFileSync('afri-ui.js','utf8'),/if\(onboarding\)addEventListener\('afri:onboarding-closed',suggest,\{once:true\}\);else suggest\(\);/);
});
