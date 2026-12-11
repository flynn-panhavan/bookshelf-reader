/**
 * Reader constants, saved reading settings (RS), path helpers and applyRS().
 */

const rd=$('#rd'),rc=$('#rc'),rp=$('#rp'),rs=$('#rs');
const SF={serif:'Georgia,"Times New Roman",serif',sans:'var(--font)'};
const MIME={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',svg:'image/svg+xml',webp:'image/webp'};
const dir=p=>p.includes('/')?p.slice(0,p.lastIndexOf('/')+1):'';
const norm=p=>{const o=[];p.split('/').forEach(s=>{if(s==='..')o.pop();else if(s&&s!=='.')o.push(s)});return o.join('/')};
let RS={fs:19,ff:'serif',lh:1.7,w:680,th:'paper',z:1},R=null,pt,ft;
try{Object.assign(RS,JSON.parse(localStorage.getItem('spine-rs')||'{}'))}catch(e){}
function applyRS(){rd.dataset.th=RS.th;rd.style.setProperty('--fs',RS.fs+'px');rd.style.setProperty('--lh',RS.lh);rd.style.setProperty('--w',RS.w+'px');rd.style.setProperty('--ff',SF[RS.ff]);rs.querySelectorAll('[data-k]').forEach(b=>b.setAttribute('aria-pressed',String(RS[b.dataset.k]==b.dataset.v)));try{localStorage.setItem('spine-rs',JSON.stringify(RS))}catch(e){}try{prefsSoon()}catch(e){}}
