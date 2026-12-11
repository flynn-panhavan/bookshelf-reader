/**
 * Book file storage in IndexedDB. fx('get'|'put'|'del', key, value), fx('keys') lists the stored ids.
 */

const idb=()=>new Promise((ok,no)=>{const r=indexedDB.open('spine-files',1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const fx=async(m,k,v)=>{const d=await idb();return new Promise((ok,no)=>{const t=d.transaction('f',m==='get'||m==='keys'?'readonly':'readwrite'),s=t.objectStore('f'),r=m==='get'?s.get(k):m==='put'?s.put(v,k):m==='keys'?s.getAllKeys():s.delete(k);t.oncomplete=()=>ok(r.result);t.onerror=()=>no(t.error)})};
