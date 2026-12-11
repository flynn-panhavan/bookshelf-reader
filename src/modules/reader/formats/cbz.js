/**
 * CBZ comics: image pages from a zip. Needs JSZip.
 */

async function loadCbz(blob){
 const z=await JSZip.loadAsync(blob),nm=Object.keys(z.files).filter(n=>/\.(jpe?g|png|webp|gif)$/i.test(n)).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
 if(!nm.length)throw 0;R.kind='page';R.n=nm.length;
 R.page=async i=>{const n=nm[i],u=`data:${MIME[n.split('.').pop().toLowerCase()]};base64,`+await z.file(n).async('base64');rc.innerHTML=`<img class="pg" style="width:${Math.min(rc.clientWidth-24,900)*RS.z}px;max-width:none" src="${u}">`;rc.scrollTop=0}}
