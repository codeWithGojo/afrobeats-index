/* Current 100: one statistical ranking of every artist with a usable Spotify reading.
   Everyone is measured on the same scale with the same inputs, so no opinion score and no separate pool.
   The Current 50 is a different chart with its own formula. Nothing here changes it. Pure functions. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./trend-model.js'):root.AfriTrend);if(typeof module==='object'&&module.exports)module.exports=api;else root.AfriHot=api;})(typeof window==='object'?window:globalThis,function(T){
 'use strict';
 const DAY=864e5;
 const RULES=Object.freeze({
  size:100,
  weights:{audience:85,momentum:15},
  maxStaleDays:35,        // older readings do not describe the present
  recentDays:10,          // "now": readings in the 10 days up to the artist's latest one
  halfLifeDays:5,         // newer readings inside that window count more
  baselineDays:42,        // "before": the readings in the 42 days ahead of the recent window
  floorDaily:10000,       // daily streams at or below this score 0
  momentumCapRatio:1.5,   // 50% above the field's trend = 100, equal = 50
  defaultNoise:.08,       // day-to-day noise used only when the field has too few repeat readings
  dailyDrift:.012,        // extra uncertainty for each day since the latest reading
  draws:600,interval:.8   // simulated editions behind the published likely range
 });
 const mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;
 const median=xs=>{const s=[...xs].sort((a,b)=>a-b),m=s.length>>1;return s.length?(s.length%2?s[m]:(s[m-1]+s[m])/2):null;};
 const clamp=v=>Math.max(0,Math.min(100,v));
 const ageDays=(from,to)=>(Date.parse(to)-Date.parse(from))/DAY;
 // Small deterministic generator, so the same readings always give the same published range.
 function random(seed){let s=seed>>>0;return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
 const normal=r=>Math.sqrt(-2*Math.log(1-r()))*Math.cos(2*Math.PI*r());

 // Weighted average on the log scale. `n` is the effective number of readings.
 function level(rows,at,halfLife){
  let w=0,w2=0,sum=0;for(const r of rows){const x=halfLife?Math.pow(.5,ageDays(r.date,at)/halfLife):1;w+=x;w2+=x*x;sum+=x*Math.log(r.daily);}
  return {log:sum/w,n:w*w/w2};
 }
 // How much one day's reading bounces around, from neighbouring readings across the whole field.
 function fieldNoise(all,rules=RULES){
  const gaps=[];for(const rows of all)for(let i=1;i<rows.length;i++)if(ageDays(rows[i-1].date,rows[i].date)<=5)gaps.push(Math.abs(Math.log(rows[i].daily/rows[i-1].daily)));
  return gaps.length>=30?Math.max(.02,median(gaps)/.6745/Math.SQRT2):rules.defaultNoise;
 }
 function rank({pool,history,asOf,previous=[],rules=RULES}){
  const held=[],rows=[];
  for(const a of pool){
   const series=T.series(history,a.slug).filter(r=>r.daily>0&&ageDays(r.date,asOf)>=-1),last=series.at(-1);
   if(!last){held.push({slug:a.slug,name:a.name,reason:'No Spotify reading'});continue;}
   const stale=Math.max(0,Math.round(ageDays(last.date,asOf)));
   if(stale>rules.maxStaleDays){held.push({slug:a.slug,name:a.name,reason:`Latest reading is ${stale} days old`});continue;}
   const age=r=>ageDays(r.date,last.date),now=series.filter(r=>age(r)<=rules.recentDays),before=series.filter(r=>age(r)>rules.recentDays&&age(r)<=rules.recentDays+rules.baselineDays);
   rows.push({a,series,stale,last,now:level(now,last.date,rules.halfLifeDays),before:before.length?level(before,last.date,0):null,readings:now.length+before.length});
  }
  if(!rows.length)return {rows:[],held,noise:null,fieldTrend:null};
  const noise=fieldNoise(rows.map(r=>r.series),rules),measured=rows.filter(r=>r.before);
  for(const r of measured){r.change=r.now.log-r.before.log;r.changeVar=noise*noise*(1/r.now.n+1/r.before.n);}
  // Holidays and weekends move everyone. Momentum is the change beyond the field's own trend.
  const trend=measured.length?median(measured.map(r=>r.change)):0;
  // Empirical Bayes: how much artists truly differ, after taking measurement noise away.
  const spread=measured.length>2?Math.max(1e-4,(median(measured.map(r=>Math.abs(r.change-trend)))/.6745)**2-median(measured.map(r=>r.changeVar))):1e-4;
  const top=Math.max(...rows.map(r=>r.now.log)),floor=Math.log(rules.floorDaily),cap=Math.log(rules.momentumCapRatio),w=rules.weights,total=w.audience+w.momentum;
  const audience=log=>clamp(100*(log-floor)/Math.max(1e-9,top-floor)),momentum=x=>clamp(50+50*x/cap);
  const combine=(log,x)=>(w.audience*audience(log)+w.momentum*momentum(x))/total;
  for(const r of rows){
   r.trust=r.before?spread/(spread+r.changeVar):0;r.beyond=r.before?r.trust*(r.change-trend):0;
   r.levelSd=Math.sqrt(noise*noise/r.now.n+(rules.dailyDrift*r.stale)**2);r.beyondSd=Math.sqrt(r.before?r.trust*r.changeVar:spread);
   r.score=combine(r.now.log,r.beyond);
  }
  rows.sort((x,y)=>y.score-x.score||y.now.log-x.now.log||x.a.slug.localeCompare(y.a.slug));
  const roll=random(rows.length*7919+Math.round(Date.parse(asOf)/DAY)),places=rows.map(()=>[]);
  for(let d=0;d<rules.draws;d++){const drawn=rows.map((r,i)=>[combine(r.now.log+normal(roll)*r.levelSd,r.beyond+normal(roll)*r.beyondSd),i]).sort((x,y)=>y[0]-x[0]);drawn.forEach(([,i],p)=>places[i].push(p+1));}
  const tail=(1-rules.interval)/2,last=new Map(previous.map((s,i)=>[s,i+1]));
  return {held,noise,fieldTrend:Math.exp(trend),rows:rows.slice(0,rules.size).map((r,i)=>{const p=places[i].sort((x,y)=>x-y),at=q=>p[Math.min(p.length-1,Math.floor(q*p.length))];return {
   ...r.a,rank:i+1,previousRank:last.get(r.a.slug)??null,score:Number(r.score.toFixed(3)),dailyAverage:Math.round(Math.exp(r.now.log)),readingDate:r.last.date,staleDays:r.stale,readings:r.readings,
   likely:[Math.min(i+1,at(tail)),Math.max(i+1,at(1-tail))],
   components:{audience:Number(audience(r.now.log).toFixed(2)),momentum:Number(momentum(r.beyond).toFixed(2))},
   momentum:{available:!!r.before,ratio:r.before?Math.exp(r.change):null,beyondField:Number(Math.exp(r.beyond).toFixed(4)),trust:Number(r.trust.toFixed(3))}};}),overflow:rows.slice(rules.size).map(r=>r.a.slug)};
 }
 return {RULES,rank,level,fieldNoise};
});
