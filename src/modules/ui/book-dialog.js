/**
 * Add / edit book dialog.
 */

function edit(id){
 const b=books.find(x=>x.id===id)||{id:'b'+Date.now(),title:'',author:'',pages:0,read:0,genre:'',status:'want',rating:0,fin:'',shelves:[],isNew:1};
 const d=$('#dlg');
 d.innerHTML=`<h2 class="sg-h2">${b.isNew?'Add a book':'Book details'}</h2><div class="dlg-form"><div class="sg-field"><label for="e-t">Title</label><input class="sg-input" id="e-t" value="${esc(b.title)}"></div><div class="sg-field"><label for="e-a">Author</label><input class="sg-input" id="e-a" value="${esc(b.author)}"></div>
 <div class="sg-form-grid cols-2"><div class="sg-field"><label for="e-p">Pages</label><input class="sg-input" id="e-p" type="number" min="0" value="${b.pages||''}"></div><div class="sg-field"><label for="e-r">Pages read</label><input class="sg-input" id="e-r" type="number" min="0" value="${b.read||0}"></div>
 <div class="sg-field"><label for="e-g">Genre</label><input class="sg-input" id="e-g" list="gl" value="${esc(b.genre)}"><datalist id="gl">${[...new Set(CAT.map(c=>c.genre))].map(g=>`<option>${esc(g)}</option>`).join('')}</datalist></div><div class="sg-field"><label for="e-f">Format</label><input class="sg-input" id="e-f" value="${esc(b.format||'')}" placeholder="epub, pdf, mobi…"></div>
 <div class="sg-field"><label for="e-s">Status</label><div class="sg-select" data-sg-native><select id="e-s">${Object.entries(ST).map(([k,v])=>`<option value="${k}" ${k===b.status?'selected':''}>${v}</option>`).join('')}</select></div></div><div class="sg-field"><label for="e-q">Rating</label><div class="sg-select" data-sg-native><select id="e-q"><option value="0">Not rated</option>${[1,2,3,4,5].map(n=>`<option value="${n}" ${n===b.rating?'selected':''}>${'★'.repeat(n)}</option>`).join('')}</select></div></div></div>
 <label class="dlg-check" for="e-v"><input id="e-v" type="checkbox" ${b.fav?'checked':''}> Favorite</label><div class="sg-field"><label for="e-d">Finished on</label><input class="sg-input" id="e-d" type="date" value="${b.fin||''}"></div><div class="sg-field"><label for="e-h">Custom shelves (comma separated)</label><input class="sg-input" id="e-h" value="${esc((b.shelves||[]).join(', '))}" placeholder="Holiday reads, Study"></div>
 ${b.file?`<p class="meta">File: ${esc(b.file)} (${LF.has(b.id)?'saved in this browser so you can read it here':'stored on the device where you imported it'})</p>`:''}
 <p id="e-err" class="sg-field-msg bad" role="alert"></p></div>
 <div class="sg-dlg-actions"><span>${b.isNew?'':'<button class="sg-btn danger-outline" id="e-x" type="button" data-sg-confirm="The book is removed from your library on every device. Its file is deleted from this browser." data-sg-title="Remove this book?" data-sg-tone="danger" data-sg-details="This can\u2019t be undone.|Your other books are not affected." data-sg-confirm-label="Remove book" data-sg-toast-title="Book removed" data-sg-toast="It was taken off your shelves."><i class="fa-solid fa-trash-can" aria-hidden="true"></i>Remove book</button>'}</span><span class="dlg-end"><button class="sg-btn ghost" id="e-c" type="button">Cancel</button> <button class="sg-btn primary" id="e-ok" type="button">Save changes</button></span></div>`;
 d.showModal();
 $('#e-c').onclick=()=>d.close();
 if($('#e-x'))$('#e-x').onclick=()=>{fx('del',b.id).catch(()=>{});LF.delete(b.id);books=books.filter(x=>x.id!==b.id);save();d.close();view()};
 $('#e-ok').onclick=()=>{
  const t=$('#e-t').value.trim();if(!t){$('#e-err').textContent='Enter a title to save this book.';return}
  const pages=+$('#e-p').value||0;let read=+$('#e-r').value||0,st=$('#e-s').value,fin=$('#e-d').value;
  if(pages&&read>=pages)st='done';if(st==='done'){if(pages)read=pages;fin=fin||today()}else fin='';
  if(st==='reading'&&read===0&&!pages)read=0;if(st==='want')read=0;
  const n={...b,title:t,author:$('#e-a').value.trim(),pages,read:Math.min(read,pages||read),genre:$('#e-g').value.trim(),format:$('#e-f').value.trim().toLowerCase(),status:st,fav:$('#e-v').checked,rating:+$('#e-q').value,fin,shelves:$('#e-h').value.split(',').map(s=>s.trim()).filter(Boolean)};delete n.isNew;if(st==='want'||read!==(b.read||0))delete n.rp;
  const i=books.findIndex(x=>x.id===b.id);i<0?books.push(n):books[i]=n;save();d.close();view();toast(b.isNew?'Book added':'Changes saved',t)};
}
