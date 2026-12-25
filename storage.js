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
 saveP(){localStorage.setItem('issue-progress',JSON.stringify(progress));window.IssueSync?.queue()},
 saveM(){meta.syncUpdatedAt=Date.now();localStorage.setItem('issue-meta',JSON.stringify(meta));window.IssueSync?.queue()},
 setProg(k,patch){progress[k]={...progress[k],...patch,t:Date.now()};this.saveP()},
 cloudSnapshot(){
  const clean=o=>{const out={};if(o&&typeof o==='object'&&!Array.isArray(o))for(const k of Object.keys(o))if(!['__proto__','prototype','constructor'].includes(k))out[k]=o[k];return out};
  const m=clean(meta);
  return {progress:clean(progress),meta:{fav:clean(m.fav),status:clean(m.status),lib:clean(m.lib),prefs:clean(m.prefs),syncUpdatedAt:Number(m.syncUpdatedAt)||0}};
 },
 mergeCloud(remote){
  const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
  const clean=o=>{const out={};if(record(o))for(const k of Object.keys(o))if(!['__proto__','prototype','constructor'].includes(k))out[k]=o[k];return out};
  if(!record(remote))return;
  const incoming=record(remote.progress)?remote.progress:{};
  for(const k of Object.keys(incoming)){
   if(['__proto__','prototype','constructor'].includes(k)||!record(incoming[k]))continue;
   const a=progress[k],b=incoming[k],at=Number(a?.t)||0,bt=Number(b.t)||0;
   if(!record(a)||bt>at)progress[k]=clean(b);
  }
  const rm=record(remote.meta)?remote.meta:{},localStamp=Number(meta.syncUpdatedAt)||0,remoteStamp=Number(rm.syncUpdatedAt)||0;
  const fields=['fav','status','lib','prefs'];
  if(localStamp&&remoteStamp&&remoteStamp>localStamp){
   for(const k of fields)meta[k]=clean(rm[k]);
  }else{
   for(const k of fields){
    const target=record(meta[k])?clean(meta[k]):{},source=record(rm[k])?rm[k]:{};
    for(const key of Object.keys(source))if(!['__proto__','prototype','constructor'].includes(key)&&!Object.prototype.hasOwnProperty.call(target,key))target[key]=source[key];
    meta[k]=target;
   }
  }
  meta.syncUpdatedAt=Math.max(localStamp,remoteStamp);
  localStorage.setItem('issue-progress',JSON.stringify(progress));
  localStorage.setItem('issue-meta',JSON.stringify(meta));
 },
 inLib:id=>meta.lib[id]!==false,
 getFiles:k=>tx('readonly',o=>o.get(k)),
 async putFiles(k,f){await tx('readwrite',o=>o.put(f,k));meta.imports[k]=Date.now();this.saveM()},
 async delFiles(k){await tx('readwrite',o=>o.delete(k));delete meta.imports[k];this.saveM()},
 keys:()=>tx('readonly',o=>o.getAllKeys()),
 async sizes(){const d=await db;return new Promise(ok=>{const out={},c=d.transaction('files').objectStore('files').openCursor();c.onsuccess=()=>{const cur=c.result;if(!cur)return ok(out);out[cur.key]=(cur.value||[]).reduce((a,f)=>a+f.size,0);cur.continue()};c.onerror=()=>ok(out)})},
 exportJSON:()=>JSON.stringify({app:'ISSUE.',version:'3.9.2',progress,meta},null,1),
 importJSON(txt){
  const j=JSON.parse(txt);
  const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
  if(!record(j)||j.app!=='ISSUE.'||!record(j.progress)||('meta'in j&&!record(j.meta)))throw Error('Not a valid ISSUE. backup file.');
  const safeKeys=o=>Object.keys(o).filter(k=>k!=='__proto__'&&k!=='prototype'&&k!=='constructor');
  const copyRecord=o=>{const out={};for(const k of safeKeys(o))out[k]=o[k];return out};
  const backupProgress=j.progress;
  let added=0,updated=0;
  for(const k of safeKeys(backupProgress)){
   const incoming=backupProgress[k];
   if(!record(incoming))continue;
   const current=progress[k];
   if(!record(current)){progress[k]=copyRecord(incoming);added++;continue}
   const incomingTime=Number(incoming.t),currentTime=Number(current.t);
   if(Number.isFinite(incomingTime)&&(!Number.isFinite(currentTime)||incomingTime>currentTime)){
    progress[k]=copyRecord(incoming);updated++;
   }
  }
  const incomingMeta=record(j.meta)?j.meta:{};
  const mergeMissing=(current,incoming)=>{
   const out=record(current)?copyRecord(current):{};
   if(record(incoming))for(const k of safeKeys(incoming))if(!Object.prototype.hasOwnProperty.call(out,k))out[k]=incoming[k];
   return out;
  };
  meta=record(meta)?meta:{};
  // Keep this device's existing favourites, statuses, library choices and preferences.
  // Restore backup values only for entries that are not already present locally.
  for(const key of ['fav','status','lib','prefs'])meta[key]=mergeMissing(meta[key],incomingMeta[key]);
  // Import timestamps describe local file imports; retain the newest known timestamp.
  const localImports=record(meta.imports)?copyRecord(meta.imports):{};
  const backupImports=record(incomingMeta.imports)?incomingMeta.imports:{};
  for(const k of safeKeys(backupImports)){
   const next=Number(backupImports[k]),current=Number(localImports[k]);
   if(!Object.prototype.hasOwnProperty.call(localImports,k)||(Number.isFinite(next)&&(!Number.isFinite(current)||next>current)))localImports[k]=backupImports[k];
  }
  meta.imports=localImports;
  // Preserve unknown/future metadata fields without replacing local values.
  for(const k of safeKeys(incomingMeta)){
   if(['fav','status','lib','prefs','imports','worker'].includes(k))continue;
   if(!Object.prototype.hasOwnProperty.call(meta,k))meta[k]=incomingMeta[k];
  }
  if(!meta.worker&&incomingMeta.worker)meta.worker=incomingMeta.worker;
  this.saveP();this.saveM();
  return {added,updated};
 }
}})();
