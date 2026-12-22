const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {build}=require('../scripts/build-discographies.cjs'),disc=require('../lib/discography.cjs'),embed=require('../music-embed.js');
const published=JSON.parse(fs.readFileSync('data/discographies.json','utf8')),current=require('../data/current.json');
const album=(o={})=>({artistId:1,artistName:'X',collectionId:10000001,collectionName:'Debut',releaseDate:'2020-01-02T07:00:00Z',trackCount:3,...o});
const make=(albums,known={})=>build({artists:[{slug:'x',name:'X'}],sources:{artists:[{artist_slug:'x',checked_at:'2026-12-21T00:00:00Z',apple_albums:albums}]},catalogue:()=>({appleArtistId:1,identityStatus:'reviewed',tracks:[],...known})}).x;
const view=async path=>{const res={headers:{},code:200,setHeader(k,v){this.headers[k]=v;},status(c){this.code=c;return this;},send(b){this.body=b;return this;}};await require('../api/view.js')({query:{path},headers:{}},res);return res;};

test('artists are matched by provider ID, never by name',()=>{
  const r=make([album(),album({artistId:2,collectionId:10000002,collectionName:'Other person, same name'})]).releases;
  assert.deepEqual(r.map(x=>x.lead).sort(),[false,true]);
  assert.equal(make([album()],{identityStatus:'candidate'}),undefined,'an unreviewed identity publishes nothing');
});
test('releases are deduplicated by ID and only exact clean and explicit twins are folded',()=>{
  const r=make([album(),album(),album({collectionId:10000002}),album({collectionId:10000003,collectionName:'Debut (Deluxe)',trackCount:5}),album({collectionId:10000004,releaseDate:'2022-01-02T07:00:00Z'})]).releases;
  assert.equal(r.length,3);assert.equal(r.find(x=>x.id===10000001).versions,2);assert.equal(r.find(x=>x.id===10000003).kind,'deluxe');
});
test('release types come from the record',()=>{
  const kind=(collectionName,trackCount=10)=>disc.releaseKind({collectionName,trackCount});
  assert.deepEqual([kind('A - Single',1),kind('A - EP',4),kind('A'),kind('Apple Music Live: X'),kind('A (Deluxe Edition)'),kind('Live Your Life')],['single','ep','album','live','deluxe','album']);
});
test('every Current 50 artist has a discography tied to a reviewed Apple ID',()=>{
  for(const a of current.artists){
    const rec=published.artists[a.slug],known=JSON.parse(fs.readFileSync(`data/quiz/catalogues/${a.slug}.json`,'utf8'));
    assert.ok(rec?.releases.some(r=>r.lead),a.slug);assert.equal(String(rec.appleArtistId),String(known.appleArtistId));
    assert.equal(new Set(rec.releases.map(r=>r.id)).size,rec.releases.length,a.slug);
  }
});
test('the section states its source and limits and escapes titles',()=>{
  const rec=make([album({collectionName:'<b>"Hi"'})]),html=disc.section({slug:'x',name:'X'},rec);
  assert.ok(!html.includes('<b>'));assert.match(html,/Releases on Apple Music in Nigeria, checked 21 December 2026/);
  assert.match(disc.section({slug:'x',name:'X'},{...rec,limited:true}),/this list is incomplete/);
  assert.match(disc.section({slug:'x',name:'X'},undefined),/do not hold a verified release catalogue/);
});
test('release pages render, admit partial track lists and reject unknown releases',async()=>{
  const slug=current.artists[0].slug,rec=published.artists[slug],r=rec.releases.find(x=>x.lead&&x.songs&&x.songs.length<x.tracks)||rec.releases.find(x=>x.lead);
  const page=await view(`current/${slug}/${r.id}`);assert.equal(page.code,200);
  assert.match(page.body,/data-music-provider="apple-album"/);assert.match(page.body,/"@type":"MusicAlbum"/);
  if(r.songs?.length<r.tracks)assert.match(page.body,/We hold \d+ of \d+ tracks/);
  for(const bad of ['1','abc','',`${r.id}/x`])assert.equal((await view(`current/${slug}/${bad}`)).code,404,bad);
  const guest=rec.releases.find(x=>!x.lead);if(guest)assert.equal((await view(`current/${slug}/${guest.id}`)).code,404);
  assert.match((await view(`current/${slug}`)).body,/data-discography/);
});
test('album previews use the official embed only',()=>{
  assert.equal(embed.sources({provider:'apple-album',id:'1531532301'}).embed,'https://embed.music.apple.com/ng/album/1531532301');
  assert.equal(embed.sources({provider:'apple-album',id:'1/../x'}),null);
  assert.ok(require('../vercel.json').rewrites.some(r=>r.source==='/current/:artist/:release'));
});
