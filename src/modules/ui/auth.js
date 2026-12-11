/**
 * Sign-in screens, drawn into #auth-main (Soft Glass auth layout):
 *   authLoading   spinner while the connection starts
 *   authForm      sign in / create account / forgot password
 *   authVerify    "check your email" gate until the address is verified
 *   authProblem   Firebase not reachable, or not connected yet
 *   authSetup     connection settings, behind the administrator email check
 * Also holds the connection-settings form that the Admin page reuses.
 */

const authEl=()=>$('#auth-main');
const showAuth=on=>{$('#auth').hidden=!on;$('#app').hidden=on;if(on)document.title='Bookshelf — sign in';else document.title='Bookshelf — reader and reading list'};

const wrapCard=h=>`<div class="sg-auth-wrap">${h}</div>`;

const field=(id,label,type,auto,extra='')=>`<div class="sg-field" id="w-${id}"><label class="sg-label" for="${id}">${label}</label><input id="${id}" class="sg-input" type="${type}" autocomplete="${auto}" aria-describedby="e-${id}" ${extra}><div class="sg-field-msg bad" id="e-${id}" role="alert" hidden></div></div>`;

function setErr(id,text){
 const e=$('#e-'+id),i=$('#'+id);if(!e||!i)return;
 e.textContent=text||'';e.hidden=!text;i.classList.toggle('is-bad',!!text);i.setAttribute('aria-invalid',String(!!text))}

function authLoading(msg='Connecting…'){
 authEl().innerHTML=wrapCard(`<div class="sg-auth-card auth-center"><span class="sg-spinner" aria-hidden="true"></span><p class="sg-sub">${esc(msg)}</p></div>`)}

/* ---------- sign in and create account ---------- */

function authForm(mode='in'){
 let up=mode==='up';
 authEl().innerHTML=wrapCard(`<div class="sg-tabs" data-i="${up?1:0}" role="tablist" aria-label="Account">
<button type="button" role="tab" id="au-in" aria-selected="${!up}">Sign in</button>
<button type="button" role="tab" id="au-up" aria-selected="${up}">Create account</button></div>
<form class="sg-auth-card" id="au-form" novalidate>
<h1 class="sg-h1 sm" id="au-title"></h1>
<p class="sg-sub" id="au-sub"></p>
<div class="sg-note danger" id="au-err" role="alert" hidden></div>
${field('nm','Full name','text','name','maxlength="60"')}
${field('em','Email','email','email')}
${field('pw','Password','password','current-password')}
${field('pw2','Confirm password','password','new-password')}
<label class="sg-small"><input type="checkbox" id="au-show"> Show password</label>
<button type="button" class="sg-btn ghost sm" id="au-forgot">Forgot password?</button>
<button class="sg-btn primary lg block" type="submit" id="au-submit"></button>
</form>
<button type="button" class="sg-btn ghost sm" id="au-admin"><i class="fa-solid fa-gear" aria-hidden="true"></i> Administrator: connection settings</button>`);
 const err=t=>{const n=$('#au-err');n.textContent=t||'';n.hidden=!t};
 function paint(){
  $('#w-nm').hidden=$('#w-pw2').hidden=!up;$('#au-forgot').hidden=up;
  $('#au-title').textContent=up?'Create your account':'Welcome back';
  $('#au-sub').textContent=up?'We will email you a link to verify your address.':'Sign in to open your library.';
  $('#au-submit').textContent=up?'Create account':'Sign in';
  $('#pw').autocomplete=up?'new-password':'current-password';
  ['nm','em','pw','pw2'].forEach(i=>setErr(i,''));err('');
  $('#au-in').setAttribute('aria-selected',String(!up));$('#au-up').setAttribute('aria-selected',String(up))}
 paint();
 $('#au-in').onclick=()=>{up=false;paint()};
 $('#au-up').onclick=()=>{up=true;paint()};
 $('#au-show').onchange=e=>{$('#pw').type=$('#pw2').type=e.target.checked?'text':'password'};
 $('#au-admin').onclick=()=>authSetup();
 $('#au-forgot').onclick=async()=>{
  const em=$('#em').value.trim();
  if(!em||!$('#em').checkValidity()){setErr('em','Enter your email first.');$('#em').focus();return}
  setErr('em','');SGS.busy($('#au-forgot'),true);
  try{await acct.resetPassword(em);SGS.toast({type:'info',title:'Reset link sent',message:'If an account uses '+em+', an email is on its way.'})}
  catch(e){err(authMsg(e))}
  SGS.busy($('#au-forgot'),false)};
 $('#au-form').onsubmit=async ev=>{
  ev.preventDefault();err('');
  const name=$('#nm').value.trim(),em=$('#em').value.trim(),pw=$('#pw').value;
  const c={nm:up&&!name?'Enter your name.':'',em:!em||!$('#em').checkValidity()?'Enter a valid email.':'',pw:!pw?'Enter your password.':up&&pw.length<8?'Use at least 8 characters.':'',pw2:up&&$('#pw2').value!==pw?'Passwords do not match.':''};
  let first='';Object.keys(c).forEach(k=>{setErr(k,c[k]);if(c[k]&&!first)first=k});
  if(first){$('#'+first).focus();return}
  const b=$('#au-submit');SGS.busy(b,true);
  try{up?await acct.signUp(name,em,pw):await acct.signIn(em,pw)}
  catch(e){
   const code=e&&e.code;
   if(code==='auth/email-already-in-use'||code==='auth/invalid-email')setErr('em',authMsg(e));
   else if(code==='auth/weak-password')setErr('pw',authMsg(e));
   else err(authMsg(e));
   const n=$('#au-form');n.classList.remove('sg-shake');void n.offsetWidth;n.classList.add('sg-shake')}
  SGS.busy(b,false)}}

/* ---------- verify email ---------- */

let verifyTimer=0;
function authVerify(u){
 clearInterval(verifyTimer);
 authEl().innerHTML=wrapCard(`<div class="sg-auth-card">
<span class="sg-icon-chip lg"><i class="fa-solid fa-envelope" aria-hidden="true"></i></span>
<h1 class="sg-h1 sm">Check your email</h1>
<p class="sg-sub">We sent a verification link to <strong>${esc(u.email)}</strong>. Open it, then come back and continue. Look in spam if you cannot find it.</p>
<div class="sg-note" id="vf-msg" role="status" hidden></div>
<button class="sg-btn primary lg block" type="button" id="vf-check">I have verified my email</button>
<button class="sg-btn block" type="button" id="vf-resend"><i class="fa-solid fa-paper-plane" aria-hidden="true"></i> Send the email again</button>
<button class="sg-btn ghost sm" type="button" id="vf-out">Use a different account</button></div>`);
 const msg=(t,tone)=>{const n=$('#vf-msg');if(!n)return;n.textContent=t||'';n.hidden=!t;n.className='sg-note'+(tone?' '+tone:'')};
 async function check(quiet){
  const b=$('#vf-check');if(b&&!quiet)SGS.busy(b,true);
  try{
   const x=await acct.refresh();
   if(x&&x.emailVerified){clearInterval(verifyTimer);handleUser(x);return}
   if(!quiet)msg('Not verified yet. Open the link in the email first, then try again.','warn')}
  catch(e){if(!quiet)msg(authMsg(e),'danger')}
  if(b&&!quiet)SGS.busy(b,false)}
 $('#vf-check').onclick=()=>check(false);
 /* quietly re-check when the person returns to this tab after clicking the link */
 verifyTimer=setInterval(()=>{if(!document.hidden&&$('#vf-check'))check(true);else if(!$('#vf-check'))clearInterval(verifyTimer)},5000);
 let wait=0;
 $('#vf-resend').onclick=async()=>{
  const b=$('#vf-resend');if(wait)return;
  try{await acct.resendVerification();msg('Sent again to '+u.email+'.','ok')}
  catch(e){msg(authMsg(e),'danger');return}
  wait=45;b.disabled=true;
  const t=setInterval(()=>{wait--;if(!$('#vf-resend')){clearInterval(t);return}
   if(wait<=0){clearInterval(t);b.disabled=false;b.innerHTML='<i class="fa-solid fa-paper-plane" aria-hidden="true"></i> Send the email again'}
   else b.textContent='Send again in '+wait+' s'},1000)};
 $('#vf-out').onclick=()=>{clearInterval(verifyTimer);acct.signOut()}}

/* ---------- problems ---------- */

function authProblem(kind){
 const T={
  sdk:['fa-wifi','Cannot reach Firebase','The sign-in service did not load. Check your internet connection and try again.'],
  none:['fa-plug','Not connected yet','Bookshelf is not connected to a Firebase project yet. The administrator needs to add the connection settings.'],
  bad:['fa-triangle-exclamation','Connection problem','Firebase did not accept the connection settings. The administrator can check them below.'],
  rules:['fa-lock','The database did not open','Your account is signed in, but the database refused access. The administrator needs to publish the security rules (data/database.rules.json) in the Firebase console.']}[kind]||[];
 authEl().innerHTML=wrapCard(`<div class="sg-auth-card"><div class="sg-empty"><i class="fa-solid ${T[0]}" aria-hidden="true"></i><b>${T[1]}</b><span>${T[2]}</span><button class="sg-btn" type="button" id="au-retry"><i class="fa-solid fa-rotate" aria-hidden="true"></i> Try again</button></div></div>
${kind==='rules'?'<button type="button" class="sg-btn ghost sm" id="au-out"><i class="fa-solid fa-right-from-bracket" aria-hidden="true"></i> Sign out</button>':'<button type="button" class="sg-btn ghost sm" id="au-admin"><i class="fa-solid fa-gear" aria-hidden="true"></i> Administrator: connection settings</button>'}`);
 $('#au-retry').onclick=()=>location.reload();
 if($('#au-admin'))$('#au-admin').onclick=()=>authSetup();
 if($('#au-out'))$('#au-out').onclick=()=>{acct.signOut().then(()=>location.reload())}}

/* ---------- connection settings ---------- */

/* The form is used here (before anyone can sign in) and on the Admin page. */
function cfgFormHtml(c,extra=''){
 const v=k=>esc(c[k]||FB_DEFAULTS[k]||'');
 return `<form id="cfg-form" class="sg-stack" novalidate>
<div class="sg-field"><label class="sg-label" for="cfg-paste">Paste the config <span class="sg-optional">(optional)</span></label>
<textarea class="sg-input" id="cfg-paste" rows="4" spellcheck="false" placeholder="const firebaseConfig = { apiKey: &quot;…&quot;, … };"></textarea>
<small class="sg-small">In the Firebase console open Project settings, then Your apps, then your web app, and copy firebaseConfig. The fields below fill in for you.</small></div>
<div class="sg-form-grid cols-2">${FB_FIELDS.map(([k,l,req])=>`<div class="sg-field${k==='databaseURL'?' sg-span-all':''}"><label class="sg-label" for="cfg-${k}">${l}${req?'':' <span class="sg-optional">(optional)</span>'}</label><input class="sg-input" id="cfg-${k}" value="${v(k)}" autocomplete="off" spellcheck="false" aria-describedby="e-cfg-${k}"><div class="sg-field-msg bad" id="e-cfg-${k}" role="alert" hidden></div></div>`).join('')}</div>
<div class="sg-form-actions">${extra}<button type="submit" class="sg-btn primary"><i class="fa-solid fa-floppy-disk" aria-hidden="true"></i> Save and reconnect</button></div></form>`}

/* Wires the form. onSave(cfg) runs with a valid config. */
function cfgFormWire(onSave){
 $('#cfg-paste').addEventListener('input',e=>{
  const p=cfgParse(e.target.value);
  if(!p.apiKey)return;
  FB_FIELDS.forEach(([k])=>{if(p[k]){$('#cfg-'+k).value=p[k];setErr('cfg-'+k,'')}});
  SGS.toast({type:'ok',title:'Fields filled in',message:'Check them, then save.',key:'cfgpaste'})});
 $('#cfg-form').addEventListener('submit',ev=>{
  ev.preventDefault();
  const raw={};FB_FIELDS.forEach(([k])=>{raw[k]=$('#cfg-'+k).value});
  const c=cfgClean(raw);if(c.databaseURL)c.databaseURL=c.databaseURL.replace(/\/+$/,'');
  let first='';
  FB_FIELDS.forEach(([k,l,req])=>{
   let t='';
   if(req&&!c[k])t='Enter the '+l.toLowerCase()+'.';
   else if(k==='databaseURL'&&c[k]&&!/^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.(firebaseio\.com|firebasedatabase\.app)$/i.test(c[k]))t='This should look like https://your-project-default-rtdb.firebaseio.com';
   setErr('cfg-'+k,t);if(t&&!first)first='cfg-'+k});
  if(first){$('#'+first).focus();return}
  onSave(c)})}

function authSetup(){
 authEl().innerHTML=wrapCard(`<form class="sg-auth-card" id="gate-form" novalidate>
<span class="sg-icon-chip lg"><i class="fa-solid fa-user-shield" aria-hidden="true"></i></span>
<h1 class="sg-h1 sm">Connection settings</h1>
<p class="sg-sub">Only the administrator can change how Bookshelf connects to Firebase. Enter the administrator email to continue.</p>
${field('gate-em','Administrator email','email','email')}
<button class="sg-btn primary lg block" type="submit">Continue</button>
<button type="button" class="sg-btn ghost sm" id="gate-back">Back</button></form>`);
 $('#gate-back').onclick=()=>boot(true);
 $('#gate-form').onsubmit=ev=>{
  ev.preventDefault();
  const em=$('#gate-em').value.trim().toLowerCase();
  if(em!==ADMIN_EMAIL){setErr('gate-em','This email is not allowed to change these settings.');$('#gate-em').focus();return}
  setErr('gate-em','');authSetupForm()}}

async function authSetupForm(){
 const c=(await cfgLoad()).cfg||{};
 authEl().innerHTML=wrapCard(`<div class="sg-auth-card"><h1 class="sg-h1 sm">Firebase connection</h1>
<p class="sg-sub">These values are saved in this browser. After you sign in as administrator you can publish them so every member connects automatically.</p>
${cfgFormHtml(c,'<button type="button" class="sg-btn ghost" id="cfg-back">Back</button>')}</div>`);
 $('#cfg-back').onclick=()=>boot(true);
 cfgFormWire(cfg=>{cfgSaveLocal(cfg);SGS.toast({type:'ok',title:'Saved',message:'Reconnecting…'});setTimeout(()=>location.reload(),600)})}
