// Read-only browser folder library. No page data is uploaded or copied into IndexedDB.
const LocalFolderLibrary=(()=>{
 const image=/\.(jpe?g|png|webp|gif|avif)$/i;
 const natural=(a,b)=>a.localeCompare(b,undefined,{numeric:true,sensitivity:'base'});
 let index=new Map(),warnings=[],folder='',rootHandle=null,busy=false,revision=0;
 function build(groups){
  const next=new Map(),errors=[],conflicts=new Set();
  const names=[...new Set(groups.map(g=>g.series))];
  for(const g of groups){
   const candidates=DriveLibrary.candidates(g.series,names);
   if(candidates.length!==1){errors.push(g.series+'/'+g.issue+' (unknown or ambiguous series; keep year or volume in the folder name)');continue}
   const s=candidates[0],valid=nums(s);
   const n=g.direct?(valid.length===1?valid[0]:null):DriveLibrary.number(g.issue)??(valid.length===1?valid[0]:null);
   if(!valid.includes(n)){errors.push(g.series+'/'+g.issue+' (unknown issue number)');continue}
   if(!g.pages.length)continue;
   const k=s.id+':'+n;
   if(next.has(k)||conflicts.has(k)){next.delete(k);conflicts.add(k);errors.push(g.series+'/'+g.issue+' (duplicate issue '+k+')');continue}
   next.set(k,g.pages.slice().sort((a,b)=>natural(a.name,b.name)));
  }
  return {next,errors:[...new Set(errors)]};
 }
 function fromFiles(list){
  const groups=new Map();
  let name='';
  for(const f of list){
   const path=(f.webkitRelativePath||'').split('/');
   if(path.length<3||!image.test(f.name)||path.some(p=>p.startsWith('.')))continue;
   name=path[0];
   const direct=path.length===3;
   if(!direct&&path.length!==4)continue;
   const series=path[1],issue=direct?series:path[2],key=JSON.stringify([series,issue,direct]);
   if(!groups.has(key))groups.set(key,{series,issue,direct,pages:[]});
   groups.get(key).pages.push(f);
  }
  return {groups:[...groups.values()],name:name||'Selected folder'};
 }
 async function fromHandle(handle){
  const groups=[];
  for await(const series of handle.values()){
   if(series.kind!=='directory'||series.name.startsWith('.'))continue;
   const direct=[];
   for await(const issue of series.values()){
    if(issue.name.startsWith('.'))continue;
    if(issue.kind==='file'){if(image.test(issue.name))direct.push(issue);continue}
    const pages=[];
    for await(const f of issue.values())if(f.kind==='file'&&!f.name.startsWith('.')&&image.test(f.name))pages.push(f);
    if(pages.length)groups.push({series:series.name,issue:issue.name,direct:false,pages});
   }
   if(direct.length)groups.push({series:series.name,issue:series.name,direct:true,pages:direct});
  }
  return groups;
 }
 function commit(groups,name,handle){
  const {next,errors}=build(groups);
  index=next;warnings=errors;folder=name;rootHandle=handle;return status();
 }
 function selectFiles(list){
  revision++;busy=false;
  const {groups,name}=fromFiles(list);
  return commit(groups,name,null);
 }
 async function selectHandle(handle){
  const run=++revision;busy=true;
  try{
   const groups=await fromHandle(handle);
   if(run!==revision)throw Error('Folder scan cancelled.');
   return commit(groups,handle.name,handle);
  }finally{if(run===revision)busy=false}
 }
 async function pick(){
  if(!window.showDirectoryPicker)throw Error('Use the compatible folder picker instead.');
  const handle=await window.showDirectoryPicker({mode:'read'});
  return selectHandle(handle);
 }
 async function rescan(){
  if(!rootHandle)throw Error('Select your folder again to refresh.');
  return selectHandle(rootHandle);
 }
 function disconnect(){revision++;index=new Map();warnings=[];folder='';rootHandle=null;busy=false}
 function status(){return {folder,count:index.size,warnings:[...warnings],busy,canRescan:!!rootHandle}}
 function has(k){return index.has(k)}
 async function files(k){return Promise.all((index.get(k)||[]).map(p=>typeof p.getFile==='function'?p.getFile():p))}
 async function firstPage(k){
  const page=index.get(k)?.[0];
  return page?.getFile ? page.getFile() : page;
 }
 return {firstPage,pick,selectFiles,selectHandle,rescan,disconnect,status,has,files};
})();
