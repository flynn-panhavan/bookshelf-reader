/**
 * App shell: sidebar navigation, reading goal and main view switch (library, stats, discover and the account pages).
 */

function view(){
 if(tab==='admin'&&!isAdmin(cloud.user))tab='all';
 const IC={all:'fa-book',reading:'fa-book-open',want:'fa-bookmark',done:'fa-check',fav:'fa-heart',stats:'fa-chart-simple',rec:'fa-compass',profile:'fa-user',settings:'fa-gear',admin:'fa-user-shield'},cu=[...new Set(books.flatMap(b=>b.shelves||[]))],N=(k,l,c=1)=>`<button type="button" class="sg-nav-b" data-tab="${esc(k)}" ${tab===k?'aria-current="page"':''}><i class="fa-solid ${IC[k]||'fa-layer-group'}" aria-hidden="true"></i><span class="nav-t">${esc(l)}</span>${c?`<span class="n sg-mono">${books.filter(b=>inShelf(b,k)).length}</span>`:''}</button>`;
 $('#nav').innerHTML='<span class="sg-cap nav-cap">Library</span>'+Object.entries(TT).map(([k,l])=>N(k,l)).join('')+(cu.length?'<span class="sg-cap nav-cap">My shelves</span>'+cu.map(n=>N('s:'+n,n)).join(''):'')+'<span class="sg-cap nav-cap">Insights</span>'+N('stats','Year in review',0)+N('rec','Discover',0)+'<span class="sg-cap nav-cap">Account</span>'+N('profile','Profile',0)+N('settings','Settings',0)+(isAdmin(cloud.user)?N('admin','Admin',0):'');
 const y=new Date().getFullYear(),n=books.filter(b=>b.status==='done'&&(b.fin||'').startsWith(y)).length,p=Math.min(100,Math.round(n/goal*100));
 $('#goal').innerHTML=`<div class="goal-h"><span class="sg-cap">Reading goal</span><span class="sg-small">${y}</span></div><div class="goal-big sg-mono"><span>${n} /</span><input class="sg-input goal-i" id="goal-i" type="number" min="1" value="${goal}" aria-label="Books to read this year"><span class="sg-small">books</span></div><div class="sg-meter" style="--value:${p}%"><span></span></div><div class="sg-small">${p}% complete · ${Math.max(0,goal-n)} books to go</div>`;
 $('#main').innerHTML={stats:vStats,rec:vRec,profile:vProfile,settings:vSettings,admin:vAdmin}[tab]?.()||vLib();
 $('#addb').classList.toggle('primary',!['profile','settings','admin'].includes(tab));
 viewDone();
}
