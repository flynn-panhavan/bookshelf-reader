/**
 * PDF: page rendering and outline. Needs pdf.js.
 */

async function loadPdf(blob){
 pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
 const p=await pdfjsLib.getDocument({data:await blob.arrayBuffer()}).promise;R.kind='page';R.n=p.numPages;
 R.page=async i=>{const pg=await p.getPage(i+1),v1=pg.getViewport({scale:1}),s=Math.min(2.2,(rc.clientWidth-24)/v1.width)*RS.z,d=devicePixelRatio||1,v=pg.getViewport({scale:s*d}),cv=document.createElement('canvas');cv.width=v.width;cv.height=v.height;cv.style.width=v.width/d+'px';await pg.render({canvasContext:cv.getContext('2d'),viewport:v}).promise;rc.replaceChildren(cv);rc.scrollTop=0};
 try{for(const o of await p.getOutline()||[]){let d=o.dest;if(typeof d==='string')d=await p.getDestination(d);if(d)R.toc.push({t:o.title,c:await p.getPageIndex(d[0])})}}catch(e){}}
