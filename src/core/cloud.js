/**
 * Firebase layer: connection settings, account actions and live sync.
 *
 * Database layout (see data/database.rules.json, which enforces who may read and write what):
 *   /appConfig                  firebaseConfig published by the administrator (anyone may read it)
 *   /profiles/<uid>             name, email, headline, location, bio, photo, dates, counts
 *   /users/<uid>/books/<id>     one book (everything except the cover image)
 *   /users/<uid>/covers/<id>    the cover thumbnail of a book (data URL), kept apart so a
 *                               progress update never re-uploads it
 *   /users/<uid>/prefs          yearly goal, reader settings, look (theme, accent, motion)
 *
 * Book files stay in this browser (IndexedDB). Only the list, progress and notes are synced.
 *
 * Needs the Firebase compat scripts from index.html (window.firebase) and app-config.js.
 */

const cloud={cfg:null,source:'',auth:null,db:null,user:null,uid:'',status:'idle',profile:null,members:null,membersErr:false,published:null};

/* ---------- connection settings ---------- */

const cfgClean=o=>{const c={};FB_FIELDS.forEach(([k])=>{const v=o&&typeof o[k]==='string'?o[k].trim():'';if(v)c[k]=v});return c};
const cfgOk=c=>FB_FIELDS.every(([k,,req])=>!req||c[k]);
const cfgMissing=c=>FB_FIELDS.filter(([k,,req])=>req&&!c[k]).map(f=>f[1]);

/* Reads the snippet copied from the Firebase console (a JS object or JSON) into a config object. */
function cfgParse(text){
 const o={},re=/["']?([A-Za-z]+)["']?\s*:\s*["'`]([^"'`]+)["'`]/g;let m;
 while((m=re.exec(String(text||''))))o[m[1]]=m[2];
 return cfgClean(o)}

/* Local override first (set by the administrator on this browser), then the config the
   administrator published to the database (public read through the REST address). */
async function cfgLoad(){
 try{const c=cfgClean(JSON.parse(localStorage.getItem(CFG_KEY)||'null'));if(cfgOk(c))return{cfg:c,source:'browser'}}catch(e){}
 try{
  const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),7000);
  const r=await fetch(DB_URL+'/appConfig.json',{cache:'no-store',signal:ctl.signal});clearTimeout(t);
  if(r.ok){const c=cfgClean(await r.json());if(cfgOk(c))return{cfg:c,source:'published'}}
 }catch(e){}
 return{cfg:null,source:''}}

const cfgSaveLocal=c=>localStorage.setItem(CFG_KEY,JSON.stringify(cfgClean(c)));
const cfgResetLocal=()=>{try{localStorage.removeItem(CFG_KEY)}catch(e){}};

function cloudInit(cfg){
 if(!window.firebase||!firebase.initializeApp)throw new Error('sdk');
 if(!firebase.apps.length)firebase.initializeApp(cfg);
 cloud.cfg=cfg;cloud.auth=firebase.auth();cloud.db=firebase.database()}

/* ---------- roles and messages ---------- */

const isAdmin=u=>!!u&&!!u.emailVerified&&String(u.email||'').toLowerCase()===ADMIN_EMAIL;

const AUTH_MSG={
 'auth/invalid-email':'That email address does not look right.',
 'auth/missing-email':'Enter your email.',
 'auth/user-not-found':'No account uses this email. Create one first.',
 'auth/wrong-password':'The password is not correct.',
 'auth/invalid-credential':'The email or password is not correct.',
 'auth/invalid-login-credentials':'The email or password is not correct.',
 'auth/email-already-in-use':'An account with this email already exists. Sign in instead.',
 'auth/weak-password':'Choose a stronger password (at least 8 characters).',
 'auth/too-many-requests':'Too many attempts. Wait a few minutes and try again.',
 'auth/network-request-failed':'No connection. Check your internet and try again.',
 'auth/operation-not-allowed':'Email and password sign-in is not turned on in the Firebase console yet.',
 'auth/configuration-not-found':'Sign-in is not set up in this Firebase project yet. Open Authentication in the console and choose Get started.',
 'auth/invalid-api-key':'The API key in the connection settings is not valid.',
 'auth/api-key-not-valid.-please-pass-a-valid-api-key.':'The API key in the connection settings is not valid.',
 'auth/user-disabled':'This account has been turned off.',
 'auth/requires-recent-login':'For your safety, enter your password again and retry.',
 'auth/user-token-expired':'Your session ended. Sign in again.',
 'PERMISSION_DENIED':'The database refused this. The security rules may not be published yet.'
};
const authMsg=e=>AUTH_MSG[e&&(e.code||e.message)]||(e&&/permission_denied/i.test(e.message||'')?AUTH_MSG.PERMISSION_DENIED:'Something went wrong. Try again.');

/* ---------- account actions ---------- */

const acct={
 async signUp(name,email,pw){
  const c=await cloud.auth.createUserWithEmailAndPassword(email,pw);
  try{await c.user.updateProfile({displayName:name})}catch(e){}
  try{await c.user.sendEmailVerification()}catch(e){}
  return c.user},
 signIn:(email,pw)=>cloud.auth.signInWithEmailAndPassword(email,pw),
 signOut:()=>cloud.auth.signOut(),
 resetPassword:email=>cloud.auth.sendPasswordResetEmail(email),
 resendVerification:()=>cloud.auth.currentUser.sendEmailVerification(),
 /* After the person opens the link in the email, the cached user is out of date: reload it and
    refresh the token, because the database rules read email_verified from the token. */
 async refresh(){const u=cloud.auth.currentUser;if(!u)return null;await u.reload();if(u.emailVerified)await u.getIdToken(true);return u},
 async reauth(pw){const u=cloud.auth.currentUser;await u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email,pw))},
 async changePassword(current,next){await acct.reauth(current);await cloud.auth.currentUser.updatePassword(next)}
};

/* ---------- profile ---------- */

const profRef=()=>cloud.db.ref('profiles/'+cloud.uid);

/* Creates the profile on first sign-in and stamps the last visit. */
async function profileEnsure(u){
 const r=cloud.db.ref('profiles/'+u.uid),SV=firebase.database.ServerValue.TIMESTAMP;
 let p=(await r.once('value')).val();
 if(!p)await r.set({name:(u.displayName||u.email.split('@')[0]).slice(0,60),email:u.email,createdAt:SV,lastSeen:SV});
 else await r.update({email:u.email,lastSeen:SV});
 return(await r.once('value')).val()||{}}

const profileSave=patch=>{
 const p=tidy(patch)||{};
 /* empty strings are removed so the profile has no blank fields */
 Object.keys(patch).forEach(k=>{if(patch[k]===''||patch[k]==null)p[k]=null});
 return profRef().update(p)};

/* ---------- live sync of the library and preferences ---------- */

/* Drops what the database may drop or the app treats as empty (null, empty strings, arrays and
   objects) and sorts keys, so a local object and the copy that came back compare equal. */
function tidy(v){
 if(Array.isArray(v)){const a=v.map(tidy).filter(x=>x!==undefined);return a.length?a:undefined}
 if(v&&typeof v==='object'){const o={};Object.keys(v).sort().forEach(k=>{const t=tidy(v[k]);if(t!==undefined)o[k]=t});return Object.keys(o).length?o:undefined}
 if(v===null||v===undefined||v===''||(typeof v==='number'&&!isFinite(v)))return undefined;
 return v}
const sig=v=>JSON.stringify(tidy(v)??null);
const byId=a=>{const o={};a.forEach(b=>{o[b.id]=b});return o};
const stamp=b=>parseInt(String(b.id).slice(1,14))||0;
const split=b=>{const{cover,...rest}=b;return[rest,cover||'']};

let base={},basePrefs=null,sent={n:-1,d:-1},pushT=0,prefT=0,remoteApply=false,firstRemote=true,gotData=false,onFirstData=null;

/* A book as it comes back from the database: arrays are real arrays again, defaults filled in. */
function normBook(b,id,cover){
 const n={...b,id},arr=v=>Array.isArray(v)?v.filter(x=>x!=null):v&&typeof v==='object'?Object.values(v):[];
 n.shelves=arr(b.shelves);if(b.marks)n.marks=arr(b.marks);
 n.title=String(b.title||'');n.author=String(b.author||'');n.genre=b.genre||'';n.format=b.format||'';n.fin=b.fin||'';
 if(cover)n.cover=cover;
 return n}

function syncFail(e){
 cloud.status='error';paintSync();
 if(!syncFail.shown){syncFail.shown=1;try{SGS.toast({type:'danger',title:'Not syncing',message:authMsg(e),key:'sync',sticky:true})}catch(x){}}}

function paintSync(){
 const L={live:['ok','Synced'],offline:['warn','Offline'],error:['danger','Not syncing'],idle:['plain','Connecting…']}[cloud.status]||['plain','…'];
 document.querySelectorAll('[data-sync]').forEach(b=>{b.className='sg-badge '+L[0];b.textContent=L[1]})}

const cacheKey=()=>'spine-books:'+cloud.uid;
function cacheBooks(){try{localStorage.setItem(cacheKey(),JSON.stringify(books))}catch(e){}}

/* Sends only what changed since the last state we saw in the database. */
function pushBooks(){
 pushT=0;if(!cloud.uid||!cloud.db)return;
 const loc=byId(books),up={};let any=false;
 for(const id in loc){
  const[r,c]=split(loc[id]),old=base[id],[r0,c0]=old?split(old):[null,''];
  if(sig(r)!==sig(r0)){up['books/'+id]=tidy(r);any=true}
  if(c!==c0){up['covers/'+id]=c||null;any=true}}
 for(const id in base)if(!loc[id]){up['books/'+id]=null;if(base[id].cover)up['covers/'+id]=null;any=true}
 if(any){base=byId(JSON.parse(JSON.stringify(books)));cloud.db.ref('users/'+cloud.uid).update(up).catch(syncFail)}
 /* counts for the administrator's member list */
 const d=books.filter(b=>b.status==='done').length;
 if(sent.n!==books.length||sent.d!==d){sent={n:books.length,d};profRef().update({books:books.length,finished:d,lastSeen:firebase.database.ServerValue.TIMESTAMP}).catch(()=>{})}}

function cloudSave(){if(!cloud.uid||remoteApply)return;clearTimeout(pushT);pushT=setTimeout(pushBooks,700)}

const prefsNow=()=>({goal,rs:{...RS},look:(()=>{const a=SGS.appearance.get();return{theme:a.theme,accent:a.accent,motion:a.motion}})()});

function pushPrefs(){
 prefT=0;if(!cloud.uid||!cloud.db)return;
 const p=tidy(prefsNow());if(sig(p)===sig(basePrefs))return;
 basePrefs=p;cloud.db.ref('users/'+cloud.uid+'/prefs').set(p).catch(syncFail)}

function prefsSoon(){if(!cloud.uid||remoteApply)return;clearTimeout(prefT);prefT=setTimeout(pushPrefs,600)}

/* One listener on the whole user node, so books, covers and prefs always arrive together. */
function onRemote(snap){
 const v=snap.val()||{},rb=v.books||{},rc=v.covers||{},rem={};
 for(const id in rb)rem[id]=normBook(rb[id],id,rc[id]);
 /* local edits that are not sent yet win; everything else follows the database */
 const loc=byId(books),merged={...rem};
 for(const id in loc)if(sig(loc[id])!==sig(base[id]))merged[id]=loc[id];
 for(const id in base)if(!loc[id])delete merged[id];
 base=JSON.parse(JSON.stringify(rem));
 const next=Object.values(merged).sort((a,b)=>stamp(a)-stamp(b)),changed=sig(next)!==sig(books);
 let prefsChanged=false;
 if(v.prefs&&!prefT&&sig(v.prefs)!==sig(basePrefs)){
  basePrefs=tidy(v.prefs);remoteApply=true;
  try{
   if(v.prefs.goal)goal=Math.max(1,+v.prefs.goal||goal);
   try{localStorage.setItem('spine-goal',goal)}catch(e){}
   if(v.prefs.rs)Object.assign(RS,v.prefs.rs);
   if(v.prefs.look)SGS.appearance.set(v.prefs.look);
   applyRS();
  }finally{remoteApply=false}
  prefsChanged=true}
 if(changed){books=next;cacheBooks()}
 cloud.status='live';paintSync();
 if(firstRemote){firstRemote=false;gotData=true;if(!v.prefs)prefsSoon();if(onFirstData)onFirstData()}
 else if(changed||prefsChanged)refreshView()}

/* Redraws after a remote change, unless the person is typing or a dialog is open. */
function refreshView(){
 const a=document.activeElement,typing=a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName);
 if(typing||document.querySelector('dialog[open]')||!rd.hidden)return;
 view()}

let L=[];
function listen(ref,fn,err){ref.on('value',fn,err||syncFail);L.push([ref,fn])}
function unlisten(){L.forEach(([r,f])=>{try{r.off('value',f)}catch(e){}});L=[]}

function cloudStart(u){
 cloud.user=u;cloud.uid=u.uid;firstRemote=true;gotData=false;base={};basePrefs=null;sent={n:-1,d:-1};cloud.status='idle';
 /* what this browser had last time shows at once; the database then takes over */
 try{books=JSON.parse(localStorage.getItem(cacheKey())||'[]');base=byId(JSON.parse(JSON.stringify(books)))}catch(e){books=[]}
 const root=cloud.db.ref('users/'+u.uid);
 listen(root,onRemote);
 listen(cloud.db.ref('.info/connected'),s=>{if(cloud.status!=='error'){cloud.status=s.val()?'live':'offline';paintSync()}},()=>{});
 listen(profRef(),s=>{cloud.profile=s.val()||{};paintAccount()},()=>{})}

function cloudStop(){
 clearTimeout(pushT);clearTimeout(prefT);unlisten();
 cloud.user=null;cloud.uid='';cloud.profile=null;cloud.members=null;cloud.published=null;cloud.status='idle';
 books=[];base={};basePrefs=null;LF.clear();syncFail.shown=0}

/* Administrator: live list of members (the rules refuse everyone else). */
function membersStart(){
 cloud.membersErr=false;
 listen(cloud.db.ref('profiles'),s=>{cloud.members=s.val()||{};cloud.membersErr=false;if(typeof paintMembers==='function')paintMembers()},
  ()=>{cloud.membersErr=true;cloud.members={};if(typeof paintMembers==='function')paintMembers()});
 cloud.db.ref('appConfig').once('value').then(s=>{cloud.published=!!s.val();if(typeof paintPublished==='function')paintPublished()}).catch(()=>{cloud.published=null})}

const publishConfig=()=>cloud.db.ref('appConfig').set(cfgClean(cloud.cfg)).then(()=>{cloud.published=true});
const unpublishConfig=()=>cloud.db.ref('appConfig').remove().then(()=>{cloud.published=false});

/* ---------- data tools ---------- */

function backupData(){
 return{app:'bookshelf',version:1,exportedAt:new Date().toISOString(),goal,reader:RS,books}}

/* Adds the books of a backup file that are not in the library yet. Returns how many were added. */
function restoreData(o){
 if(!o||o.app!=='bookshelf'||!Array.isArray(o.books))throw new Error('format');
 const have=new Set(books.map(b=>b.id));let n=0;
 o.books.forEach(b=>{if(b&&b.id&&b.title&&!have.has(b.id)){books.push({...b,hasFile:b.hasFile||false});have.add(b.id);n++}});
 if(n)save();return n}

async function wipeLibrary(){
 clearTimeout(pushT);
 await cloud.db.ref('users/'+cloud.uid).update({books:null,covers:null});
 for(const id of [...LF])try{await fx('del',id)}catch(e){}
 LF.clear();books=[];base={};cacheBooks();
 sent={n:0,d:0};await profRef().update({books:0,finished:0})}

async function deleteAccountNow(){
 const u=cloud.auth.currentUser,uid=u.uid;
 clearTimeout(pushT);clearTimeout(prefT);unlisten();
 await cloud.db.ref('users/'+uid).remove();
 await cloud.db.ref('profiles/'+uid).remove();
 for(const id of [...LF])try{await fx('del',id)}catch(e){}
 try{localStorage.removeItem('spine-books:'+uid)}catch(e){}
 await u.delete()}
