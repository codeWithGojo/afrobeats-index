// Extends the editorial All-Time list to 100 placements. Run after changing data/awards-history.json,
// then npm run build. Editor marks are kept in `mark`. One rule places everybody: the higher of the
// editors' mark and the evidence score, because missing records can hide an achievement but not invent one. Safe to run again.
const fs=require('node:fs');
const E=require('../alltime-evidence.js');
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const esc=v=>String(v??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const file=read('data/awards-history.json'),all=read('data/all-time.json'),current=new Map(read('data/current.json').artists.map(a=>[a.slug,a]));
const songs=new Map(read('data/breakout-songs.json').artists.map(a=>[a.slug,a]));
const editors=all.artists.filter(a=>a.basis!=='evidence'),marks=Object.fromEntries(editors.map(a=>[a.slug,a.mark??a.score]));
const grouped=new Set(['bracket','olu-maintain','skales']),listed=new Set(editors.map(a=>a.slug));
const result=E.score(file,marks),bySlug=new Map(file.artists.map(a=>[a.slug,a]));
const COUNTRY={ayra:'Nigeria'},codes={NG:'Nigeria',GH:'Ghana',ZA:'South Africa',TZ:'Tanzania',KE:'Kenya',UG:'Uganda',GB:'UK',US:'US',FR:'France',BJ:'Benin',CM:'Cameroon',SZ:'Eswatini'};
// Artists whose Wikidata citizenship misses or muddles the scene they belong to.
Object.assign(COUNTRY,{asa:'Nigeria / France','banky-w':'Nigeria / US',amaarae:'Ghana / US',lojay:'Nigeria',fave:'Nigeria','maleek-berry':'Nigeria / UK','seyi-shay':'Nigeria / UK','naira-marley':'Nigeria / UK','ayra-starr':'Nigeria / Benin','angelique-kidjo':'Benin / France',moliy:'Ghana / US',libianca:'Cameroon / US'});
const country=a=>COUNTRY[a.slug]||a.countryCodes.map(c=>codes[c]).filter(Boolean).join(' / ')||'Nigeria';
const open=E.SIZE-new Set(editors.filter(a=>a.rank<=3).map(a=>a.slug)).size-editors.filter(a=>a.rank>3).length;
const entrants=result.rows.filter(r=>!listed.has(r.slug)&&!grouped.has(r.slug)).sort((a,b)=>b.exact-a.exact).slice(0,open).map(r=>{
  const a=bySlug.get(r.slug),top=a.topWins[0],now=current.get(r.slug),local=`artists/${r.slug}.jpg`,song=songs.get(r.slug);
  return {name:r.name,slug:r.slug,anchor:'legend-'+r.slug,score:r.score,image:fs.existsSync(local)?'/'+local:null,basis:'evidence',
    blurb:`${r.wins?`${r.wins} award ${r.wins===1?'win':'wins'} from ${r.nominations} nominations.`:r.nominations?`${r.nominations} award nominations on record.`:'A long career with few documented awards.'}${song?` Broke through with ${song.song}.`:''}`,
    kicker:top?`${top[0]} winner`:'On the record',country:now?.country||country(a),era:a.died?`${a.activeFrom}–${a.died}`:`${a.activeFrom}–now`,exact:r.exact};
});
const big=editors.filter(a=>a.rank===1),group=editors.find(a=>a.name.includes(' · ')),evidenceOf=new Map(result.rows.map(r=>[r.slug,r])),middle=[...editors.filter(a=>a!==group&&!big.includes(a)).map(a=>{const mark=marks[a.slug],x=evidenceOf.get(a.slug);return x&&x.exact>mark?{...a,mark,score:x.score,exact:x.exact}:{...a,mark,score:mark,exact:mark};}),...entrants].sort((a,b)=>b.exact-a.exact);
const artists=[...big,...middle.map(({exact,...a},i)=>({...a,rank:i+4})),{...group,rank:E.SIZE}];
if(artists.length!==E.SIZE||new Set(artists.map(a=>a.slug)).size!==E.SIZE)throw Error(`All-Time has ${artists.length} placements`);
all.artists=artists;all.evidence={checkedAt:file.checkedAt,parts:E.PARTS,...result.fit};
fs.writeFileSync('data/all-time.json',JSON.stringify(all,null,2)+'\n');

// Page rows. Editor rows keep their own markup; only the position number and the awards line change.
const source=fs.readFileSync('templates/app.html','utf8'),eol=source.includes('\r\n')?'\r\n':'\n';let html=source.replaceAll('\r\n','\n');const from=html.indexOf('<!-- ALL-TIME -->'),to=html.indexOf('<details class="portrait-credits">',from);
let part=html.slice(from,to);const first=part.indexOf('    <div class="flex items-center gap-3 sm:gap-5 py-4'),lastRow=part.lastIndexOf('    <div class="flex items-center gap-3 sm:gap-5 py-4'),end=part.indexOf('\n    </div>\n',lastRow)+'\n    </div>\n'.length;
const old=new Map(part.slice(first,end).split(/(?=    <div class="flex items-center gap-3 sm:gap-5 py-4)/).map(r=>[r.match(/id="legend-([^"]+)"/)[1],r]));
const line=slug=>{const a=bySlug.get(slug);if(!a)return '';const w=E.wins(a),n=E.nominations(a);return n?`<p class="alltime-awards">${w} award ${w===1?'win':'wins'} · ${n} ${n===1?'nomination':'nominations'} on record</p>`:'';};
const initials=n=>n.split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase();
const fresh=a=>`    <div class="flex items-center gap-3 sm:gap-5 py-4 border-b border-gray-100" id="legend-${a.slug}">
      <span class="serif text-2xl sm:text-3xl text-black w-10 sm:w-12 shrink-0 text-right">0</span>
      <div class="w-14 h-14 sm:w-16 sm:h-16 rounded overflow-hidden shrink-0 bg-gray-100 flex items-center justify-center text-lg font-bold text-gray-400">${a.image?`<img src="${a.image}" alt="${esc(a.name)}" width="64" height="64" loading="lazy" decoding="async" class="w-full h-full object-cover">`:`<span aria-hidden="true">${esc(initials(a.name))}</span>`}</div>
      <div class="flex-1 min-w-0">
        <p class="text-[10px] tracking-wider uppercase text-[#0047ff] font-medium">${esc(a.kicker)}</p>
        <h3 class="font-semibold text-lg sm:text-xl leading-tight">${esc(a.name)}</h3>
        <p class="text-sm text-gray-500 mt-0.5">${esc(a.blurb)}</p>
        <div class="flex flex-wrap gap-1.5 mt-2"><span class="text-[10px] border border-gray-300 rounded-full px-2 py-0.5 text-gray-600">EVIDENCE SCORE</span></div>
      </div>
      <div class="hidden sm:flex flex-col items-end shrink-0 w-28">
        <p class="text-xs text-gray-500 text-right">${esc(a.country)}</p>
        <p class="text-xs text-gray-400">${esc(a.era)}</p>
        <p class="serif text-xl mt-1">${a.score.toFixed(1)}</p>
        <div class="w-full h-1 bg-gray-200 rounded mt-1"><div class="h-full bg-[#0047ff] rounded" style="width:${Math.round(a.score)}%"></div></div>
      </div>
    </div>
`;
const rows=artists.slice(3).map(a=>{
  let r=a.basis==='evidence'?fresh(a):old.get(a.slug);if(!r)throw Error('No row for '+a.slug);
  r=r.replace(/\n{2,}$/,'\n').replace(/\s*<p class="alltime-awards">[^<]*<\/p>/g,'');
  if(a!==artists.at(-1))r=r.replace(/(<span class="serif text-2xl[^>]*>)[^<]*(<\/span>)/,`$1${a.rank}$2`);
  else r=r.replace(/T-50|T-100/g,'T-100').replace('Shared #50','Shared #100');
  if(a.mark!=null)r=r.replace(/(<p class="serif text-xl mt-1">)[^<]*(<\/p>)(?:<p class="alltime-mark">[^<]*<\/p>)?/,`$1${a.score.toFixed(1)}$2${a.score>a.mark?`<p class="alltime-mark">Editors: ${a.mark.toFixed(1)}</p>`:''}`).replace(/style="width:\d+%"/,`style="width:${Math.round(a.score)}%"`);
  return a.basis==='evidence'?r:r.replace(/(<h3[\s\S]*?<\/h3>(?:<p class="alltime-score-note">[^<]*<\/p>)?\n\s*<p class="text-sm[^>]*>[^<]*<\/p>)/,`$1${line(a.slug)}`);
}).join('\n');
const fit=result.fit,names=artists.reduce((n,a)=>n+a.name.split(' · ').length,0);
part=part.slice(0,first)+rows+part.slice(end);
part=part.replace(/All-Time (?:50|\d+ artists[^<]*)/,`All-Time ${names} artists · ${E.SIZE} placements`);
part=part.replace(/\s*<details class="alltime-method">[\s\S]*?<\/details>/,'').replace(/(<strong>No streams\.<\/strong><\/p>)/,`$1
      <details class="alltime-method"><summary>How placements are decided</summary><p>Every artist has an evidence score: awards ${PCT(E.PARTS.awards)}, international reach ${PCT(E.PARTS.reach)} and career length ${PCT(E.PARTS.years)}. Bigger awards count more, a nomination counts a quarter of a win, and repeat wins from one ceremony count for less each time. Reach is the number of Wikipedia languages that cover the artist.</p><p>Editors also marked the original ${editors.length} placements on the nine factors above. An artist is placed on whichever is higher, the editors’ mark or the evidence score. Missing records can hide an achievement, so thin evidence never lowers a mark. Where evidence lifted an artist, the editors’ mark is shown under the score.</p><p>We set the evidence score to the editors’ scale using the ${fit.sample} artists they marked. It is a guide, not a verdict: on those artists it lands about ${Math.round(fit.typicalMiss)} points from the editors’ mark on average, so artists a few points apart are close to level. Older careers can be underrated because early awards are poorly documented.</p><p>Award counts come from Wikipedia award tables, checked ${new Date(file.checkedAt).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})}. Featured and group credits count. Some records will be missing.</p></details>`);
fs.writeFileSync('templates/app.html',(html.slice(0,from)+part+html.slice(to)).replaceAll('\n',eol));
function PCT(x){return Math.round(x*100)+'%';}
console.log(`All-Time · ${artists.length} placements, ${entrants.length} on evidence · correlation ${fit.correlation.toFixed(2)}, typical miss ${fit.typicalMiss.toFixed(1)} · Omah Lay #${artists.find(a=>a.slug==='omah-lay').rank}`);
