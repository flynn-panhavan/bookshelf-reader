/**
 * EPUB: package parsing, cover thumbnail, spine chapters and table of contents.
 * Needs JSZip.
 */

async function epubParse(blob){
 const z=await JSZip.loadAsync(blob),x=async p=>z.file(p)?z.file(p).async('string'):'',P=t=>new DOMParser().parseFromString(t,'text/xml');
 const rf=P(await x('META-INF/container.xml')).querySelector('rootfile').getAttribute('full-path'),od=dir(rf),o=P(await x(rf)),man={};
 o.querySelectorAll('manifest > item').forEach(i=>man[i.getAttribute('id')]={h:norm(od+decodeURIComponent(i.getAttribute('href'))),p:i.getAttribute('properties')||'',t:i.getAttribute('media-type')||''});
 const sp=[...o.querySelectorAll('spine > itemref')].map(i=>man[i.getAttribute('idref')]).filter(i=>i&&/html|xml/.test(i.t)&&!/ncx/.test(i.t));
 return{z,x,P,o,man,sp}}
const thumb=src=>new Promise(r=>{const i=new Image();i.onload=()=>{const c=document.createElement('canvas'),s=240/i.width;c.width=240;c.height=Math.round(i.height*s);c.getContext('2d').drawImage(i,0,0,c.width,c.height);r(c.toDataURL('image/jpeg',.7))};i.onerror=()=>r('');i.src=src});
async function epubCover(E){const m=Object.values(E.man).find(i=>i.p.includes('cover-image'))||E.man[E.o.querySelector('meta[name=cover]')?.getAttribute('content')],f=m&&E.z.file(m.h);return f?thumb(`data:${m.t||'image/jpeg'};base64,`+await f.async('base64')):''}
async function loadEpub(blob){
 const E=await epubParse(blob),{z,x,P,man,sp}=E;
 R.paths=sp.map(s=>s.h);R.ch=sp.map(s=>({t:'',get:async n=>clean(new DOMParser().parseFromString(await x(s.h),'text/html').body,dir(s.h),z,n)}));
 let toc=[];const nv=Object.values(man).find(i=>i.p.includes('nav')),res=(b,h)=>norm(dir(b)+decodeURIComponent((h||'').split('#')[0]));
 try{if(nv){const d=new DOMParser().parseFromString(await x(nv.h),'text/html');(d.querySelector('nav[epub\\:type=toc]')||d.querySelector('nav')||d).querySelectorAll('a').forEach(a=>toc.push({t:a.textContent.trim().replace(/\s+/g,' '),h:res(nv.h,a.getAttribute('href'))}))}
 else{const nc=Object.values(man).find(i=>/ncx/.test(i.t));if(nc)P(await x(nc.h)).querySelectorAll('navPoint').forEach(n=>toc.push({t:n.querySelector('navLabel text').textContent.trim(),h:res(nc.h,n.querySelector('content').getAttribute('src'))}))}}catch(e){}
 R.toc=toc.map(e=>({t:e.t,c:sp.findIndex(s=>s.h===e.h)})).filter(e=>e.c>=0&&e.t)}
