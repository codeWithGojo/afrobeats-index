const test=require('node:test'),assert=require('node:assert/strict'),H=require('../hot-model.js'),{checkEdition}=require('../scripts/check-edition.cjs');
const asOf='2027-01-01',day=n=>new Date(Date.parse(asOf)-n*864e5).toISOString().slice(0,10);
const hist=(slug,rows)=>rows.map(([n,v],i)=>({capturedAt:day(n),artists:{[slug]:{dailySpotifyStreams:v,totalSpotifyStreams:1e8+i,sourceDate:day(n)}}}));
test('Current 100 is one scale, repeatable, and holds stale readings',()=>{
 const history=[...hist('big',[[1,4e6],[20,4e6]]),...hist('small',[[1,2e5],[20,2e5]]),...hist('old',[[60,9e6]])],pool=['small','big','old'].map(slug=>({slug,name:slug}));
 const a=H.rank({pool,history,asOf}),b=H.rank({pool,history,asOf});
 assert.deepEqual(a.rows.map(r=>r.slug),['big','small']);assert.deepEqual(a,b);assert.equal(a.held[0].slug,'old');
 assert.ok(a.rows.every(r=>r.likely[0]<=r.rank&&r.likely[1]>=r.rank));
});
test('an artist without a baseline gets neutral momentum',()=>{const r=H.rank({pool:[{slug:'n',name:'n'}],history:hist('n',[[1,5e5]]),asOf}).rows[0];assert.equal(r.components.momentum,50);assert.equal(r.momentum.ratio,null);});
test('the publishing gate stops incomplete editions',()=>{assert.ok(checkEdition({current:{artists:[]},charts:{},boards:{},pages:{}}).length>0);});
