/**
 * Discover view: recommendations from genres you finish and rate highly.
 */

function vRec(){
 const w={};books.forEach(b=>{if(!b.genre)return;const s=b.status==='done'?(b.rating?b.rating-2:1):b.status==='reading'?1:0;w[b.genre]=(w[b.genre]||0)+s});
 const src={};books.forEach(b=>{if(b.genre&&(b.status==='done'||b.status==='reading')&&b.rating!==1)src[b.genre]=src[b.genre]||b.title});
 const r=CAT.map((c,i)=>({...c,i,s:(w[c.genre]||0)+((hash(c.title)%10)/20)})).filter(c=>!books.some(b=>b.title===c.title)).sort((a,b)=>b.s-a.s).slice(0,6);
 const lead=Object.values(w).some(v=>v>0)?'Picked from the genres you read and rate highly.':'Rate a few finished books and these picks get sharper. For now, here is a mixed set.';
 return `<div class="sg-page-head"><div><h1 class="sg-h1 sm">Discover</h1><p class="sg-sub">${lead}</p></div></div>`+(r.length?`<section class="sg-panel" aria-label="Recommendations"><div class="sg-rows">${r.map(c=>`<div class="sg-row"><div class="t"><b>${esc(c.title)}</b><span class="sg-row-sub meta">${esc(c.author)} · ${c.pages} pages · ${esc(c.genre)}</span>${src[c.genre]&&w[c.genre]>0?`<span class="sg-row-sub meta">Because you read ${esc(src[c.genre])}.</span>`:''}</div><button type="button" class="sg-btn sm" data-cat="${c.i}" aria-label="Add ${esc(c.title)} to want to read">Add to want to read</button></div>`).join('')}</div></section>`:'<div class="sg-empty"><i class="fa-solid fa-compass" aria-hidden="true"></i><b>You have added the whole catalog</b><span>Add your own books to keep going.</span></div>')}
