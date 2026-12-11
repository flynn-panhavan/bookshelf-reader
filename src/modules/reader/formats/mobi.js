/**
 * MOBI / PRC / AZW (MOBI 6, PalmDOC compression). KF8 (AZW3), DRM and Huffman
 * compression are rejected with a clear message.
 */

async function mobiParse(blob){
 const buf=await blob.arrayBuffer(),v=new DataView(buf),u=new Uint8Array(buf),nr=v.getUint16(76),off=[];
 for(let i=0;i<nr;i++)off.push(v.getUint32(78+i*8));off.push(buf.byteLength);
 const r0=off[0];
 if(String.fromCharCode(u[r0+16],u[r0+17],u[r0+18],u[r0+19])!=='MOBI')throw new Error('x');
 const hl=v.getUint32(r0+20);
 return{v,u,off,nr,r0,hl,rec:i=>u.subarray(off[i],off[i+1]),comp:v.getUint16(r0),nt:v.getUint16(r0+8),crypt:v.getUint16(r0+12),enc:v.getUint32(r0+28),ver:v.getUint32(r0+36),img:v.getUint32(r0+108),fl:hl>=228?v.getUint16(r0+242):0}}
function mobiMeta(M){
 const{v,u,r0,hl}=M,td=new TextDecoder(M.enc===65001?'utf-8':'windows-1252'),m={};
 try{const no=v.getUint32(r0+84),nl=v.getUint32(r0+88);m.title=td.decode(u.subarray(r0+no,r0+no+nl));
  if(v.getUint32(r0+128)&64){let p=r0+16+hl;if(String.fromCharCode(u[p],u[p+1],u[p+2],u[p+3])==='EXTH'){const n=v.getUint32(p+8);p+=12;
   for(let i=0;i<n;i++){const t=v.getUint32(p),l=v.getUint32(p+4),d=u.subarray(p+8,p+l);
    if(t===100)m.author=td.decode(d);if(t===105)m.genre=td.decode(d);if(t===503)m.title=td.decode(d);if(t===201)m.cover=new DataView(d.buffer,d.byteOffset,4).getUint32(0);p+=l}}}}catch(e){}
 return m}
function mobiImg(M,r){
 if(!(r>=0&&r<M.nr))return'';const b=M.rec(r),t=b[0]===255?'jpeg':b[0]===137?'png':b[0]===71?'gif':'';if(!t)return'';
 let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode.apply(null,b.subarray(i,i+8192));return`data:image/${t};base64,`+btoa(s)}
function trail(d,f){
 const ent=n=>{let b=0,r=0;if(n<=0)return 0;for(;;){const x=d[n-1];r|=(x&127)<<b;b+=7;n--;if((x&128)||b>=28||n===0)return r}};
 let num=0,t=f>>1;while(t){if(t&1)num+=ent(d.length-num);t>>=1}
 if(f&1)num+=(d[d.length-num-1]&3)+1;return num}
function palm(d){
 const o=new Uint8Array(8192);let i=0,n=0;
 while(i<d.length&&n<8100){const c=d[i++];
  if(c===0||(c>8&&c<128))o[n++]=c;
  else if(c<=8){for(let k=0;k<c&&i<d.length;k++)o[n++]=d[i++]}
  else if(c>=192){o[n++]=32;o[n++]=c^128}
  else{const m=((c<<8)|d[i++])&16383,dist=m>>3,len=(m&7)+3;for(let k=0;k<len;k++){o[n]=o[n-dist];n++}}}
 return o.subarray(0,n)}
async function loadMobi(blob){
 const M=await mobiParse(blob);
 if(M.crypt)throw new Error('drm');if(M.ver===8)throw new Error('kf8');if(M.comp!==1&&M.comp!==2)throw new Error(M.comp===17480?'huff':'x');
 const parts=[];let tot=0;
 for(let i=1;i<=M.nt;i++){let d=M.rec(i);d=d.subarray(0,d.length-trail(d,M.fl));if(M.comp===2)d=palm(d);parts.push(d);tot+=d.length}
 const all=new Uint8Array(tot);let p=0;parts.forEach(d=>{all.set(d,p);p+=d.length});
 let s='';for(let i=0;i<all.length;i+=8192)s+=String.fromCharCode.apply(null,all.subarray(i,i+8192));
 const re=/<mbp:pagebreak[^>]*>/gi,P=[0],Q=[];let m;while(m=re.exec(s)){Q.push(m.index);P.push(m.index+m[0].length)}Q.push(s.length);
 const fps=[...new Set([...s.matchAll(/filepos=["']?0*(\d+)/gi)].map(x=>+x[1]))],td=new TextDecoder(M.enc===65001?'utf-8':'windows-1252'),ch=[];R.fp={};
 P.forEach((st,j)=>{
  let piece=s.slice(st,Q[j]);const lo=j?Q[j-1]:0;
  fps.filter(n=>n>=lo&&n<Q[j]).sort((a,b)=>b-a).forEach(n=>{const k=Math.max(0,n-st);piece=piece.slice(0,k)+`<a id="fp${n}"></a>`+piece.slice(k);R.fp['fp'+n]=ch.length});
  const html=td.decode(Uint8Array.from(piece,c=>c.charCodeAt(0))).replace(/<a\s([^>]*?)filepos=["']?0*(\d+)["']?/gi,'<a $1href="#fp$2"');
  if(!html.replace(/<[^>]*>/g,'').trim()&&!/recindex/i.test(html))return;
  const t=((html.match(/<h[1-4][^>]*>([\s\S]*?)<\/h[1-4]>/i)||[])[1]||'').replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim().slice(0,70);
  ch.push({t,get:async n=>{const d=new DOMParser().parseFromString('<body>'+html+'</body>','text/html');
   if(!n)d.querySelectorAll('img[recindex]').forEach(im=>{const u=mobiImg(M,M.img+parseInt(im.getAttribute('recindex'),10)-1);if(u)im.setAttribute('src',u)});
   return clean(d.body,'',null,n)}})});
 if(!ch.length)throw new Error('x');
 R.ch=ch}
