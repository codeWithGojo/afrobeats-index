// All-Time evidence score: awards, international reach and career length. Streams are never an input.
// The 47 placements marked by editors keep their marks. This scores everyone else on the same scale.
const PARTS={awards:.5,reach:.3,years:.2},SIZE=100;
const wins=a=>Object.values(a.awards).reduce((n,[w])=>n+w,0),nominations=a=>Object.values(a.awards).reduce((n,[,m])=>n+m,0);
// Square root inside each awards body: the tenth trophy from one ceremony says less than the first.
const awardPoints=(a,file)=>Object.entries(a.awards).reduce((n,[body,[w,m]])=>n+(file.bodyWeights[body]??.7)*Math.sqrt(w+file.nominationWeight*(m-w)),0);
const mean=v=>v.reduce((a,b)=>a+b,0)/v.length,sd=v=>{const m=mean(v);return Math.sqrt(mean(v.map(x=>(x-m)**2)));};
function score(file,marks,year=+file.checkedAt.slice(0,4)){
  const raw=file.artists.map(a=>[Math.log1p(awardPoints(a,file)),a.wikiLanguages?Math.log(a.wikiLanguages):null,a.activeFrom?Math.log(Math.max(2,(a.died||year)-a.activeFrom)):null]);
  const stats=[0,1,2].map(i=>{const v=raw.map(r=>r[i]).filter(x=>x!==null);return [mean(v),sd(v)];}),weight=Object.values(PARTS);
  const evidence=raw.map(r=>r.reduce((n,x,i)=>n+(x===null?0:weight[i]*(x-stats[i][0])/stats[i][1]),0)); // an unknown part counts as average
  // Put evidence on the editors' scale with one straight line through the artists they already marked.
  const known=file.artists.map((a,i)=>[evidence[i],marks[a.slug]]).filter(x=>Number.isFinite(x[1]));
  const mx=mean(known.map(x=>x[0])),my=mean(known.map(x=>x[1])),sxy=known.reduce((n,[x,y])=>n+(x-mx)*(y-my),0),sxx=known.reduce((n,[x])=>n+(x-mx)**2,0),syy=known.reduce((n,[,y])=>n+(y-my)**2,0);
  const slope=sxy/sxx,base=my-slope*mx;
  return {fit:{slope,base,correlation:sxy/Math.sqrt(sxx*syy),typicalMiss:mean(known.map(([x,y])=>Math.abs(base+slope*x-y))),sample:known.length},
    rows:file.artists.map((a,i)=>({slug:a.slug,name:a.name,exact:base+slope*evidence[i],score:Math.round((base+slope*evidence[i])*10)/10,wins:wins(a),nominations:nominations(a)}))};
}
module.exports={PARTS,SIZE,score,awardPoints,wins,nominations};
