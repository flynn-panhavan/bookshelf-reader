/**
 * App state (books, current view, filters, goal), saving, progress helper, shelf filter and catalog add.
 *
 * The library belongs to the signed-in account. It starts empty here; cloud.js fills it from the
 * browser's copy for that account and then from the database.
 */

let books=[],tab='all',q='',fmt='',sort='recent',goal=24,yr=new Date().getFullYear();
try{goal=+localStorage.getItem('spine-goal')||24}catch(e){}

/* Ids of books whose file is stored in this browser (the list itself is synced, the files are not). */
const LF=new Set();

/* Saves the library: the browser's copy for this account now, the database a moment later. */
const save=()=>{cacheBooks();cloudSave()};

function setGoal(n){goal=Math.max(1,+n||24);try{localStorage.setItem('spine-goal',goal)}catch(e){}prefsSoon()}

const pct=b=>b.status==='done'?100:b.rp!=null?b.rp:b.pages?Math.min(100,Math.round(b.read/b.pages*100)):0;

const inShelf=(b,t)=>t==='all'||(t==='fav'?b.fav:t.startsWith('s:')?(b.shelves||[]).includes(t.slice(2)):b.status===t);

function addCat(i,st='want'){const c=CAT[i];books.push({id:'b'+Date.now()+i,title:c.title,author:c.author,pages:c.pages,read:0,genre:c.genre,format:'',status:st,rating:0,fin:'',shelves:[]});save()}
