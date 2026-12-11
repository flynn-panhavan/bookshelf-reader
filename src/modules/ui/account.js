/**
 * Account pages drawn into #main: Profile, Settings and Admin (administrator only),
 * plus the sidebar user card, the top-bar avatar, and the password dialogs.
 * Each page is a vXxx() that returns HTML and an xxxWire() that attaches its events
 * (view() in shell.js calls both).
 */

/* A saved photo is accepted only as a small JPEG data URL, otherwise initials are shown. */
const safePhoto=p=>typeof p==='string'&&p.length<=60000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p)?p:'';

const nameOf=()=>{const p=cloud.profile||{},u=cloud.user||{};return p.name||u.displayName||String(u.email||'').split('@')[0]};

const ago=t=>{
 if(!t)return'Never';const s=Math.round((Date.now()-t)/1000);if(s<60)return'Just now';
 const m=Math.round(s/60);if(m<60)return m+' min ago';const h=Math.round(m/60);if(h<24)return h+' h ago';
 const d=Math.round(h/24);return d<30?d+(d===1?' day ago':' days ago'):new Date(t).toLocaleDateString()};

/* Sidebar card, top-bar avatar and the Admin menu item follow the signed-in person. */
function paintAccount(){
 const u=cloud.user;if(!u||!$('#side-av'))return;
 const name=nameOf(),photo=safePhoto((cloud.profile||{}).photo);
 ['side-av','top-av'].forEach(id=>SGS.avatar.render($('#'+id),{name,email:u.email,photo}));
 $('#side-name').textContent=name;$('#side-email').textContent=u.email;
 $('#mi-admin').hidden=!isAdmin(u)}

/* ---------- small dialog that asks for passwords ---------- */

function pwDialog({title,intro,fields,confirm,tone,run}){
 return new Promise(res=>{
  const d=$('#dlg');let done=false;
  d.innerHTML=`<h2 class="sg-h2">${esc(title)}</h2><form class="dlg-form" id="pw-form" novalidate><p class="sg-sub">${esc(intro)}</p>${fields.map(f=>field(f.id,f.label,'password',f.auto)).join('')}<div class="sg-note danger" id="pw-err" role="alert" hidden></div><div class="sg-dlg-actions"><button type="button" class="sg-btn ghost" id="pw-c">Cancel</button><button type="submit" class="sg-btn ${tone==='danger'?'danger':'primary'}" id="pw-ok">${esc(confirm)}</button></div></form>`;
  const end=v=>{if(done)return;done=true;d.onclose=null;res(v)};
  d.onclose=()=>end(false);
  $('#pw-c').onclick=()=>d.close();
  $('#pw-form').onsubmit=async ev=>{
   ev.preventDefault();const v={};let bad='';
   fields.forEach(f=>{v[f.id]=$('#'+f.id).value;const t=f.check?f.check(v[f.id],v):(!v[f.id]?'Enter '+f.label.toLowerCase()+'.':'');setErr(f.id,t);if(t&&!bad)bad=f.id});
   if(bad){$('#'+bad).focus();return}
   const b=$('#pw-ok'),n=$('#pw-err');n.hidden=true;SGS.busy(b,true);
   try{await run(v);end(true);d.close()}
   catch(e){n.textContent=authMsg(e);n.hidden=false;SGS.busy(b,false)}};
  d.showModal();$(`#${fields[0].id}`).focus()})}

/* ---------- Profile ---------- */

const profFields=(p,photo)=>[['full name',p.name],['headline',p.headline],['favourite genre',p.genre],['location',p.loc],['about you',p.bio],['photo',photo]];

function vProfile(){
 const u=cloud.user,p=cloud.profile||{},name=nameOf(),photo=safePhoto(p.photo);
 const F=profFields({...p,name},photo),miss=F.filter(f=>!f[1]).map(f=>f[0]),pc=Math.round((F.length-miss.length)/F.length*100);
 const y=String(new Date().getFullYear()),done=books.filter(b=>b.status==='done');
 const since=p.createdAt?new Date(p.createdAt).toLocaleDateString(undefined,{month:'long',year:'numeric'}):'';
 const row=(ic,l,v)=>`<div class="sg-row"><span class="sg-icon-chip sm"><i class="fa-solid ${ic}" aria-hidden="true"></i></span><span class="t">${l}</span><span class="sg-mono sg-row-val">${v}</span></div>`;
 const genres=[...new Set(CAT.map(c=>c.genre))].sort();
 return `<div class="sg-page-head"><div><h1 class="sg-h1 sm">Profile</h1><p class="sg-sub">Your details. Security and data tools are in <a class="sg-link" href="#settings" data-tab="settings">Settings</a>.</p></div></div>
<section class="sg-card sg-hero sg-profile" aria-label="Profile summary"><span class="sg-avatar xl" id="hero-av" aria-hidden="true"></span>
<div><h2 class="sg-profile-name" id="hero-name">${esc(name)}</h2><p class="sg-profile-headline${p.headline?'':' is-empty'}" id="hero-headline">${esc(p.headline||'Add a headline')}</p>
<div class="sg-profile-meta" id="hero-meta">${p.loc?`<span><i class="fa-solid fa-location-dot" aria-hidden="true"></i>${esc(p.loc)}</span>`:''}${since?`<span><i class="fa-solid fa-calendar-check" aria-hidden="true"></i>Member since ${esc(since)}</span>`:''}</div>${p.bio?`<p class="sg-profile-bio" id="hero-bio">${esc(p.bio)}</p>`:''}</div>
<div class="sg-profile-meter"><div class="sg-profile-meter-h"><span>Profile completeness</span><b id="pct">${pc}%</b></div><div class="sg-meter${pc===100?' ok':''}" id="meter" style="--value:${pc}%"><span></span></div><small class="sg-small" id="missing">${miss.length?'Still to add: '+miss.join(', ')+'.':'Your profile is complete.'}</small></div></section>
<div class="sg-grid main-side"><div class="sg-stack"><section class="sg-panel" aria-labelledby="pinfo"><div class="sg-panel-head"><h2 id="pinfo">Personal information</h2></div><div class="sg-panel-body">
<form id="profform" class="sg-stack" novalidate>
<div class="sg-photo-row"><span class="sg-avatar lg" id="form-av" aria-hidden="true"></span><div><strong>Profile photo</strong><div class="sg-small">JPG, PNG or WebP. It is cropped to a square.</div><div class="sg-photo-actions"><button type="button" class="sg-btn sm" id="photo-pick"><i class="fa-solid fa-camera" aria-hidden="true"></i> ${photo?'Change photo':'Upload photo'}</button><button type="button" class="sg-btn ghost sm" id="photo-del" ${photo?'':'hidden'}>Remove</button><input type="file" id="photo-file" accept="image/jpeg,image/png,image/webp" hidden aria-label="Profile photo"></div></div></div>
<div class="sg-form-grid cols-2">
<div class="sg-field"><label for="f-name">Full name</label><input class="sg-input" id="f-name" maxlength="60" autocomplete="name" value="${esc(name)}" required></div>
<div class="sg-field"><label for="f-headline">Headline <span class="sg-optional">(optional)</span></label><input class="sg-input" id="f-headline" maxlength="80" placeholder="e.g. Reads on the morning commute" value="${esc(p.headline||'')}"></div>
<div class="sg-field"><label for="f-genre">Favourite genre</label><div class="sg-select"><select id="f-genre"><option value="" data-icon="book">Not set</option>${genres.map(g=>`<option data-icon="book" ${g===p.genre?'selected':''}>${esc(g)}</option>`).join('')}</select></div></div>
<div class="sg-field"><label for="f-loc">Location <span class="sg-optional">(optional)</span></label><input class="sg-input" id="f-loc" maxlength="80" placeholder="City, Country" value="${esc(p.loc||'')}"></div>
<div class="sg-field sg-span-all"><label for="f-bio">About you <span class="sg-optional">(optional)</span></label><textarea class="sg-input" id="f-bio" rows="4" maxlength="280" placeholder="A short summary of what you like to read.">${esc(p.bio||'')}</textarea><div class="sg-count" id="bio-n" aria-live="polite">${(p.bio||'').length} / 280</div></div>
<div class="sg-form-actions"><button type="submit" class="sg-btn primary"><i class="fa-solid fa-floppy-disk" aria-hidden="true"></i> Save changes</button></div></div></form></div></section></div>
<div class="sg-stack"><section class="sg-panel" aria-labelledby="psnap"><div class="sg-panel-head"><h2 id="psnap">Reading snapshot</h2></div><div class="sg-rows">${row('fa-book','Books in library',books.length)}${row('fa-circle-check','Finished this year',done.filter(b=>(b.fin||'').startsWith(y)).length)}${row('fa-file-lines','Pages in finished books',done.reduce((a,b)=>a+(b.pages||0),0).toLocaleString())}</div></section>
<section class="sg-panel" aria-labelledby="pacct"><div class="sg-panel-head"><h2 id="pacct">Account</h2></div><div class="sg-rows">
<div class="sg-row"><span class="sg-icon-chip sm"><i class="fa-solid fa-envelope" aria-hidden="true"></i></span><span class="t"><strong>Email</strong><small class="sg-row-sub">${esc(u.email)}</small></span><span class="sg-badge ok">Verified</span></div>
<div class="sg-row"><span class="sg-icon-chip sm"><i class="fa-solid fa-id-badge" aria-hidden="true"></i></span><span class="t"><strong>Role</strong><small class="sg-row-sub">${isAdmin(u)?'Can manage the Firebase connection and see members.':'Can use the library and manage their own account.'}</small></span><span class="sg-badge ${isAdmin(u)?'accent':'plain'}">${isAdmin(u)?'Administrator':'Member'}</span></div></div></section></div></div>`}

function profileWire(){
 const photo=()=>safePhoto((cloud.profile||{}).photo);
 const g=id=>$('#'+id).value.trim();
 function paint(){
  const name=g('f-name'),head=g('f-headline'),loc=g('f-loc'),bio=g('f-bio'),genre=$('#f-genre').value;
  ['hero-av','form-av'].forEach(id=>SGS.avatar.render($('#'+id),{name,email:cloud.user.email,photo:photo()}));
  $('#hero-name').textContent=name||'Your name';
  const h=$('#hero-headline');h.textContent=head||'Add a headline';h.classList.toggle('is-empty',!head);
  const since=(cloud.profile||{}).createdAt?new Date(cloud.profile.createdAt).toLocaleDateString(undefined,{month:'long',year:'numeric'}):'';
  $('#hero-meta').innerHTML=(loc?`<span><i class="fa-solid fa-location-dot" aria-hidden="true"></i>${esc(loc)}</span>`:'')+(since?`<span><i class="fa-solid fa-calendar-check" aria-hidden="true"></i>Member since ${esc(since)}</span>`:'');
  const F=profFields({name,headline:head,genre,loc,bio},photo()),miss=F.filter(f=>!f[1]).map(f=>f[0]),pc=Math.round((F.length-miss.length)/F.length*100);
  $('#pct').textContent=pc+'%';$('#meter').style.setProperty('--value',pc+'%');$('#meter').classList.toggle('ok',pc===100);
  $('#missing').textContent=miss.length?'Still to add: '+miss.join(', ')+'.':'Your profile is complete.';
  $('#bio-n').textContent=bio.length+' / 280'}
 paint();
 $('#profform').addEventListener('input',paint);
 $('#f-genre').addEventListener('change',paint);
 $('#photo-pick').onclick=()=>$('#photo-file').click();
 $('#photo-file').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  try{
   const url=await SGS.avatar.fromFile(f);
   if(url.length>60000)throw new Error('size');
   await profileSave({photo:url});
   SGS.toast({type:'ok',title:'Photo updated',key:'photo'});view()}
  catch(x){SGS.toast({type:'danger',title:'Could not use that photo',message:'Choose a JPG, PNG or WebP image under 8 MB.'})}};
 $('#photo-del').onclick=async()=>{
  try{await profileSave({photo:null});SGS.toast({type:'info',title:'Photo removed',message:'Your initials are shown instead.',key:'photo'});view()}
  catch(x){SGS.toast({type:'danger',title:'Could not remove the photo',message:authMsg(x)})}};
 $('#profform').addEventListener('submit',ev=>{
  ev.preventDefault();
  if(!g('f-name')){SGS.toast({type:'warn',title:'Name is required',message:'Enter the name shown on your profile.',key:'prof'});$('#f-name').focus();return}
  SGS.act({button:ev.submitter||$('#profform [type=submit]'),
   run:async()=>{
    await profileSave({name:g('f-name'),headline:g('f-headline'),genre:$('#f-genre').value,loc:g('f-loc'),bio:g('f-bio')});
    try{await cloud.user.updateProfile({displayName:g('f-name')})}catch(e){}},
   success:{title:'Profile saved',message:'Your details are up to date.',key:'prof'},
   error:e=>({title:'Could not save your profile',message:authMsg(e)})
  }).then(r=>{if(r.ok){paintAccount();view()}})})}

/* ---------- Settings ---------- */

function vSettings(){
 const u=cloud.user,RT=[['paper','Paper'],['sepia','Sepia'],['dark','Dark'],['black','Black']];
 return `<div class="sg-page-head"><div><h1 class="sg-h1 sm">Settings</h1><p class="sg-sub">How the app looks and behaves, your security and your data. Your name and photo are on the <a class="sg-link" href="#profile" data-tab="profile">Profile</a> page.</p></div></div>
<section class="sg-group is-caps" aria-labelledby="s-look"><header id="s-look"><i class="fa-solid fa-palette" aria-hidden="true"></i> Appearance</header>
<div class="sg-row"><div><strong>Theme</strong><div class="sg-small">System follows your device.</div></div><div class="sg-seg" role="group" aria-label="Theme"><button type="button" data-sg-theme="system"><i class="fa-solid fa-circle-half-stroke" aria-hidden="true"></i> System</button><button type="button" data-sg-theme="light"><i class="fa-solid fa-sun" aria-hidden="true"></i> Light</button><button type="button" data-sg-theme="dark"><i class="fa-solid fa-moon" aria-hidden="true"></i> Dark</button></div></div>
<div class="sg-row"><div><strong>Accent colour</strong><div class="sg-small">Used for buttons and highlights.</div></div><div class="sg-swatches" role="group" aria-label="Accent colour"><button type="button" class="sg-swatch" data-sg-accent="teal" aria-label="Teal"></button><button type="button" class="sg-swatch" data-sg-accent="terracotta" aria-label="Terracotta"></button><button type="button" class="sg-swatch" data-sg-accent="blue" aria-label="Blue"></button><button type="button" class="sg-swatch" data-sg-accent="lavender" aria-label="Lavender"></button></div></div>
<div class="sg-row"><div><strong>Motion</strong><div class="sg-small">Calm removes bounces and pulses. Your system setting is always respected.</div></div><div class="sg-seg" role="group" aria-label="Motion"><button type="button" data-sg-motion="full">Full</button><button type="button" data-sg-motion="calm">Calm</button></div></div></section>
<section class="sg-group is-caps" aria-labelledby="s-pref"><header id="s-pref"><i class="fa-solid fa-book-open" aria-hidden="true"></i> Reading</header>
<div class="sg-row"><div><label for="pref-goal"><strong>Yearly reading goal</strong></label><div class="sg-small">Books you want to finish this year.</div></div><input class="sg-input pref-num sg-mono" id="pref-goal" type="number" min="1" max="999" value="${goal}"></div>
<div class="sg-row"><div><label for="pref-rth"><strong>Reader theme</strong></label><div class="sg-small">The page colour the reader opens with.</div></div><div class="sg-select pref-sel"><select id="pref-rth">${RT.map(([k,l])=>`<option value="${k}" ${RS.th===k?'selected':''}>${l}</option>`).join('')}</select></div></div></section>
<section class="sg-group is-caps" aria-labelledby="s-sec"><header id="s-sec"><i class="fa-solid fa-shield-halved" aria-hidden="true"></i> Security</header>
<div class="sg-row"><div><strong>Password</strong><div class="sg-small">Signed in as ${esc(u.email)}. Change it any time.</div></div><button class="sg-btn sm" type="button" id="btn-pw"><i class="fa-solid fa-key" aria-hidden="true"></i> Change password</button></div>
<div class="sg-row"><div><strong>Sign out</strong><div class="sg-small">Ends your session on this device. Your library stays in your account.</div></div><button class="sg-btn danger-ghost sm" type="button" data-act="signout" data-sg-confirm="You will need to sign in again to see your library." data-sg-title="Sign out?" data-sg-tone="warn" data-sg-confirm-label="Sign out" data-sg-toast-title="Signed out" data-sg-toast="See you soon."><i class="fa-solid fa-right-from-bracket" aria-hidden="true"></i> Sign out</button></div></section>
<section class="sg-group is-caps" aria-labelledby="s-data"><header id="s-data"><i class="fa-solid fa-database" aria-hidden="true"></i> Data and privacy</header>
<div class="sg-row"><div><strong>Storage</strong><div class="sg-small">Your list, progress and bookmarks sync to your account. Book files stay on the device where you imported them.</div></div><span class="sg-badge plain" data-sync>…</span></div>
<div class="sg-row"><div><strong>Download a backup</strong><div class="sg-small">Your list, progress and bookmarks as a file you keep.</div></div><button class="sg-btn sm" type="button" id="btn-backup"><i class="fa-solid fa-download" aria-hidden="true"></i> Download</button></div>
<div class="sg-row"><div><strong>Restore from a backup</strong><div class="sg-small">Adds the books in a backup file that are not in your library yet.</div></div><button class="sg-btn sm" type="button" id="btn-restore"><i class="fa-solid fa-upload" aria-hidden="true"></i> Choose file</button><input type="file" id="restore-file" accept="application/json,.json" hidden aria-label="Backup file"></div></section>
<section class="sg-group is-danger is-caps" aria-labelledby="s-danger"><header id="s-danger"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i> Danger zone</header>
<div class="sg-row"><div><strong>Reset appearance</strong><div class="sg-small">Back to the system theme, teal accent and full motion.</div></div><button class="sg-btn sm danger-outline" type="button" id="btn-look" data-sg-confirm="Theme, accent colour and motion return to their defaults." data-sg-title="Reset appearance?" data-sg-tone="warn" data-sg-confirm-label="Reset" data-sg-toast-title="Appearance reset" data-sg-toast="Defaults restored."><i class="fa-solid fa-rotate-left" aria-hidden="true"></i> Reset</button></div>
<div class="sg-row"><div><strong>Delete library</strong><div class="sg-small">Removes every book, shelf and bookmark from your account.</div></div><button class="sg-btn sm danger-outline" type="button" id="btn-wipe"><i class="fa-solid fa-eraser" aria-hidden="true"></i> Delete library</button></div>
<div class="sg-row"><div><strong>Delete account</strong><div class="sg-small">Permanently removes your account, profile and library.</div></div><button class="sg-btn sm danger-outline" type="button" id="btn-delacct"><i class="fa-solid fa-trash-can" aria-hidden="true"></i> Delete account</button></div></section>`}

function settingsWire(){
 SGS.appearance.set({});paintSync();
 $('#pref-goal').onchange=e=>{setGoal(e.target.value);e.target.value=goal;view();toast('Goal saved',goal+(goal===1?' book':' books')+' this year')};
 $('#pref-rth').onchange=e=>{RS.th=e.target.value;applyRS();toast('Reader theme saved')};
 $('#btn-look').addEventListener('click',()=>SGS.appearance.reset());
 $('#btn-pw').onclick=async()=>{
  const ok=await pwDialog({title:'Change password',intro:'Enter your current password and choose a new one.',confirm:'Change password',
   fields:[{id:'pw-cur',label:'Current password',auto:'current-password'},
    {id:'pw-new',label:'New password',auto:'new-password',check:v=>v.length<8?'Use at least 8 characters.':''},
    {id:'pw-new2',label:'Confirm new password',auto:'new-password',check:(v,all)=>v!==all['pw-new']?'Passwords do not match.':''}],
   run:v=>acct.changePassword(v['pw-cur'],v['pw-new'])});
  if(ok)SGS.toast({type:'ok',title:'Password changed',message:'Use the new password next time you sign in.'})};
 $('#btn-backup').onclick=()=>{
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(backupData(),null,1)],{type:'application/json'}));
  a.href=url;a.download='bookshelf-backup-'+today()+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
  SGS.toast({type:'ok',title:'Backup downloaded',message:'Keep the file somewhere safe.'})};
 $('#btn-restore').onclick=()=>$('#restore-file').click();
 $('#restore-file').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  try{const n=restoreData(JSON.parse(await f.text()));view();SGS.toast({type:n?'ok':'info',title:n?n+(n===1?' book restored':' books restored'):'Nothing to add',message:n?'They now sync to your account.':'Every book in that file is already in your library.'})}
  catch(x){SGS.toast({type:'danger',title:'Could not read that file',message:'Choose a backup file made by Bookshelf.'})}};
 $('#btn-wipe').onclick=e=>SGS.act({button:e.currentTarget,
  confirm:{title:'Delete your whole library?',message:'Every book, shelf and bookmark is removed from your account.',tone:'danger',typeToConfirm:'DELETE',confirmText:'Delete library',
   details:['This can’t be undone, and it affects every device.','Book files are deleted from this browser.','Your account, profile and settings stay.']},
  run:wipeLibrary,success:{title:'Library deleted',message:'Your account and settings are untouched.'},
  error:x=>({title:'Could not delete the library',message:authMsg(x)}),cancelled:'Nothing was deleted.'}).then(r=>{if(r.ok)view()});
 $('#btn-delacct').onclick=async e=>{
  const btn=e.currentTarget;
  const ok=await pwDialog({title:'Delete your account?',intro:'Enter your password to continue. You will be asked once more before anything is deleted.',confirm:'Continue',tone:'danger',
   fields:[{id:'pw-del',label:'Password',auto:'current-password'}],run:v=>acct.reauth(v['pw-del'])});
  if(!ok)return;
  SGS.act({button:btn,
   confirm:{title:'Delete your account for good?',message:'Your profile, library and settings are erased and you are signed out.',tone:'danger',typeToConfirm:'DELETE',confirmText:'Delete account',
    details:['This can’t be undone.','Every device is signed out.']},
   run:deleteAccountNow,success:{title:'Account deleted',message:'Your data has been removed.'},
   error:x=>({title:'Could not delete the account',message:authMsg(x)}),cancelled:'Nothing was deleted.'})}}

/* ---------- Admin (administrator only) ---------- */

let memQ='',memLimit=20;

function vAdmin(){
 const c=cloud.cfg||{},src=cloud.source==='browser'?'saved in this browser':'published by the administrator';
 return `<div class="sg-page-head"><div><h1 class="sg-h1 sm">Administration</h1><p class="sg-sub">The Firebase connection and the members of this app. Only the administrator account sees this page.</p></div></div>
<section class="sg-panel" aria-labelledby="ad-cfg"><div class="sg-panel-head"><h2 id="ad-cfg">Firebase connection</h2><span class="sg-badge plain" id="ad-pub">Checking…</span></div><div class="sg-panel-body sg-stack">
<p class="sg-small">This browser is using the settings ${src}. Saving here changes this browser. Publishing makes every member’s browser use the settings that are running now, so people do not have to enter anything.</p>
${cfgFormHtml(c,'<button type="button" class="sg-btn" id="cfg-publish"><i class="fa-solid fa-cloud-arrow-up" aria-hidden="true"></i> Publish to all members</button><button type="button" class="sg-btn ghost" id="cfg-unpublish" hidden>Stop publishing</button>'+(cloud.source==='browser'?'<button type="button" class="sg-btn ghost" id="cfg-reset">Use shared settings here</button>':''))}</div></section>
<section class="sg-panel" aria-labelledby="ad-mem"><div class="sg-panel-head"><h2 id="ad-mem">Members</h2><span class="sg-toolbar-count" id="ad-count" role="status"></span></div><div class="sg-panel-body sg-stack"><div class="sg-toolbar"><input class="sg-input grow" id="ad-q" type="search" placeholder="Search by name or email" aria-label="Search members" value="${esc(memQ)}"></div><div id="members"></div></div></section>`}

function paintPublished(){
 const b=$('#ad-pub');if(!b)return;
 const p=cloud.published;
 b.className='sg-badge '+(p?'ok':'plain');b.textContent=p===null?'Unknown':p?'Published':'Not published';
 const u=$('#cfg-unpublish');if(u)u.hidden=!p}

function paintMembers(){
 const box=$('#members');if(!box)return;
 const all=Object.entries(cloud.members||{}).map(([id,m])=>({id,...m})),ql=memQ.toLowerCase();
 const list=all.filter(m=>!ql||[m.name,m.email].join(' ').toLowerCase().includes(ql)).sort((a,b)=>(b.lastSeen||0)-(a.lastSeen||0));
 $('#ad-count').textContent=cloud.members===null?'':list.length+(list.length===1?' member':' members');
 if(cloud.membersErr){box.innerHTML='<div class="sg-note warn" role="alert">The database did not let this account read the member list. Publish data/database.rules.json in the Firebase console, then reload.</div>';return}
 if(!list.length){box.innerHTML=`<div class="sg-empty sm"><i class="fa-solid fa-users" aria-hidden="true"></i><span>${cloud.members===null?'Loading members…':'No member matches this search.'}</span></div>`;return}
 const show=list.slice(0,memLimit);
 box.innerHTML=`<div class="sg-table-wrap"><table class="sg-table"><thead><tr><th scope="col">Member</th><th scope="col">Role</th><th scope="col">Books</th><th scope="col">Last active</th></tr></thead><tbody>${show.map(m=>{
  const adm=String(m.email||'').toLowerCase()===ADMIN_EMAIL;
  return `<tr><td><div class="mem-cell"><span class="sg-avatar sm" aria-hidden="true">${esc(SGS.avatar.initials(m.name,m.email))}</span><span class="t"><strong>${esc(m.name||'No name')}</strong><small class="sg-row-sub">${esc(m.email||'')}</small></span></div></td><td><span class="sg-badge ${adm?'accent':'plain'}">${adm?'Administrator':'Member'}</span></td><td class="sg-mono">${m.books||0}</td><td>${esc(ago(m.lastSeen))}</td></tr>`}).join('')}</tbody></table></div>${list.length>show.length?`<button type="button" class="sg-btn sm" id="ad-more">Show ${Math.min(20,list.length-show.length)} more</button>`:''}`;
 const mo=$('#ad-more');if(mo)mo.onclick=()=>{memLimit+=20;paintMembers()}}

function adminWire(){
 cfgFormWire(c=>{
  cfgSaveLocal(c);SGS.toast({type:'ok',title:'Saved in this browser',message:'Reconnecting…'});setTimeout(()=>location.reload(),600)});
 $('#cfg-publish').onclick=e=>SGS.act({button:e.currentTarget,
  confirm:{title:'Publish these settings?',message:'Every member’s browser will connect with the settings that are running now, unless it has its own saved.',tone:'warn',confirmText:'Publish'},
  run:publishConfig,success:{title:'Published',message:'Members now connect automatically.'},error:x=>({title:'Could not publish',message:authMsg(x)})}).then(paintPublished);
 $('#cfg-unpublish').onclick=e=>SGS.act({button:e.currentTarget,
  confirm:{title:'Stop publishing?',message:'Browsers that have no saved settings will show the setup screen until you publish again.',tone:'warn',confirmText:'Stop publishing'},
  run:unpublishConfig,success:{title:'No longer published'},error:x=>({title:'Could not change this',message:authMsg(x)})}).then(paintPublished);
 const rs=$('#cfg-reset');
 if(rs)rs.onclick=e=>SGS.act({button:e.currentTarget,
  confirm:{title:'Use the shared settings here?',message:'The settings saved in this browser are removed. If nothing is published, this browser shows the setup screen.',tone:'warn',confirmText:'Use shared settings'},
  run:async()=>{cfgResetLocal()},success:{title:'Done',message:'Reconnecting…'}}).then(r=>{if(r.ok)setTimeout(()=>location.reload(),600)});
 $('#ad-q').oninput=e=>{memQ=e.target.value.trim();memLimit=20;paintMembers()};
 paintPublished();paintMembers()}

/* Called by view() after the page HTML is in place. */
function viewDone(){({profile:profileWire,settings:settingsWire,admin:adminWire}[tab]||(()=>{}))()}

/* ---------- user menu and sign out ---------- */

document.addEventListener('click',e=>{
 if(e.target.closest('[data-act="signout"]'))acct.signOut().catch(x=>toast('Could not sign out',authMsg(x),'danger'))});
