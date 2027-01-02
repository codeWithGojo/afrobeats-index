// One supported refresh pipeline for artist totals, albums, releases and TurnTable.
const {execFileSync}=require('node:child_process');
const fs=require('node:fs');
const root=require('node:path').resolve(__dirname,'..');
const python=process.env.PYTHON||(process.platform==='win32'?'python':'python3');
const published=JSON.parse(fs.readFileSync(root+'/data/current.json','utf8'));
const archive=JSON.parse(fs.readFileSync(root+'/data/current-editions.json','utf8'));
archive[published.asOf.slice(0,10)]=Object.fromEntries(published.artists.map(a=>[a.slug,[a.rank,a.score]]));
fs.writeFileSync(root+'/data/current-editions.json',JSON.stringify(archive)+'\n');
for(const script of ['scripts/research/refresh-turntable.py','scripts/research/audit-2026-releases.py','scripts/research/refresh-release-identities.py','scripts/research/compile-2026-releases.py'])execFileSync(python,[script],{cwd:root,stdio:'inherit'});
// Specialist category charts are useful context, but a transient publisher timeout
// must not discard the refreshed core edition. Keep the previous snapshot and date it honestly.
try{execFileSync(python,['-I','scripts/research/refresh-turntable-categories.py'],{cwd:root,stdio:'inherit'});}catch(error){console.warn('TurnTable category charts retained last-good data:',error.message);}
try{execFileSync(python,['-I','scripts/research/artist-bios.py'],{cwd:root,stdio:'inherit'});}catch(error){console.warn('Artist biography evidence retained last-good data:',error.message);}
// Current 100 extension candidates. A failed collection keeps last week's candidates.
try{execFileSync(python,['-I','scripts/research/collect-extension.py'],{cwd:root,stdio:'inherit'});}catch(error){console.warn('Extension candidates retained last-good data:',error.message);}
// Breakout song plays. A failed read keeps the last good count and its date.
try{execFileSync(process.execPath,['scripts/refresh-breakout.cjs'],{cwd:root,stdio:'inherit'});}catch(error){console.warn('Breakout songs retained last-good data:',error.message);}
const checked=JSON.parse(fs.readFileSync(root+'/data/releases-2026-sources.json','utf8')).checked_at;
const dateKey=value=>new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Lagos',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(value));
if(dateKey(published.asOf)!==dateKey(checked))fs.writeFileSync(root+'/data/previous-ranking.json',JSON.stringify({asOf:published.asOf,artists:published.artists.map(({slug,name,rank,score,scoreBreakdown})=>({slug,name,rank,score,scoreBreakdown}))},null,2)+'\n');
execFileSync(process.execPath,['scripts/finalize-refresh.cjs'],{cwd:root,stdio:'inherit'});
execFileSync(process.execPath,['scripts/build.cjs'],{cwd:root,stdio:'inherit'});
// The build exports the refreshed certification ledger into current.json. Refresh
// the edition metadata once more from that generated snapshot, then render it.
execFileSync(process.execPath,['scripts/finalize-refresh.cjs'],{cwd:root,stdio:'inherit'});
execFileSync(process.execPath,['scripts/build.cjs'],{cwd:root,stdio:'inherit'});
