// Reads each artist's public Spotify ledger and totals the plays of their breakout song.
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
// Versions of one song: original, remixes, edits. Mash-ups are left out. Two entries within 1% of each
// other are the same recording listed twice, so only the larger one counts.
function total(songs,{match,song='',ownOnly=false}){
  const re=new RegExp(match),versions=[];
  for(const s of songs.filter(s=>re.test(norm(s.title))&&!(ownOnly&&s.featured)&&!/\sx\s/i.test(s.title)).sort((a,b)=>b.streams-a.streams))if(!versions.some(v=>s.streams>v.streams*.99))versions.push(s);
  if(!versions.length)return null;
  const original=versions.find(v=>norm(v.title)===norm(song))||versions.find(v=>!/remix|edit|version|sped|slowed|mix\b|live/i.test(v.title))||versions[0];
  return {streams:versions.reduce((n,v)=>n+v.streams,0),daily:versions.some(v=>v.daily!==null)?versions.reduce((n,v)=>n+(v.daily||0),0):null,versions:versions.length,trackId:original.id,title:original.title,mainStreams:original.streams,featured:original.featured};
}
async function get(url){for(let i=0;i<3;i++){try{const r=await fetch(url,{headers:UA,signal:AbortSignal.timeout(25000)});if(r.ok)return await r.text();if(r.status===404)return null;}catch{}await new Promise(r=>setTimeout(r,1500*(i+1)));}return null;}
async function main(){
  const {artists}=JSON.parse(fs.readFileSync('data/breakout-songs.json','utf8')),prior=fs.existsSync(OUT)?JSON.parse(fs.readFileSync(OUT,'utf8')).artists:{},out={},queue=artists.filter(a=>a.spotifyId);let fresh=0;
  await Promise.all([0,1,2,3].map(async()=>{for(let a;(a=queue.shift());){
    const url=`https://kworb.net/spotify/artist/${a.spotifyId}_songs.html`,html=await get(url),page=html&&parse(html),hit=page&&total(page.songs,a),old=prior[a.slug];
    // A page that loads without the song, when we had it before, is treated as a bad read.
    if(hit&&page.date&&!(old&&hit.streams<old.streams*.5)){out[a.slug]={...hit,date:page.date,source:url};fresh++;}else if(old)out[a.slug]=old;
  }}));
  fs.writeFileSync(OUT,JSON.stringify({checkedAt:new Date().toISOString(),artists:Object.fromEntries(Object.keys(out).sort().map(k=>[k,out[k]]))},null,1)+'\n');
  console.log(`Breakout songs · ${fresh} fresh, ${Object.keys(out).length} with a count, ${artists.length} artists`);
}
module.exports={norm,parse,total};
if(require.main===module)main().catch(e=>{console.error(e);process.exit(1);});
