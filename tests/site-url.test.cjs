const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {SITE_URL,LEGACY_SITE_URL}=require('../site-url.js');
const OLD='afrobeats-index.vercel.app';
const list=(dir,re)=>fs.existsSync(dir)?fs.readdirSync(dir).filter(f=>re.test(f)).map(f=>path.posix.join(dir,f)):[];
const pages=[...list('.',/\.html$/),...list('touring',/\.html$/)];
// Pages with no address of their own: /offline is a cache fallback, /quiz gets its tags from api/quiz-page, /underground redirects to /watch.
const EXEMPT=new Set(['offline.html','quiz.html','underground.html']);

test('every page has one canonical and it is the page itself on SITE_URL; og:url agrees',()=>{
 for(const f of pages.filter(f=>!EXEMPT.has(f))){
  const h=fs.readFileSync(f,'utf8'),own=SITE_URL+'/'+(f==='index.html'?'':f.replace(/\.html$/,''));
  const canon=[...h.matchAll(/<link rel="canonical" href="([^"]*)"/g)].map(m=>m[1]),og=[...h.matchAll(/property="og:url" content="([^"]*)"/g)].map(m=>m[1]);
  assert.deepEqual(canon,[own],f+' canonical');assert.ok(og.every(u=>u===own)&&og.length<=1,`${f} og:url ${og}`);
 }
});
test('social images, JSON-LD, sitemap and robots use SITE_URL and no page mentions the old address',()=>{
 for(const f of [...pages,'sitemap.xml','robots.txt']){
  const h=fs.readFileSync(f,'utf8');assert.ok(!h.includes(OLD),f+' still has the old address');assert.ok(!h.includes('{{SITE_URL}}'),f+' placeholder');
  for(const m of h.matchAll(/(?:property="og:image"|name="twitter:image") content="([^"]*)"/g))assert.ok(m[1].startsWith(SITE_URL+'/'),`${f} ${m[1]}`);
 }
});
test('the public address is written in site-url.js only; the old one nowhere else',()=>{
 const code=[...list('.',/\.js$/),...list('lib',/\.cjs$/),...list('api',/\.js$/),...list('scripts',/\.c?js$/),...list('edge',/\.ts$/),...list('templates',/\.html$/)];
 const having=s=>code.filter(f=>fs.readFileSync(f,'utf8').includes(s)).sort();
 assert.deepEqual(having(new URL(SITE_URL).host),['edge/weekly-push.ts','site-url.js']);
 assert.deepEqual(having(OLD),['site-url.js']);
 // The push job is deployed alone and cannot import the constant.
 assert.ok(fs.readFileSync('edge/weekly-push.ts','utf8').includes(`const SITE_URL='${SITE_URL}';`));
});
test('pages load site-url.js before the scripts that need it',()=>{
 for(const f of pages){const h=fs.readFileSync(f,'utf8'),at=h.indexOf('<script src="/site-url.js"></script>');
  const first=h.search(/src="\/?(?:share-sheet|reader-model|watch-model|player-card|upcoming-releases|my-index|personal-stats)\.js"/);
  if(first>=0)assert.ok(at>=0&&at<first,f);}
});
test('API writes are accepted from the new and the old address, and refused from others',()=>{
 const {publicOrigin}=require('../lib/product-server.cjs');
 for(const [origin,ok] of [[SITE_URL,true],[LEGACY_SITE_URL,true],[undefined,true],['https://evil.example',false]])assert.equal(publicOrigin({headers:{origin}}),ok,String(origin));
});
test('both payment providers send buyers back to SITE_URL',async()=>{
 const {providers}=require('../lib/payment-providers.cjs'),sent=[];
 const reply=data=>async(url,o)=>{sent.push(JSON.parse(o.body));return {ok:true,json:async()=>data};};
 const order={amount:500000,currency:'NGN',reference:'r',email:'fan@example.com'};
 await providers.paystack.start(order,{PAYSTACK_SECRET_KEY:'x'},reply({status:true,data:{authorization_url:'https://checkout.paystack.com/x'}}));
 await providers.flutterwave.start(order,{FLW_SECRET_KEY:'x'},reply({status:'success',data:{link:'https://checkout.flutterwave.com/x'}}));
 assert.deepEqual([sent[0].callback_url,sent[1].redirect_url],[SITE_URL+'/studio/api',SITE_URL+'/studio/api']);
});
test('server-rendered routes carry their own canonical, og:url and site-url.js',async()=>{
 const run=(handler,query)=>new Promise(done=>{const res={setHeader(){},status(){return this;},send:done};handler({query,headers:{}},res);});
 for(const [file,query,route] of [['../api/view.js',{path:'current/wizkid'},'/current/wizkid'],['../api/view.js',{path:'boards/genre-afropop'},'/boards/genre-afropop'],['../api/quiz-page.js',{artist:'wizkid'},'/quiz/wizkid'],['../api/quiz-page.js',{},'/quiz']]){
  const h=await run(require(file),query);assert.ok(!h.includes(OLD),route);
  assert.ok(h.includes(`<link rel="canonical" href="${SITE_URL}${route}">`),route);assert.ok(h.includes(`property="og:url" content="${SITE_URL}${route}"`),route);
  assert.ok(h.indexOf('src="/site-url.js"')>=0&&h.indexOf('src="/site-url.js"')<h.indexOf('share-sheet.js'),route);
 }
});
test('the old domain redirects every page to SITE_URL for good, but never /api/ (payment webhooks post there)',()=>{
 const [rule]=JSON.parse(fs.readFileSync('vercel.json','utf8')).redirects;
 assert.deepEqual(rule.has,[{type:'host',value:new URL(LEGACY_SITE_URL).host}]);
 assert.equal(rule.destination,SITE_URL+'/$1');assert.equal(rule.permanent,true);
 const re=new RegExp('^'+rule.source+'$');
 for(const p of ['/','/current','/current/wizkid','/account','/sitemap.xml'])assert.equal(p.replace(re,rule.destination),SITE_URL+p);
 for(const p of ['/api/paystack-webhook','/api/flutterwave-webhook','/api/newsletter','/api/card'])assert.ok(!re.test(p),p);
});
