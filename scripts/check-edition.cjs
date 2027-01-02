// The publishing gate: is this edition complete and safe to put live?
// It checks the data and the built pages only, never which artist happens to lead. The full test suite
// also runs on every edition and reports failures, but a test about code must not freeze the charts.
const fs=require('node:fs'),path=require('node:path');
function checkEdition({current,previous,charts,boards,pages,now=Date.now(),maxAgeHours=36}){
 const problems=[],fell=[],need=(ok,message)=>{if(!ok)problems.push(message);};
 const artists=current?.artists||[];
 need(artists.length===50,`Current 50 has ${artists.length} artists`);
 need([...artists].map(a=>a.rank).sort((a,b)=>a-b).every((r,i)=>r===i+1),'Current 50 ranks are not 1 to 50');
 need(new Set(artists.map(a=>a.slug)).size===artists.length,'Current 50 repeats an artist');
 const age=(now-Date.parse(current?.asOf))/36e5;
 need(age>-1&&age<=maxAgeHours,`Edition date ${current?.asOf} is not from this run`);
 const before=new Map((previous?.artists||[]).map(a=>[a.slug,a]));
 for(const a of artists){
  need(Number.isFinite(a.score)&&a.score>=0&&a.score<=100,`${a.slug}: score ${a.score}`);
  need(a.dailySpotifyStreams>0&&a.totalSpotifyStreams>a.dailySpotifyStreams,`${a.slug}: stream counts ${a.dailySpotifyStreams} / ${a.totalSpotifyStreams}`);
  const old=before.get(a.slug);
  // Catalogues do shrink when releases are pulled, so one moderate fall is a note. Several at once, or a halving, is a bad read.
  if(old?.totalSpotifyStreams&&a.totalSpotifyStreams<old.totalSpotifyStreams*.95){fell.push(`${a.slug}: lifetime streams fell from ${old.totalSpotifyStreams} to ${a.totalSpotifyStreams}`);need(a.totalSpotifyStreams>=old.totalSpotifyStreams*.5,fell.at(-1));}
 }
 need(fell.length<3,`${fell.length} artists lost lifetime streams at once`);if(fell.length)console.log('Note: '+fell.join('; '));
 for(const [name,chart] of Object.entries(charts||{})){
  need(chart?.rows?.length===100&&chart.rows.every((r,i)=>r[0]===i+1&&r[1]),`${name} is not a complete Top 100`);
  need(Date.parse(chart?.weekEnd)>=Date.parse(chart?.weekStart),`${name} has no valid chart week`);
 }
 const ranked=boards?.hot?.rows||[];
 need(ranked.every((r,i)=>r.rank===i+1&&Number.isFinite(r.score)),'Current 100 ranks are not in order');
 need(ranked.length>=50,`Current 100 has only ${ranked.length} artists`);
 for(const [file,html] of Object.entries(pages||{})){
  need(html&&html.length>5000,`${file} is missing or empty`);
  const text=String(html||'').replace(/<(script|style)[\s\S]*?<\/\1>/g,'').replace(/<[^>]+>/g,' ');
  need(!/\bNaN\b|\bundefined\b|\[object Object\]/.test(text),`${file} shows a broken value`);
 }
 return problems;
}
module.exports={checkEdition};
if(require.main===module){
 const root=path.resolve(__dirname,'..'),read=f=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));
 let previous=null;try{previous=JSON.parse(require('node:child_process').execFileSync('git',['show','HEAD:data/current.json'],{cwd:root,maxBuffer:1<<28,stdio:['ignore','pipe','ignore']}));}catch{}
 const pages=Object.fromEntries(['index.html','current.html','current-100.html','heat.html','breakout-songs.html','all-time.html','top100.html'].map(f=>[f,fs.existsSync(path.join(root,f))?fs.readFileSync(path.join(root,f),'utf8'):null]));
 const problems=checkEdition({current:read('data/current.json'),previous,charts:{'Nigeria Top 100':read('data/nigeria-top100.json'),'Nigeria Top 100 albums':read('data/nigeria-albums-top100.json')},boards:read('data/boards.json'),pages});
 for(const p of problems)console.log(process.env.GITHUB_ACTIONS?'::error::'+p:'✗ '+p);
 if(problems.length){console.error(`Edition held: ${problems.length} problem${problems.length===1?'':'s'}. The published edition stays live.`);process.exit(1);}
 console.log('Edition is complete and safe to publish.');
}
