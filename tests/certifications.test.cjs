const {test}=require('node:test'),assert=require('node:assert/strict'),cert=require('../certifications.js'),presentation=require('../artist-presentation.js'),data=require('../data/current.json');
const entry=(tier,multiplier,title=tier)=>({tier,multiplier,title,format:'song',market:'Nigeria',authority:'TurnTable Charts',sourceUrl:'https://www.turntablecharts.com/certification',certificationDate:'2026-02-06'});
test('tiers and multiples sort highest first without mutating the ledger',()=>{const rows=[entry('Gold',1),entry('Platinum',1),entry('Multi-Platinum',2),entry('Multi-Platinum',5),entry('Diamond',1)];const before=JSON.stringify(rows);assert.deepEqual(cert.order(rows).map(cert.label),['DIAMOND','5x PLATINUM','2x PLATINUM','PLATINUM','GOLD']);assert.equal(JSON.stringify(rows),before);});
test('multi platinum graphics show up to five discs, then the exact remainder',()=>{for(const n of [2,5,8]){const html=cert.graphic(entry('Multi-Platinum',n));assert.equal((html.match(/class="cert-vinyl"/g)||[]).length,Math.min(n,5));assert.equal(html.includes('+3'),n===8);}assert.ok(cert.graphic(entry('Diamond',1)).includes('cert-gem'));assert.ok(cert.graphic(entry('Gold',1)).includes('cert-art-gold'));});
test('date is on one text line and source precision is retained',()=>{const html=cert.card(entry('Gold',1));assert.ok(html.includes('TurnTable · 6 Feb 2026'));assert.equal(cert.date('2026'),'2026');assert.equal(cert.date(null),'Date not recorded');assert.equal(cert.date('2026-02'),'Feb 2026');});
test('every published certification and source link survives the presentation',()=>{for(const [slug,records]of Object.entries(data.certifications)){const before=JSON.stringify(records),html=presentation.certifications({name:slug},records);assert.equal((html.match(/data-certification /g)||[]).length,records.length);for(const c of records)assert.ok(html.includes(c.sourceUrl.replace(/&/g,'&amp;')));assert.equal(JSON.stringify(records),before);}});
test('RIAA records are dated, unique, link to a search and never credit a different artist',()=>{
  const rows=Object.entries(data.certifications).flatMap(([slug,records])=>records.filter(r=>r.authority==='RIAA').map(r=>({slug,...r})));
  assert.ok(rows.length>=50);const seen=new Set();
  for(const r of rows){const key=[r.slug,r.format,r.title.toLowerCase()].join('|');assert.ok(!seen.has(key),key);seen.add(key);assert.match(r.certificationDate||'',/^\d{4}-\d{2}-\d{2}$/,key);assert.match(r.sourceUrl,/^https:\/\/www\.riaa\.com\//);assert.ok(!/yaweh/i.test(r.creditedArtist||''));}
  assert.equal(rows.find(r=>r.slug==='wizkid'&&/^Essence/.test(r.title)).multiplier,5);
  assert.ok(!rows.some(r=>['Bubalu','Dai Dai','Santa'].includes(r.title)),'Latin awards use a different scale');
});
test('Music Canada records are dated, unique and show the highest level',()=>{
  const rows=Object.entries(data.certifications).flatMap(([slug,records])=>records.filter(r=>r.authority==='Music Canada').map(r=>({slug,...r})));
  assert.ok(rows.length>=70);const seen=new Set();
  for(const r of rows){const key=[r.slug,r.format,r.title.replace(/\(.*?\)/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'')].join('|');assert.ok(!seen.has(key),key);seen.add(key);assert.match(r.certificationDate||'',/^\d{4}-\d{2}-\d{2}$/,key);assert.match(r.sourceUrl,/^https:\/\/musiccanada\.com\//);assert.ok(!/yaweh/i.test(r.creditedArtist||''));}
  const at=(slug,re)=>{const r=rows.find(r=>r.slug===slug&&re.test(r.title));return [r.tier,r.multiplier];};
  assert.deepEqual(at('rema',/^Calm Down/),['Diamond',1]);assert.deepEqual(at('rema',/^Rave/),['Platinum',1]);assert.deepEqual(at('burna-boy',/^Last Last/),['Multi-Platinum',4]);
});
