/**
 * Small helpers: DOM query ($), HTML escaping, string hash, today’s date, toast.
 */

const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

const hash=s=>[...s].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);

const today=()=>new Date().toISOString().slice(0,10);

/* Answer an action with a Soft Glass toast (SGS loads after the app scripts, so it is only used at event time). */
const toast=(title,message,type='ok')=>{try{window.SGS&&SGS.toast({type,title,message})}catch(e){}};
