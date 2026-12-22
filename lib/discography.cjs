// Discography section and release pages, rendered from data/discographies.json.
const {escape:e}=require('./shared.cjs');
const {trigger}=require('../music-embed.js');
const day=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
const date=d=>day.format(new Date(d));
const KINDS={album:'Album',deluxe:'Deluxe edition',live:'Live album',ep:'EP',single:'Single'};

// Apple marks singles and EPs in the title. Everything else is an album; wording in the title picks out reissues.
function releaseKind(r){
  const t=r.collectionName;
  if(/ - Single$/.test(t))return 'single';
  if(/ - EP$/.test(t))return 'ep';
  if(/\b(deluxe|expanded|extended|bonus track|anniversary)\b/i.test(t))return 'deluxe';
  if(/\bapple music live\b|\(live\b|\blive (at|from|in)\b/i.test(t))return 'live';
  return r.trackCount===1?'single':'album';
}
const group=r=>!r.lead?'features':r.kind==='single'?'singles':r.kind==='ep'?'eps':'albums';
const label=r=>r.lead?KINDS[r.kind]:`${KINDS[r.kind]} by ${r.by}`;
const count=n=>`${n} ${n===1?'track':'tracks'}`;
const art=(r,size,eager)=>r.art&&/^https:\/\/[a-z0-9-]+\.mzstatic\.com\//.test(r.art)?`<img src="${e(r.art.replace(/\/\d+x\d+bb\./,`/${size*2}x${size*2}bb.`))}" width="${size}" height="${size}" alt="" ${eager?'':'loading="lazy" '}decoding="async">`:`<span class="disc-noart" aria-hidden="true"></span>`;

function section(artist,record){
  if(!record?.releases.length)return `<section class="discography" aria-labelledby="discography-title"><h2 id="discography-title">Discography</h2><p class="disc-note">We do not hold a verified release catalogue for ${e(artist.name)} yet.</p></section>`;
  const n={albums:0,eps:0,singles:0,features:0};for(const r of record.releases)n[group(r)]++;
  const filters=[['all','All',record.releases.length],['albums','Albums',n.albums],['eps','EPs',n.eps],['singles','Singles',n.singles],['features','Features',n.features]].filter(f=>f[2]);
  const row=r=>`<li class="disc-row" data-group="${group(r)}" data-date="${r.date}" data-title="${e(r.title.toLowerCase())}" data-by="${e(r.by.toLowerCase())}">${art(r,56)}<div><a href="${r.lead?`/current/${e(artist.slug)}/${r.id}`:`https://music.apple.com/ng/album/${r.id}`}"${r.lead?'':' target="_blank" rel="noopener noreferrer"'}>${e(r.title)}</a><small>${e(label(r))} · ${count(r.tracks)}</small></div><time datetime="${r.date}">${date(r.date)}</time></li>`;
  return `<section class="discography" aria-labelledby="discography-title" data-discography><h2 id="discography-title">Discography</h2>
<p class="disc-note">Releases on Apple Music in Nigeria, checked ${date(record.checkedAt)}. ${record.limited?'Apple returns at most 200 releases for an artist, so this list is incomplete.':'Releases that are not on Apple Music are missing.'} Dates are the ones Apple shows and can be a reissue date.</p>
<div class="disc-controls" hidden><div class="disc-filters" role="group" aria-label="Release type">${filters.map(([k,t,c])=>`<button type="button" data-filter="${k}" aria-pressed="${k==='all'}">${t} <span>${c}</span></button>`).join('')}</div><label class="disc-search">Search releases<input type="search" autocomplete="off" data-disc-search></label><label class="disc-sort">Sort<select data-disc-sort><option value="new">Newest first</option><option value="old">Oldest first</option><option value="title">Title A to Z</option></select></label></div>
<p class="disc-status" role="status" data-disc-status></p><ol class="disc-list">${record.releases.map(row).join('')}</ol><button type="button" class="disc-more" data-disc-more hidden>Show more releases</button></section>`;
}

function release(artist,record,id){
  const r=record?.releases.find(x=>x.lead&&String(x.id)===String(id));if(!r)return null;
  const appleUrl=`https://music.apple.com/ng/album/${r.id}`,songs=r.songs||[],discs=new Set(songs.map(s=>s[3])).size>1;
  const others=record.releases.filter(x=>x.lead&&x.id!==r.id&&x.kind!=='single').slice(0,6);
  const html=`<article class="release-page"><nav class="release-crumb" aria-label="Breadcrumb"><a href="/current/${e(artist.slug)}">${e(artist.name)}</a><span aria-hidden="true">/</span><span aria-current="page">${e(r.title)}</span></nav>
<header class="release-head">${art(r,240,true)}<div><h1>${e(r.title)}</h1><p class="release-by">${e(r.by)}</p><dl><div><dt>Type</dt><dd>${KINDS[r.kind]}</dd></div><div><dt>Released</dt><dd><time datetime="${r.date}">${date(r.date)}</time></dd></div><div><dt>Tracks</dt><dd>${r.tracks}</dd></div></dl><div class="release-row">${trigger({provider:'apple-album',id:String(r.id)},r.title,'Preview',r.title)} <a class="listen-direct" href="${appleUrl}" target="_blank" rel="noopener noreferrer">Open in Apple Music</a></div></div></header>
<section aria-labelledby="release-tracks"><h2 id="release-tracks">Track list</h2>${songs.length?`${songs.length<r.tracks?`<p class="disc-note">We hold ${songs.length} of ${r.tracks} tracks. The preview player shows the full list.</p>`:''}<ol class="release-tracks">${songs.map(([no,title,track,disc])=>`<li><span>${discs?disc+'.':''}${no}</span><a href="${appleUrl}?i=${track}" target="_blank" rel="noopener noreferrer">${e(title)}</a></li>`).join('')}</ol>`:'<p class="disc-note">We do not hold a track list for this release. The preview player shows the one on Apple Music.</p>'}</section>
${others.length?`<section aria-labelledby="release-more"><h2 id="release-more">More from ${e(artist.name)}</h2><ol class="disc-list">${others.map(x=>`<li class="disc-row">${art(x,56)}<div><a href="/current/${e(artist.slug)}/${x.id}">${e(x.title)}</a><small>${KINDS[x.kind]} · ${count(x.tracks)}</small></div><time datetime="${x.date}">${date(x.date)}</time></li>`).join('')}</ol></section>`:''}
<p class="disc-note">Source: Apple Music catalogue for Nigeria, checked ${date(record.checkedAt)}.${r.versions>1?' Apple lists clean and explicit versions; this page links to one of them.':''}</p></article>`;
  return {release:r,html};
}
module.exports={releaseKind,section,release,group};
