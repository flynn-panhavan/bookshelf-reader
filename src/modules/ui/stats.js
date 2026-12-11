/**
 * Year in review view.
 */

function vStats(){
 const all=books.filter(b=>b.status==='done'&&b.fin),ys=[...new Set([yr,...all.map(b=>+b.fin.slice(0,4))])].sort((a,b)=>b-a);
 const d=all.filter(b=>b.fin.startsWith(yr)),pg=d.reduce((a,b)=>a+(b.pages||0),0),rt=d.filter(b=>b.rating),av=rt.length?(rt.reduce((a,b)=>a+b.rating,0)/rt.length).toFixed(1):'–';
 const mo=Array(12).fill(0);d.forEach(b=>mo[+b.fin.slice(5,7)-1]++);const mx=Math.max(1,...mo);
 const cnt=k=>{const o={};d.forEach(b=>{const v=b[k]||'Unsorted';o[v]=(o[v]||0)+1});return Object.entries(o).sort((a,b)=>b[1]-a[1])};
 const rows=k=>cnt(k).map(([n,c])=>`<div class="row"><span>${esc(n)}</span><div class="sg-meter" style="--value:${c/d.length*100}%"><span></span></div><span class="meta sg-mono">${c}</span></div>`).join('');
 const lg=d.slice().sort((a,b)=>b.pages-a.pages)[0],top=d.filter(b=>b.rating===5)[0];
 const M=(ic,l,v,f)=>`<div class="sg-metric"><div class="sg-metric-head"><span class="sg-icon-chip"><i class="fa-solid ${ic}" aria-hidden="true"></i></span><span class="sg-stat-label">${l}</span></div><div class="sg-metric-value"><b>${v}</b></div><span class="sg-stat-foot">${f}</span></div>`;
 let h=`<div class="sg-page-head"><div><h1 class="sg-h1 sm">Year in review</h1><p class="sg-sub">${yr}</p></div><div class="head-actions"><div class="sg-select sm"><select id="yr" aria-label="Year">${ys.map(y=>`<option ${y===yr?'selected':''}>${y}</option>`).join('')}</select></div></div></div>`;
 if(!d.length)return h+`<div class="sg-empty"><i class="fa-solid fa-chart-simple" aria-hidden="true"></i><b>No finished books in ${yr} yet</b><span>Mark a book as Finished and it shows up here.</span></div>`;
 h+=`<div class="sg-stats is-even cols-4">${M('fa-circle-check','Books finished',d.length,'this year')}${M('fa-file-lines','Pages read',pg.toLocaleString(),'across finished books')}${M('fa-star','Average rating',av,'out of 5')}${M('fa-calendar-day','Pages a day',(pg/365).toFixed(1),'on average')}</div>`;
 h+=`<section class="sg-panel" aria-labelledby="mo-h"><div class="sg-panel-head"><h2 id="mo-h">Books finished by month</h2></div><div class="sg-panel-body"><div class="months">${mo.map((c,i)=>`<div><span>${c||''}</span><i style="height:${c/mx*100}%"></i>${'JFMAMJJASOND'[i]}</div>`).join('')}</div></div></section>`;
 h+=`<div class="sg-grid cols-2"><section class="sg-panel" aria-labelledby="ge-h"><div class="sg-panel-head"><h2 id="ge-h">Genres</h2></div><div class="sg-panel-body">${rows('genre')}</div></section><section class="sg-panel" aria-labelledby="fo-h"><div class="sg-panel-head"><h2 id="fo-h">Formats</h2></div><div class="sg-panel-body">${rows('format')}</div></section></div>`;
 h+=`<section class="sg-panel" aria-labelledby="hi-h"><div class="sg-panel-head"><h2 id="hi-h">Highlights</h2></div><div class="sg-panel-body"><p style="margin:0">Longest read: <b>${esc(lg.title)}</b> (${lg.pages} pages).${top?` A five-star pick: <b>${esc(top.title)}</b>.`:''}</p></div></section>`;
 return h}
