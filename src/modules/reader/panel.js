/**
 * Reader side panel: contents, in-book search and bookmarks list.
 */

function panel(m,force){
 if(!rp.hidden&&rp.dataset.m===m&&!force){rp.hidden=true;return}
 rp.hidden=false;rp.dataset.m=m;let h='';
 const tabs=`<div class="sg-seg rp-tabs" role="group" aria-label="Panel">${[['toc','Contents'],['find','Search'],['marks','Bookmarks']].map(([k,l])=>`<button data-p="${k}" aria-pressed="${k===m}">${l}</button>`).join('')}</div>`;
 if(m==='toc')h=R.toc.length?R.toc.map(e=>`<button class="li" data-go="${e.c}">${esc(e.t)}</button>`).join(''):R.kind==='flow'&&R.n>1?R.ch.map((e,i)=>`<button class="li" data-go="${i}">${esc(e.t||'Section '+(i+1))}</button>`).join(''):'<p class="rmut">This book has no table of contents.</p>';
 if(m==='find')h=R.kind==='flow'?'<input id="fq" class="sg-input" type="search" placeholder="Find in this book" aria-label="Find in this book" autocomplete="off"><div id="fr"></div>':'<p class="rmut">Search works in EPUB, MOBI, text, HTML and DOCX books.</p>';
 if(m==='marks'){const l=R.b.marks||[];h=l.length?l.map((x,i)=>`<div class="li2"><button class="li" data-go="${x.c}" data-f="${x.f}">${esc(x.t)}</button><button class="sg-icon-btn" data-del="${i}" aria-label="Remove bookmark"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></div>`).join(''):'<p class="rmut">No bookmarks yet. Use Bookmark to save your place.</p>'}
 rp.innerHTML=tabs+h;if(m==='find')$('#fq').focus()}
async function find(q){
 const out=$('#fr');if(!out)return;if(q.length<2){out.innerHTML='';return}
 out.innerHTML='<p class="rmut">Searching…</p>';const lq=q.toLowerCase(),res=[];
 for(let i=0;i<R.n&&res.length<60;i++){
  if(!R.tx[i]){const d=new DOMParser().parseFromString('<body>'+await R.ch[i].get(1)+'</body>','text/html'),w=document.createTreeWalker(d.body,NodeFilter.SHOW_TEXT),a=[];let n;while(n=w.nextNode())a.push(n.nodeValue);R.tx[i]=a}
  let k=0;R.tx[i].forEach(t=>{const l=t.toLowerCase();let p=-1;while((p=l.indexOf(lq,p+1))>=0){if(res.length<60)res.push({c:i,k,s:t.slice(Math.max(0,p-30),p+q.length+40)});k++}})}
 R.hits=res;R.q=q;out.innerHTML=res.length?res.map((r,j)=>`<button class="li" data-hit="${j}">${esc(r.s)}</button>`).join(''):'<p class="rmut">No results.</p>'}
