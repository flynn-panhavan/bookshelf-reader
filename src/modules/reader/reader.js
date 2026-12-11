/**
 * Reader core: open a book, show sections or pages, track position and progress,
 * bookmarks, navigation, closing.
 */

async function openReader(id){
 const b=books.find(x=>x.id===id);let blob;try{blob=await fx('get',id)}catch(e){}
 if(!blob){LF.delete(id);toast('This book’s file is not on this device','The reading list is synced, but the file stays where you imported it. Import it here to read it.','warn');edit(id);return}
 R={b,c:0,f:0,g:0,kind:'flow',ch:[],toc:[],n:0,tx:[],cache:{}};rd.hidden=false;rd.classList.remove('focus');document.body.style.overflow='hidden';
 $('#r-t').textContent=b.title;rc.innerHTML='<p class="rmsg">Opening…</p>';rp.hidden=true;rs.hidden=true;applyRS();
 const ext=(b.format||'').toLowerCase();
 try{
  if(ext==='epub')await loadEpub(blob);else if(ext==='pdf')await loadPdf(blob);else if(ext==='cbz')await loadCbz(blob);
  else if(/^(mobi|prc|azw3?)$/.test(ext))await loadMobi(blob);
  else if(ext==='docx'){const h=(await mammoth.convertToHtml({arrayBuffer:await blob.arrayBuffer()})).value;R.ch=[{t:b.title,get:async()=>h}]}
  else if(/^(html?|xhtml)$/.test(ext)){const t=await blob.text();R.ch=[{t:b.title,get:async n=>clean(new DOMParser().parseFromString(t,'text/html').body,'',null,n)}]}
  else if(/^(txt|md|text|log)$/.test(ext)){const t=await blob.text(),h=t.split(/\n\s*\n/).map(p=>`<p>${esc(p.trim()).replace(/\n/g,'<br>')}</p>`).join('');R.ch=[{t:b.title,get:async()=>h}]}
  else throw new Error('x');
 }catch(err){R.dead=1;const MSG={x:`This reader can’t open .${esc(ext)} files yet. Convert the book to EPUB (for example with Calibre) and import it again.`,drm:'This book is protected by DRM, so it can’t be opened here.',huff:'This MOBI file uses an old compression type that the reader doesn’t support. Convert it to EPUB and import it again.',kf8:'This is a newer Kindle format (KF8 / AZW3). Convert it to EPUB (for example with Calibre) and import it again.'};rc.innerHTML=`<p class="rmsg">${MSG[err&&err.message]||'This file could not be opened. It may be damaged or protected.'}</p>`;return}
 if(R.kind==='flow')R.n=R.ch.length;
 const l=b.loc||{};go(l.c||0,l.f||0)}
function go(c,f=0,hl){if(!R||R.dead)return;R.kind==='page'?showPage(c):showCh(c,f,hl)}
async function showCh(i,f=0,hl){
 i=Math.max(0,Math.min(R.n-1,i));R.c=i;const h=R.cache[i]??=await R.ch[i].get();
 rc.innerHTML=`<article>${h}${i<R.n-1?'<p class="nx"><button class="sg-btn" data-nx>Next section<i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button></p>':''}</article>`;
 requestAnimationFrame(()=>{rc.scrollTop=f*(rc.scrollHeight-rc.clientHeight);if(hl)mark(hl);upd()})}
async function showPage(i){i=Math.max(0,Math.min(R.n-1,i));R.c=i;R.f=0;try{await R.page(i)}catch(e){rc.innerHTML='<p class="rmsg">Could not show this page.</p>'}upd()}
function mark({q,k}){const w=document.createTreeWalker(rc,NodeFilter.SHOW_TEXT),lq=q.toLowerCase();let n,c=0;while(n=w.nextNode()){const t=n.nodeValue.toLowerCase();let p=-1;while((p=t.indexOf(lq,p+1))>=0){if(c++===k){const r=document.createRange();r.setStart(n,p);r.setEnd(n,p+q.length);const m=document.createElement('mark');try{r.surroundContents(m);m.scrollIntoView({block:'center'})}catch(e){}return}}}}
const chTitle=()=>{let t='';R.toc.forEach(e=>{if(e.c<=R.c)t=e.t});return t||(R.kind==='flow'&&R.n>1?'Section '+(R.c+1):'')};
function upd(){
 if(!R||R.dead)return;
 if(R.kind==='flow'){const m=rc.scrollHeight-rc.clientHeight;R.f=m>4?Math.min(1,rc.scrollTop/m):1;R.g=Math.min(1,(R.c+R.f)/R.n)}else R.g=(R.c+1)/R.n;
 $('#r-sl').value=Math.round(R.g*1000);$('.rprog i').style.width=(R.g*100)+'%';
 const t=chTitle();$('#r-st').textContent=R.kind==='page'?`Page ${R.c+1} of ${R.n}${t?' · '+t:''}`:`${t?t+' · ':''}${Math.round(R.g*100)}%`;
 const sv=(R.b.marks||[]).some(m=>m.c===R.c&&Math.abs(m.f-R.f)<.03),mk=$('#r-mk');mk.setAttribute('aria-pressed',String(sv));mk.querySelector('.lbl').textContent=sv?'Saved':'Bookmark';
 clearTimeout(pt);pt=setTimeout(persist,400)}
function persist(){
 if(!R||R.dead)return;const b=R.b;b.loc={c:R.c,f:R.f};b.rp=Math.round(R.g*100);
 if(R.kind==='page'){b.pages=R.n;b.read=R.c+1}
 if(b.status==='want'&&b.rp>0)b.status='reading';
 if(R.g>=.985&&b.status!=='done'){b.status='done';b.fin=today();if(b.pages)b.read=b.pages}
 save()}
function closeReader(){clearTimeout(pt);persist();rd.hidden=true;document.body.style.overflow='';R=null;view()}
const nav=d=>{if(!R||R.dead)return;R.kind==='page'?showPage(R.c+d):showCh(R.c+d,0)};
