// Published rank history for an artist page. Every point is a saved edition: nothing is interpolated,
// and no line, movement or rank is shown across a week that has no saved edition.
const archive=require('../data/current-editions.json');
const {escape:e}=require('./shared.cjs');
const DAY=86400000,WEEK=7*DAY,MAX_GAP=8*DAY;
const long=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
const short=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',timeZone:'UTC'});
const full=date=>long.format(new Date(date)),brief=date=>short.format(new Date(date));

// Weeks between two saved editions that have no edition of their own.
function missingWeeks(from,to){
  const weeks=[],end=Date.parse(to);
  if(end-Date.parse(from)<=MAX_GAP)return weeks;
  for(let t=Date.parse(from)+WEEK;end-t>=WEEK/2;t+=WEEK)weeks.push(new Date(t).toISOString().slice(0,10));
  return weeks;
}
function timeline(artist,edition,editions=archive){
  const currentDate=edition.asOf.slice(0,10);
  const dates=[...new Set([...Object.keys(editions),currentDate])].filter(d=>d<=currentDate).sort();
  return dates.map((date,i)=>{
    const read=d=>d===currentDate?[artist.rank,artist.score]:editions[d]?.[artist.slug];
    const entry=read(date),prevDate=dates[i-1],prev=prevDate&&read(prevDate),missing=prevDate?missingWeeks(prevDate,date):[];
    let movement;
    if(!entry)movement={type:'out',text:'Not in the Current 50'};
    else if(!prevDate)movement={type:'none',text:'No previous edition'};
    else if(missing.length)movement={type:'none',text:'Not comparable after a gap'};
    else if(!prev)movement={type:'new',text:'Entered the Current 50'};
    else{const d=prev[0]-entry[0];movement=d>0?{type:'up',text:'Up '+d}:d<0?{type:'down',text:'Down '+-d}:{type:'same',text:'No change'};}
    return {date,rank:entry?entry[0]:null,score:entry?entry[1]:null,movement,missing};
  });
}
const gapText=weeks=>weeks.length===1?`No saved edition for the week of ${full(weeks[0])}`:`No saved editions for ${weeks.length} weeks, ${brief(weeks[0])} to ${full(weeks.at(-1))}`;

function history(artist,edition,editions){
  const rows=timeline(artist,edition,editions),known=rows.filter(r=>r.rank);
  if(known.length<2)return '<section class="rank-history" aria-labelledby="rank-history-title"><h2 id="rank-history-title">Rank history</h2><p class="rank-history-note">One or fewer saved editions cover this artist. The chart appears once a second edition is published.</p></section>';
  const peak=Math.min(...known.map(r=>r.rank)),peakRow=known.find(r=>r.rank===peak),latest=known.at(-1);
  const floor=Math.min(50,Math.max(10,Math.ceil(Math.max(...known.map(r=>r.rank))/10)*10));
  const start=Date.parse(rows[0].date),span=Math.max(DAY,Date.parse(rows.at(-1).date)-start);
  const x=date=>+(100*(Date.parse(date)-start)/span).toFixed(2),y=rank=>+(100*(rank-1)/(floor-1)).toFixed(2);
  const lines=rows.map((r,i)=>{const p=rows[i-1];return r.rank&&p?.rank&&!r.missing.length?`<line x1="${x(p.date)}" y1="${y(p.rank)}" x2="${x(r.date)}" y2="${y(r.rank)}"/>`:'';}).join('');
  const gaps=rows.map((r,i)=>r.missing.length?`<span class="rank-gap" style="left:${x(rows[i-1].date)}%;width:${+(x(r.date)-x(rows[i-1].date)).toFixed(2)}%"></span>`:'').join('');
  const ticks=[1,...[.25,.5,.75].map(f=>Math.round(1+(floor-1)*f)),floor].filter((v,i,a)=>a.indexOf(v)===i);
  const grid=ticks.map(t=>`<span class="rank-tick" style="top:${y(t)}%"><b>#${t}</b></span>`).join('');
  const points=known.map(r=>`<i class="rank-point${r===latest?' is-selected':''}" data-date="${r.date}" style="left:${x(r.date)}%;top:${y(r.rank)}%"></i>`).join('');
  const middle=rows.map(r=>r.date).reduce((best,d)=>Math.abs(x(d)-50)<Math.abs(x(best)-50)?d:best,rows[0].date);
  const axis=[[rows[0].date,'start'],...(x(middle)>25&&x(middle)<75?[[middle,'middle']]:[]),[rows.at(-1).date,'end']].map(([d,at])=>`<time datetime="${d}" class="is-${at}" style="left:${x(d)}%">${brief(d)}</time>`).join('');
  const label=`${artist.name}: published rank from ${full(rows[0].date)} to ${full(rows.at(-1).date)}. Best rank ${peak}, latest rank ${latest.rank}. Every value is in the edition list below.`;
  const body=[...rows].reverse().map(r=>`<tr role="row" class="rank-edition${r.rank?'':' is-out'}" data-date="${r.date}"${r.rank?` data-rank="${r.rank}" data-score="${r.score.toFixed(1)}" data-movement="${e(r.movement.text)}" data-label="${full(r.date)}"`:''}><th role="rowheader" scope="row"><time datetime="${r.date}">${full(r.date)}</time></th><td role="cell" class="rank-cell">${r.rank?`<span class="rank-word">Rank </span>#${r.rank}`:'Unlisted'}</td><td role="cell" class="score-cell">${r.rank?`<span class="rank-word">Score </span>${r.score.toFixed(1)}`:'<span aria-label="No score">–</span>'}</td><td role="cell" class="move-cell is-${r.movement.type}">${e(r.movement.text)}</td></tr>${r.missing.length?`<tr role="row" class="rank-missing"><td role="cell" colspan="4">${gapText(r.missing)}</td></tr>`:''}`).join('');
  return `<section class="rank-history" aria-labelledby="rank-history-title" data-rank-history>
<header class="rank-history-head"><div><h2 id="rank-history-title">Weekly rank history</h2><p class="rank-history-note">Published Current 50 rank in each saved edition. Shaded weeks have no saved edition.</p></div><p class="rank-peak"><span>Peak rank</span><strong>#${peak}</strong><small>${full(peakRow.date)}</small></p></header>
<div class="rank-chart" role="img" aria-label="${e(label)}"><div class="rank-plot" data-rank-plot>${gaps}${grid}<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">${lines}</svg>${points}</div><div class="rank-axis" aria-hidden="true">${axis}</div></div>
<div class="rank-selected"><button type="button" data-rank-step="-1" aria-label="Previous edition" hidden>‹</button><p data-rank-detail aria-live="polite"><strong>${full(latest.date)}</strong><span>Rank #${latest.rank} · Score ${latest.score.toFixed(1)} · ${e(latest.movement.text)}</span></p><button type="button" data-rank-step="1" aria-label="Next edition" hidden>›</button></div>
<table role="table" class="rank-editions"><caption>Saved editions, newest first</caption><thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">Edition</th><th role="columnheader" scope="col">Rank</th><th role="columnheader" scope="col">Score</th><th role="columnheader" scope="col">Movement</th></tr></thead><tbody role="rowgroup">${body}</tbody></table></section>`;
}
module.exports={history,timeline,missingWeeks};
