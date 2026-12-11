/**
 * Entry point. Everything else is loaded before this file.
 *
 * Start-up:  settings -> Firebase -> who is signed in?
 *   nobody            sign-in screen
 *   not verified      "check your email" screen
 *   verified          the library (own data, live from the database)
 */

let authWired=false,sessionKey='';

/* Keeps the look and the yearly goal in the account: any appearance change is sent as a preference. */
function wrapAppearance(){
 const a=SGS.appearance,set=a.set,reset=a.reset;
 a.set=function(p){set.call(a,p);prefsSoon()};
 a.reset=function(){reset.call(a);prefsSoon()}}

async function boot(again){
 showAuth(true);authLoading();
 if(!window.firebase||!firebase.initializeApp){authProblem('sdk');return}
 const{cfg,source}=await cfgLoad();
 if(!cfg){authProblem('none');return}
 try{cloudInit(cfg);cloud.source=source}catch(e){authProblem('bad');return}
 if(!authWired){authWired=true;cloud.auth.onAuthStateChanged(handleUser,()=>authProblem('bad'))}
 else handleUser(cloud.auth.currentUser)}

function handleUser(user){
 const key=user?user.uid+(user.emailVerified?':v':':u'):'';
 if(key&&key===sessionKey)return;
 sessionKey=key;
 if(!user){leaveApp();showAuth(true);authForm();return}
 if(!user.emailVerified){showAuth(true);authVerify(user);return}
 startApp(user)}

/* Back to a clean slate when the person signs out. */
function leaveApp(){
 if(cloud.uid)cloudStop();
 tab='all';q='';fmt='';sort='recent';$('#q').value='';
 if(!rd.hidden){rd.hidden=true;document.body.style.overflow='';R=null}
 $('#main').innerHTML='';$('#nav').innerHTML='';$('#goal').innerHTML='';
 const d=$('#dlg');if(d.open)d.close()}

async function startApp(user){
 showAuth(true);authLoading('Opening your library…');
 try{
  cloudStart(user);
  try{LF.clear();(await fx('keys')).forEach(k=>LF.add(k))}catch(e){}
  cloud.profile=await profileEnsure(user);
 }catch(e){
  cloudStop();sessionKey='';authProblem('rules');return}
 /* wait for the first copy from the database (or four seconds, then use this browser's copy) */
 if(!gotData)await new Promise(ok=>{onFirstData=ok;setTimeout(ok,4000)});
 onFirstData=null;
 if(!cloud.uid)return;
 if(isAdmin(user))membersStart();
 showAuth(false);paintAccount();paintSync();view();
 offerLegacyBooks()}

/* Books saved in this browser before accounts existed are offered once, to the first account. */
async function offerLegacyBooks(){
 const mine='spine-legacy:'+cloud.uid;let old=[];
 try{if(localStorage.getItem(mine)||localStorage.getItem('spine-legacy-done'))return;old=JSON.parse(localStorage.getItem('spine-books')||'[]')}catch(e){return}
 const have=new Set(books.map(b=>b.id)),add=old.filter(b=>b&&b.id&&b.title&&!have.has(b.id));
 if(!add.length)return;
 const ok=await SGS.confirm({title:'Add the books saved in this browser?',message:`${add.length} ${add.length===1?'book was':'books were'} saved here before accounts. Add ${add.length===1?'it':'them'} to your library so ${add.length===1?'it syncs':'they sync'} to every device?`,confirmText:'Add books',cancelText:'Not now',icon:'book'});
 try{localStorage.setItem(mine,'1');if(ok)localStorage.setItem('spine-legacy-done','1')}catch(e){}
 if(!ok||!cloud.uid)return;
 add.forEach(b=>{books.push(b);if(b.hasFile&&!LF.has(b.id))b.hasFile=false});
 save();view();toast(add.length+(add.length===1?' book added':' books added'),'They now sync to your account.')}

document.addEventListener('DOMContentLoaded',()=>{wrapAppearance();boot()});
