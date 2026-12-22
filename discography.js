/* Filter, sort and search an artist's discography. Without JavaScript the full list stays readable. */
(function(){
 'use strict';
 const root=document.querySelector('[data-discography]');if(!root)return;
 const list=root.querySelector('.disc-list'),rows=[...list.children],more=root.querySelector('[data-disc-more]'),status=root.querySelector('[data-disc-status]');
 const buttons=[...root.querySelectorAll('[data-filter]')],search=root.querySelector('[data-disc-search]'),sort=root.querySelector('[data-disc-sort]');
 const PAGE=12,plain=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
 let filter=buttons.some(b=>b.dataset.filter==='albums')?'albums':'all',shown=PAGE,timer;
 const order={new:(a,b)=>b.dataset.date.localeCompare(a.dataset.date),old:(a,b)=>a.dataset.date.localeCompare(b.dataset.date),title:(a,b)=>a.dataset.title.localeCompare(b.dataset.title)};
 function render(){
  const q=plain(search.value.trim());
  const match=rows.filter(r=>(filter==='all'||r.dataset.group===filter)&&(!q||plain(r.dataset.title+' '+r.dataset.by).includes(q))).sort(order[sort.value]);
  rows.forEach(r=>{r.hidden=true;});
  match.forEach((r,i)=>{r.hidden=i>=shown;list.append(r);});
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===filter)));
  more.hidden=match.length<=shown;
  status.textContent=match.length?`Showing ${Math.min(shown,match.length)} of ${match.length}`:q?'No releases match your search. Try another title or release type.':'No releases of this type.';
 }
 buttons.forEach(b=>b.addEventListener('click',()=>{filter=b.dataset.filter;shown=PAGE;render();}));
 sort.addEventListener('change',()=>{shown=PAGE;render();});
 search.addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(()=>{shown=PAGE;render();},150);});
 more.addEventListener('click',()=>{const next=shown;shown+=PAGE*2;render();[...list.children].filter(r=>!r.hidden)[next]?.querySelector('a').focus();});
 root.querySelector('.disc-controls').hidden=false;render();
})();
