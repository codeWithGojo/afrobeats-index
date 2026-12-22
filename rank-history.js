/* Rank history chart: tap, drag or hover to pick the nearest edition, or step through with the buttons.
   Without JavaScript the latest edition and the full list stay readable. */
(function(){
 'use strict';
 document.querySelectorAll('[data-rank-history]').forEach(root=>{
  const plot=root.querySelector('[data-rank-plot]'),detail=root.querySelector('[data-rank-detail]'),steps=[...root.querySelectorAll('[data-rank-step]')];
  const points=[...root.querySelectorAll('.rank-point')],rows=new Map([...root.querySelectorAll('.rank-edition[data-rank]')].map(r=>[r.dataset.date,r]));
  if(!plot||!detail||points.length<2)return;
  let index=points.length-1;
  function select(i){
   i=Math.max(0,Math.min(points.length-1,i));
   if(i!==index){
    const d=rows.get(points[i].dataset.date).dataset;
    points[index].classList.remove('is-selected');points[i].classList.add('is-selected');
    detail.querySelector('strong').textContent=d.label;
    detail.querySelector('span').textContent=`Rank #${d.rank} · Score ${d.score} · ${d.movement}`;
    index=i;
   }
   steps[0].disabled=index===0;steps[1].disabled=index===points.length-1;
  }
  function nearest(ev){
   const box=plot.getBoundingClientRect(),at=100*(ev.clientX-box.left)/box.width;
   select(points.reduce((best,p,i)=>Math.abs(parseFloat(p.style.left)-at)<Math.abs(parseFloat(points[best].style.left)-at)?i:best,0));
  }
  plot.addEventListener('pointerdown',nearest);
  plot.addEventListener('pointermove',ev=>{if(ev.pointerType==='mouse'||ev.buttons)nearest(ev);});
  steps.forEach(b=>{b.hidden=false;b.addEventListener('click',()=>select(index+Number(b.dataset.rankStep)));});
  select(index);
 });
})();
