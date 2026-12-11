/**
 * Adds the short "Reader tour" sample book.
 */

async function tour(){
 const id='b'+Date.now()+'t',h='<h1>Welcome to the reader</h1><p>This short sample shows how reading works here. Scroll to read. Use the arrow keys, or the Prev and Next buttons, to move around.</p><p>Tap Aa to change the font, text size, spacing, width and theme. Tap Contents to jump around, Search to find words, and Bookmark to save your place. Tap the text to hide the bars and read without distractions.</p><h2>Your own books</h2><p>Import EPUB, MOBI, PDF, DOCX, HTML, TXT, Markdown or CBZ files. They stay in this browser, and Spine remembers where you stopped.</p><p>MOBI, PRC and AZW books open too. Newer AZW3 (KF8) files must be converted to EPUB first.</p>';
 await fx('put',id,new Blob([h],{type:'text/html'}));LF.add(id);books.push({id,title:'Reader tour',author:'Spine',pages:0,read:0,genre:'Guide',format:'html',status:'want',rating:0,fin:'',shelves:[],hasFile:true})}

