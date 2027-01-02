// Reads each artist's public Spotify ledger and reads the plays of their breakout song.
// A page that fails keeps its last good reading and date. No page means no count, never an estimate.
const fs=require('node:fs');
const OUT='data/breakout-streams.json',UA={'User-Agent':'AfriIndex source audit/1.0'};
const norm=s=>String(s).normalize('NFKD').replace(/[\u0300-\u036f\u200b]/g,'').replace(/[’‘']/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const unescape=s=>s.replace(/&#39;/g,"'").replace(/&quot;/g,'"').replace(/&amp;/g,'&');
function parse(html){
  const date=(html.match(/Last updated:\s*(\d{4})\/(\d\d)\/(\d\d)/)||[]).slice(1).join('-')||null;
  const songs=[...html.matchAll(/<tr><td class="text"><div>(\* )?<a href="https:\/\/open\.spotify\.com\/track\/([A-Za-z0-9]{22})"[^>]*>([^<]+)<\/a><\/div><\/td><td>([\d,]+)<\/td><td>([\d,]*)/g)].map(m=>({featured:!!m[1],id:m[2],title:unescape(m[3]),streams:+m[4].replace(/,/g,''),daily:m[5]?+m[5].replace(/,/g,''):null}));
  return {date,songs};
}
// One recording per song: the original. Remixes, edits and live takes are never added to it.
// If the ledger only lists an altered version, that one is used and labelled.
const ALTERED=/remix|\bedit\b|version|sped|slowed|\bmix\b|\blive\b|acoustic|instrumental/i;
function pick(songs,{match,song='',ownOnly=false}){
  const re=new RegExp(match),named=ALTERED.test(song);
  const found=songs.filter(s=>re.test(norm(s.title))&&!(ownOnly&&s.featured)&&!/\sx\s/i.test(s.title)).sort((a,b)=>b.streams-a.streams);
  if(!found.length)return null;
  const original=found.find(s=>named||!ALTERED.test(s.title)),main=original||found[0];
  return {song,streams:main.streams,daily:main.daily,trackId:main.id,title:main.title,altered:!original,featured:main.featured};
}
async function get(url){for(let i=0;i<3;i++){try{const r=await fetch(url,{headers:UA,signal:AbortSignal.timeout(25000)});if(r.ok)return await r.text();if(r.status===404)return null;}catch{}await new Promise(r=>setTimeout(r,1500*(i+1)));}return null;}
async function main(){
  const {artists}=JSON.parse(fs.readFileSync('data/breakout-songs.json','utf8')),prior=fs.existsSync(OUT)?JSON.parse(fs.readFileSync(OUT,'utf8')).artists:{},out={},queue=artists.filter(a=>a.spotifyId);let fresh=0;
  await Promise.all([0,1,2,3].map(async()=>{for(let a;(a=queue.shift());){
    const url=`https://kworb.net/spotify/artist/${a.spotifyId}_songs.html`,html=await get(url),page=html&&parse(html),hit=page&&pick(page.songs,a),old=prior[a.slug];
    // A page that loads without the song, when we had it before, is treated as a bad read.
    if(hit&&page.date&&!(old&&old.song===a.song&&hit.streams<old.streams*.5)){out[a.slug]={...hit,date:page.date,source:url};fresh++;}else if(old&&old.song===a.song)out[a.slug]=old;
  }}));
  fs.writeFileSync(OUT,JSON.stringify({checkedAt:new Date().toISOString(),artists:Object.fromEntries(Object.keys(out).sort().map(k=>[k,out[k]]))},null,1)+'\n');
  console.log(`Breakout songs · ${fresh} fresh, ${Object.keys(out).length} with a count, ${artists.length} artists`);
}
module.exports={norm,parse,pick};
if(require.main===module)main().catch(e=>{console.error(e);process.exit(1);});
