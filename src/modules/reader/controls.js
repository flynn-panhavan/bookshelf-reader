/**
 * Reader event wiring: toolbar, slider, links, settings, panel clicks, keyboard.
 */

$('#r-x').onclick=closeReader;
$('#r-toc').onclick=()=>R&&panel('toc');$('#r-find').onclick=()=>R&&panel('find');$('#r-aa').onclick=()=>{rs.hidden=!rs.hidden};
$('#r-pv').onclick=()=>nav(-1);$('#r-nx').onclick=()=>nav(1);
$('#r-mk').onclick=()=>{if(!R||R.dead)return;const b=R.b,l=b.marks=b.marks||[],i=l.findIndex(m=>m.c===R.c&&Math.abs(m.f-R.f)<.03);i>=0?l.splice(i,1):l.push({c:R.c,f:R.f,t:(chTitle()||'Page '+(R.c+1))+' · '+Math.round(R.g*100)+'%'});save();upd();if(!rp.hidden&&rp.dataset.m==='marks')panel('marks',true)};
$('#r-sl').onchange=e=>{if(!R||R.dead)return;const v=e.target.value/1000;if(R.kind==='page')showPage(Math.round(v*(R.n-1)));else{const g=v*R.n,c=Math.min(R.n-1,Math.floor(g));showCh(c,g-c)}};
rc.onscroll=()=>{if(R&&R.kind==='flow')upd()};
rc.onclick=e=>{
 if(e.target.closest('[data-nx]'))return nav(1);
 if(!e.target.closest('a,button')&&!String(getSelection())){if(!rp.hidden||!rs.hidden){rp.hidden=true;rs.hidden=true}else rd.classList.toggle('focus');return}
 const a=e.target.closest('a[data-h]');if(!a||!R)return;const[p,fr]=a.dataset.h.split('#');
 if(!p){const el=document.getElementById('x-'+fr);if(el)el.scrollIntoView();else if(R.fp&&R.fp[fr]!=null)showCh(R.fp[fr],0).then(()=>setTimeout(()=>document.getElementById('x-'+fr)?.scrollIntoView(),60));return}
 const i=R.paths?R.paths.indexOf(p):-1;if(i>=0)showCh(i,0).then(()=>setTimeout(()=>document.getElementById('x-'+fr)?.scrollIntoView(),60))};
rs.onclick=e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.s){const d=+b.dataset.d;if(R&&R.kind==='page')RS.z=Math.min(3,Math.max(.5,RS.z+d*.15));else RS.fs=Math.min(34,Math.max(12,RS.fs+d))}
 else if(b.dataset.k)RS[b.dataset.k]=isNaN(b.dataset.v)?b.dataset.v:+b.dataset.v;
 applyRS();if(R&&!R.dead&&(b.dataset.s||b.dataset.k!=='th'))go(R.c,R.f)};
rp.onclick=e=>{const b=e.target.closest('button');if(!b||!R)return;const d=b.dataset;
 if(d.p)panel(d.p,true);
 else if(d.go!==undefined){go(+d.go,+d.f||0);if(innerWidth<760)rp.hidden=true}
 else if(d.hit!==undefined){const h=R.hits[+d.hit];go(h.c,0,{q:R.q,k:h.k});if(innerWidth<760)rp.hidden=true}
 else if(d.del!==undefined){R.b.marks.splice(+d.del,1);save();upd();panel('marks',true)}};
rp.oninput=e=>{if(e.target.id==='fq'){clearTimeout(ft);const v=e.target.value.trim();ft=setTimeout(()=>find(v),300)}};
document.addEventListener('keydown',e=>{
 if(e.key==='Enter'&&e.target.classList?.contains('card'))e.target.click();
 if(rd.hidden||!R||e.target.matches('input'))return;
 if(e.key==='Escape'){if(!rp.hidden||!rs.hidden){rp.hidden=true;rs.hidden=true}else closeReader()}
 else if(e.key==='ArrowRight')nav(1);else if(e.key==='ArrowLeft')nav(-1)});
rd.addEventListener('mousemove',e=>{if(rd.classList.contains('focus')&&(e.clientY<40||e.clientY>innerHeight-56))rd.classList.remove('focus')});
