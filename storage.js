// Keeps v1 keys intact: localStorage 'issue-progress'; IndexedDB 'issue-library' v1, store 'files' ("id:n" -> File[]).
const Store=(()=>{
const rd=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
let progress=rd('issue-progress',{}),meta=rd('issue-meta',{});
meta.fav??={};meta.status??={};meta.lib??={};meta.imports??={};meta.prefs??={};meta.worker??='';
const defaults={mode:'single',fit:'height',dir:'ltr',zoom:1};
const db=new Promise((ok,no)=>{const r=indexedDB.open('issue-library',1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('files'))r.result.createObjectStore('files')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=async(mode,fn)=>{const d=await db;return new Promise((ok,no)=>{const t=d.transaction('files',mode),o=t.objectStore('files'),r=fn(o);t.oncomplete=()=>ok(r&&r.result);t.onerror=()=>no(t.error)})};
return{
 key:(id,n)=>id+':'+n,
 get progress(){return progress},get meta(){return meta},
 prefs:()=>({...defaults,...meta.prefs}),
 saveP(){localStorage.setItem('issue-progress',JSON.stringify(progress))},
 saveM(){localStorage.setItem('issue-meta',JSON.stringify(meta))},
 setProg(k,patch){progress[k]={...progress[k],...patch,t:Date.now()};this.saveP()},
 inLib:id=>meta.lib[id]!==false,
 getFiles:k=>tx('readonly',o=>o.get(k)),
 async putFiles(k,f){await tx('readwrite',o=>o.put(f,k));meta.imports[k]=Date.now();this.saveM()},
 async delFiles(k){await tx('readwrite',o=>o.delete(k));delete meta.imports[k];this.saveM()},
 keys:()=>tx('readonly',o=>o.getAllKeys()),
 async sizes(){const d=await db;return new Promise(ok=>{const out={},c=d.transaction('files').objectStore('files').openCursor();c.onsuccess=()=>{const cur=c.result;if(!cur)return ok(out);out[cur.key]=(cur.value||[]).reduce((a,f)=>a+f.size,0);cur.continue()};c.onerror=()=>ok(out)})},
 exportJSON:()=>JSON.stringify({app:'ISSUE.',version:'2.1.0',progress,meta},null,1),
 importJSON(txt){const j=JSON.parse(txt);if(j.app!=='ISSUE.'||!j.progress)throw Error('Not an ISSUE. backup file.');Object.assign(progress,j.progress);Object.assign(meta,j.meta||{});this.saveP();this.saveM()}
}})();
