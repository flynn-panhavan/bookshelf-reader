/**
 * clean(): turns book HTML into safe HTML (no scripts, styles or remote resources;
 * images inlined as data URIs; internal links rewritten).
 */

async function clean(body,base,z,noImg){
 body.querySelectorAll('script,style,link,iframe,object,embed,form,meta,title,audio,video').forEach(n=>n.remove());
 body.querySelectorAll('svg').forEach(s=>{const i=s.querySelector('image');if(i){const m=document.createElement('img');m.setAttribute('src',i.getAttribute('xlink:href')||i.getAttribute('href')||'');s.replaceWith(m)}else s.remove()});
 body.querySelectorAll('*').forEach(n=>{[...n.attributes].forEach(a=>{if(/^on/i.test(a.name)||/^(style|name|srcset)$/.test(a.name))n.removeAttribute(a.name)});if(n.id)n.id='x-'+n.id;if(n.tagName==='A'){const h=n.getAttribute('href');n.removeAttribute('href');if(h&&!/^[a-z][a-z0-9+.-]*:/i.test(h))n.dataset.h=h[0]==='#'?h:norm(base+decodeURIComponent(h.split('#')[0]))+'#'+(h.split('#')[1]||'')}});
 for(const im of body.querySelectorAll('img')){const a=im.getAttribute('src')||'',p=!noImg&&z&&a&&!/^data:/.test(a)?norm(base+decodeURIComponent(a.split('#')[0])):'',f=p&&z.file(p);if(f)im.setAttribute('src',`data:${MIME[p.split('.').pop().toLowerCase()]||'image/jpeg'};base64,`+await f.async('base64'));else if(!(/^data:/.test(a)&&!noImg))im.remove()}
 return body.innerHTML}
