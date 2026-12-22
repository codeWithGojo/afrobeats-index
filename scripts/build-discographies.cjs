// Turns the stored Apple Music album records into data/discographies.json. An artist's records are matched
// by the reviewed Apple artist ID, never by name, and releases are keyed by Apple's collection ID.
const fs=require('node:fs');
const {releaseKind}=require('../lib/discography.cjs');
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const LOOKUP_LIMIT=200;

function build({artists,sources,catalogue}){
  const out={};
  for(const a of artists){
    const packet=sources.artists.find(x=>x.artist_slug===a.slug),known=catalogue(a.slug);
    if(!packet?.apple_albums?.length||known?.identityStatus!=='reviewed')continue;
    const id=String(known.appleArtistId),seenId=new Set(),seenVersion=new Map(),releases=[];
    for(const r of packet.apple_albums){
      if(seenId.has(r.collectionId)||!r.collectionName||!/^\d{4}-\d{2}-\d{2}/.test(r.releaseDate||''))continue;
      seenId.add(r.collectionId);
      const date=r.releaseDate.slice(0,10),lead=String(r.artistId)===id;
      // Apple lists clean and explicit versions as separate records. Fold only exact twins.
      const version=[r.artistId,r.collectionName,date,r.trackCount].join('|');
      if(seenVersion.has(version)){seenVersion.get(version).versions++;continue;}
      const release={id:r.collectionId,title:r.collectionName.replace(/ - (Single|EP)$/,''),by:r.artistName,date,tracks:r.trackCount,kind:releaseKind(r),lead,art:r.artworkUrl100||null,versions:1};
      if(lead){
        const songs=known.tracks.filter(t=>t.collectionId===r.collectionId).sort((x,y)=>x.discNumber-y.discNumber||x.trackNumber-y.trackNumber);
        if(songs.length)release.songs=songs.map(t=>[t.trackNumber,t.trackName,t.trackId,t.discNumber]);
      }
      seenVersion.set(version,release);releases.push(release);
    }
    releases.sort((x,y)=>y.date.localeCompare(x.date)||x.title.localeCompare(y.title));
    out[a.slug]={appleArtistId:known.appleArtistId,checkedAt:packet.checked_at,limited:packet.apple_albums.length>=LOOKUP_LIMIT,releases};
  }
  return out;
}
module.exports={build};
if(require.main===module||process.env.npm_lifecycle_event==='build'){
  const artists=build({artists:read('data/current.json').artists,sources:read('data/releases-2026-sources.json'),catalogue:slug=>{const f=`data/quiz/catalogues/${slug}.json`;return fs.existsSync(f)?read(f):null;}});
  fs.writeFileSync('data/discographies.json',JSON.stringify({source:'Apple Music catalogue (Nigeria storefront)',artists})+'\n');
  console.log(`Discographies · ${Object.keys(artists).length} artists, ${Object.values(artists).reduce((n,a)=>n+a.releases.length,0)} releases.`);
}
