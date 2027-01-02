// Breakout songs page: each artist's breakthrough song, ranked by the plays it has today.
const fs=require('node:fs');
const {SITE_URL}=require('../site-url.js');
const {page}=require('./render-rankings.cjs');
const {escape:e}=require('../chart-model.js');
const {rankingNav}=require('../lib/ranking-ui.cjs');
const read=f=>JSON.parse(fs.readFileSync(`data/${f}.json`,'utf8'));
const {artists}=read('breakout-songs'),counts=read('breakout-streams'),profiles=new Map(read('current').artists.map(a=>[a.slug,a]));
const images=new Map([...read('all-time').artists,...read('current-extension').candidates,...profiles.values()].map(a=>[a.slug,a.image]));
const date=v=>new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(v));
const compact=n=>Number.isFinite(n)?new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:n<1e9?1:2}).format(n):'n/a';
const initials=n=>n.split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase();
const avatar=a=>{const i=images.get(a.slug);return i&&fs.existsSync(String(i).replace(/^\//,''))?`<img class="board-avatar" src="/${e(String(i).replace(/^\//,''))}" alt="" width="40" height="40" loading="lazy" decoding="async">`:`<span class="board-avatar board-initials" aria-hidden="true">${e(initials(a.name))}</span>`;};
const BASIS={sourced:'Source','first-hit':'First hit','editor-pick':'Our pick'};
const basis=a=>a.source?`<a href="${e(a.source)}" target="_blank" rel="noopener noreferrer" title="${e(a.why)}">${BASIS[a.basis]} ↗</a>`:`<span title="${e(a.why)}">${BASIS[a.basis]}</span>`;
const name=a=>profiles.has(a.slug)?`<a href="/current/${e(a.slug)}">${e(a.name)}</a>`:e(a.name);
const rows=artists.filter(a=>counts.artists[a.slug]).map(a=>({...a,...counts.artists[a.slug],why:a.why,source:a.source,ledger:counts.artists[a.slug].source})).sort((a,b)=>b.streams-a.streams);
const silent=artists.filter(a=>!counts.artists[a.slug]).sort((a,b)=>a.name.localeCompare(b.name));
const shared=r=>rows.filter(x=>x!==r&&x.song===r.song&&Math.abs(x.streams-r.streams)<r.streams*.02).map(x=>x.name);
const row=(r,i)=>`<tr><td class="table-rank">${i+1}</td><th scope="row" class="table-entry board-entry">${avatar(r)}<span><strong>${e(r.song)}</strong><small>${name(r)}${shared(r).length?` · same song as ${e(shared(r).join(', '))}`:''}</small></span></th><td><strong>${compact(r.streams)}</strong>${r.altered?`<small class="board-sub">${e((r.title.match(/remix|edit|version/i)||['Other version'])[0])} only</small>`:''}</td><td>${r.daily===null?'n/a':compact(r.daily)}</td><td>${basis(r)}</td><td><a href="${e(r.ledger)}" target="_blank" rel="noopener noreferrer">${e(date(r.date))} ↗</a></td></tr>`;
const body=`${rankingNav('/breakout-songs')}<section class="chart-table-page board-page"><header class="ranking-page-head"><p class="index-eyebrow">THE INDEX / THE FIRST SPARK</p><h1>Breakout songs</h1><p>The song that broke each artist through, ranked by how many Spotify plays it has now.</p><p class="chart-edition">Checked <time datetime="${e(counts.checkedAt.slice(0,10))}">${date(counts.checkedAt)}</time><span>${rows.length} songs with a public count</span></p></header>
<p class="board-note"><strong>What is a breakout song?</strong> The first song that made an artist widely known. It is often not their biggest hit. Ayra Starr broke out with “Bloody Samaritan”, before “Rush” went global.</p>
<p class="board-note">Newer songs have a head start here. Many older hits came out before Spotify reached Africa in 2018 and 2021, so a low count does not mean a small hit.</p>
<p class="table-scroll-note">Swipe the table for plays, daily plays and sources <span aria-hidden="true">↔</span></p>
<div class="ranking-table-scroll" role="region" aria-label="Breakout songs table, scroll horizontally for all columns" tabindex="0"><table class="ranking-table board-table breakout-table"><caption class="sr-only">Breakout songs by Spotify plays</caption><thead><tr><th scope="col">#</th><th scope="col">Song / artist</th><th scope="col">Spotify plays</th><th scope="col">Per day</th><th scope="col">Why this song</th><th scope="col">Count dated</th></tr></thead><tbody>${rows.map(row).join('')}</tbody></table></div>
<details class="board-method" open><summary>How this works</summary><p>“Source” means an article names the song as the breakthrough, or as the first to bring wide attention or a number 1. When a later song did better abroad, we still use the earlier one. “First hit” means a source names it as the debut single or first hit. “Our pick” means no source we found settles it, so we chose.</p><p>Plays are for one recording only, the original. Remixes, edits and live versions are not added. Where the artist’s page lists only a remix or edit, we show that one and label it. Counts come from Kworb’s public Spotify pages and refresh daily. Each row shows its own date because artist pages update at different times.</p></details>
<section class="breakout-silent" aria-labelledby="no-count"><h2 id="no-count">No public count yet</h2><p>We know the song but found no public play count for it, so these ${silent.length} are not ranked.</p><ul>${silent.map(a=>`<li><strong>${e(a.song)}</strong> <span>${name(a)}</span> <small>${basis(a)}</small></li>`).join('')}</ul></section>
<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@type':'ItemList',name:'Afri Index breakout songs',url:SITE_URL+'/breakout-songs',dateModified:counts.checkedAt,itemListElement:rows.map((r,i)=>({'@type':'ListItem',position:i+1,name:`${r.song} by ${r.name}`}))}).replace(/</g,'\\u003c')}</script></section>`;
page('/breakout-songs','Breakout songs: where each African star began','The song that broke each African artist through, ranked by the Spotify plays it has today. Sourced and refreshed daily.',body);
console.log(`Rendered breakout songs (${rows.length} ranked, ${silent.length} without a count).`);
