/**
 * Global UI events: clicks, search, filters, Add book and Import files. Account pages have their own events (account.js).
 */

document.addEventListener('click',async e=>{
 const ed=e.target.closest('[data-edit]');if(ed){edit(ed.dataset.edit);return}
 const t=e.target.closest('[data-tab],[data-id],[data-cat]');
 if(e.target.id==='samp'){const y=new Date().getFullYear();[[0,1,5],[7,2,4],[10,4,5],[13,5,3],[17,7,4],[21,9,5],[19,10,4]].forEach(([i,m,r])=>{addCat(i,'done');const b=books[books.length-1];b.read=b.pages;b.rating=r;b.fin=`${y}-${String(m+1).padStart(2,'0')}-15`});addCat(1,'reading');books[books.length-1].read=180;await tour();save();view();toast('Sample library loaded');return}
 if(!t)return;
 if(t.tagName==='A')e.preventDefault();
 if(t.dataset.tab){tab=t.dataset.tab;view()}else if(t.dataset.cat){const c=CAT[+t.dataset.cat];addCat(+t.dataset.cat);view();toast('Added to Want to read',c.title)}else{const k=books.find(x=>x.id===t.dataset.id);k&&LF.has(k.id)?openReader(k.id):edit(t.dataset.id)}});
$('#q').oninput=e=>{q=e.target.value.trim().toLowerCase();if(['stats','rec','profile','settings','admin'].includes(tab))tab='all';view()};
document.addEventListener('change',e=>{const i=e.target.id;if(i==='fmt'){fmt=e.target.value;view()}if(i==='sort'){sort=e.target.value;view()}if(i==='goal-i'){setGoal(e.target.value);view()}if(i==='yr'){yr=+e.target.value;view()}});
$('#addb').onclick=()=>edit();
$('#imp').onchange=async e=>{
 const total=e.target.files.length,zone=$('#impb'),prog=v=>{try{window.SGS&&SGS.upload.progress(zone,v)}catch(x){}};
 for(const[i,f]of[...e.target.files].entries()){
  prog({value:i/total,label:'Importing '+(i+1)+' of '+total+'…'});
  const m=f.name.match(/^(.*?)(?:\.([^.]+))?$/),ext=(m[2]||'file').toLowerCase(),id='b'+Date.now()+i;
  const b={id,title:m[1].replace(/_+/g,' ').replace(/\s+/g,' ').trim()||f.name,author:'',pages:0,read:0,genre:'',format:ext,status:'want',rating:0,fin:'',shelves:[],file:f.name};
  try{await fx('put',id,f);b.hasFile=true;LF.add(id)}catch(x){}
  if(/^(mobi|prc|azw3?)$/.test(ext))try{const M=await mobiParse(f),mm=mobiMeta(M);b.title=mm.title||b.title;b.author=mm.author||'';b.genre=(mm.genre||'').slice(0,24);if(mm.cover!=null)b.cover=await thumb(mobiImg(M,M.img+mm.cover))}catch(x){}
  if(ext==='epub')try{const E=await epubParse(f),g=t=>E.o.getElementsByTagName(t)[0]?.textContent.trim();b.title=g('dc:title')||b.title;b.author=g('dc:creator')||'';b.genre=(g('dc:subject')||'').slice(0,24);b.cover=await epubCover(E)}catch(x){}
  books.push(b)}
 prog(null);const n=e.target.files.length;save();e.target.value='';tab='all';q='';$('#q').value='';view();toast(n==1?'1 book imported':n+' books imported')};
