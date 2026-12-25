// Public, read-only Google Drive library. The API key is intentionally public;
// restrict it to the Drive API and this site's HTTP referrer in Google Cloud.
const PublicDriveLibrary=(()=>{
 const folderMime='application/vnd.google-apps.folder';
 const image=/\.(jpe?g|png|webp|gif|avif)$/i;
 const natural=(a,b)=>a.localeCompare(b,undefined,{numeric:true,sensitivity:'base'});
 const config=()=>window.ISSUE_PUBLIC_DRIVE||{};
 const apiKey=()=>String(config().apiKey||'').trim();
 const folderId=value=>{
  const t=String(value||'').trim();
  if(/^[\w-]{10,}$/.test(t))return t;
  try{const u=new URL(t);if(u.hostname==='drive.google.com')return u.pathname.match(/\/folders\/([\w-]+)/)?.[1]||''}catch{}
  return '';
 };
 const roots=()=>{
  const c=config(),items=Array.isArray(c.roots)?c.roots:c.root?[c.root]:[];
  return [...new Set(items.map(folderId).filter(Boolean))];
 };
 let index=Object.create(null),skipped=[],busy=false,ready=false,revision=0,lastError='',firstCache=new Map(),childrenCache=new Map(),resourceKeys=new Map();
 if(config().resourceKey&&roots()[0])resourceKeys.set(roots()[0],String(config().resourceKey));
 function status(){
  return {configured:Boolean(apiKey()&&roots().length),connected:ready,busy,count:Object.keys(index).length,skipped:[...skipped],error:lastError,roots:roots()};
 }
 function remember(file){if(file?.id&&file.resourceKey)resourceKeys.set(file.id,file.resourceKey)}
 async function request(path,params={},fileId){
  if(!apiKey())throw Error('Google Drive API key is missing. Add it to drive-public-config.js.');
  const url=new URL('https://www.googleapis.com/drive/v3/'+path);
  for(const [k,v] of Object.entries(params))url.searchParams.set(k,String(v));
  url.searchParams.set('key',apiKey());
  const headers={};
  const rk=fileId&&resourceKeys.get(fileId);
  if(rk)headers['X-Goog-Drive-Resource-Keys']=fileId+'/'+rk;
  let response,lastError;
  for(let attempt=0;attempt<4;attempt++){
   const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),30000);
   try{
    response=await fetch(url.toString(),{headers,cache:'no-store',signal:controller.signal});
    clearTimeout(timeout);
    if(response.ok)break;
    if(![408,429,500,502,503,504].includes(response.status)){
     let detail='';try{const body=await response.json();detail=body.error?.message||''}catch{}
     if(response.status===403)throw Error('Google Drive denied access. Check that the folder is shared as “Anyone with the link” (Viewer), Drive API is enabled, and the API key allows this website. '+detail);
     if(response.status===404)throw Error('The public Drive folder or a file was not found. Check the folder link and sharing permissions. '+detail);
     throw Error('Google Drive API returned HTTP '+response.status+'. '+detail);
    }
    lastError=Error('Google Drive temporarily returned HTTP '+response.status+'.');
   }catch(e){
    clearTimeout(timeout);
    if(e.message.startsWith('Google Drive denied')||e.message.startsWith('The public Drive')||e.message.startsWith('Google Drive API returned'))throw e;
    lastError=e.name==='AbortError'?Error('Google Drive request timed out.'):e;
   }
   if(attempt<3)await new Promise(resolve=>setTimeout(resolve,400*Math.pow(2,attempt)+Math.random()*250));
  }
  if(!response?.ok)throw Error('Google Drive could not load an image after several attempts. '+(lastError?.message||'Check your connection and retry.'));
  return response;
 }
 async function children(id){
  if(!/^[\w-]+$/.test(id))throw Error('Invalid public Drive folder ID.');
  if(childrenCache.has(id))return childrenCache.get(id);
  const task=(async()=>{
   const all=[];let pageToken;
   do{
    const params={q:"'"+id+"' in parents and trashed = false",fields:'nextPageToken,files(id,name,mimeType,resourceKey)',pageSize:'1000',supportsAllDrives:'true',includeItemsFromAllDrives:'true'};
    if(pageToken)params.pageToken=pageToken;
    const data=await (await request('files',params,id)).json();
    for(const f of data.files||[])remember(f);
    all.push(...(data.files||[]));pageToken=data.nextPageToken;
   }while(pageToken);
   return all;
  })();
  childrenCache.set(id,task);
  try{return await task}catch(e){childrenCache.delete(id);throw e}
 }
 async function scan(selectedRoots){
  if(busy)throw Error('A public Drive scan is already running.');
  const selected=[...new Set((selectedRoots||roots()).map(folderId).filter(Boolean))];
  if(!selected.length)throw Error('Add the public Drive folder ID in drive-public-config.js.');
  const run=++revision;busy=true;ready=false;lastError='';childrenCache.clear();firstCache.clear();
  const next=Object.create(null),missing=[],duplicates=new Set(),folders=[],seenFolders=new Set();
  let success=0;
  try{
   for(let j=0;j<selected.length;j++){
    if(run!==revision)throw Error('Public Drive scan cancelled.');
    try{
     const meta=await (await request('files/'+encodeURIComponent(selected[j]),{fields:'id,name,mimeType,resourceKey'},selected[j])).json();
     remember(meta);
     if(meta.mimeType!==folderMime)throw Error('Selected public Drive item is not a folder.');
     const rootFolders=(await children(selected[j])).filter(f=>f.mimeType===folderMime);
     const rootNames=rootFolders.map(f=>f.name);
     const wrapper=rootFolders.find(f=>f.name.trim().toLowerCase()==='series');
     let seriesFolders=rootFolders.filter(f=>f.id!==wrapper?.id);
     if(wrapper){
      const nested=(await children(wrapper.id)).filter(f=>f.mimeType===folderMime);
      seriesFolders.push(...nested);
     }
     // Some libraries have an extra container level named after a story/collection.
     // If its children are recognizable series, index those children instead.
     const expanded=[];
     for(const folder of seriesFolders){
      const nested=(await children(folder.id)).filter(f=>f.mimeType===folderMime);
      const recognized=nested.filter(child=>DriveLibrary.candidates(child.name,nested.map(x=>x.name)).length===1);
      const parentMatches=DriveLibrary.candidates(folder.name,rootNames).length===1;
      if(recognized.length && (!parentMatches || nested.length>1))expanded.push(...recognized);
      else expanded.push(folder);
     }
     seriesFolders=expanded;
     for(const f of seriesFolders){
      if(!seenFolders.has(f.id)){seenFolders.add(f.id);folders.push({...f,source:j+1})}
     }
     success++;
    }catch(e){if(run!==revision)throw e;missing.push('Drive folder '+(j+1)+': '+e.message)}
   }
   let cursor=0;
   const worker=async()=>{
    while(true){
     const i=cursor++;
     if(i>=folders.length)return;
     if(run!==revision)throw Error('Public Drive scan cancelled.');
     const folder=folders[i],matches=DriveLibrary.candidates(folder.name,folders.map(f=>f.name));
     const label='Folder '+folder.source+' / '+folder.name;
     if(matches.length!==1){missing.push(label+' (unknown or ambiguous series; keep year or volume in the folder name)');continue}
     const series=matches[0],valid=nums(series);
     let sub;
     try{sub=(await children(folder.id)).filter(f=>f.mimeType===folderMime)}
     catch(e){if(run!==revision)throw e;missing.push(label+': '+e.message);continue}
     if(!sub.length&&valid.length!==1){missing.push(label+' (no issue folders)');continue}
     for(const f of sub.length?sub:valid.length===1?[folder]:[]){
      const n=f===folder?valid[0]:DriveLibrary.number(f.name)??(valid.length===1?valid[0]:null);
      if(!valid.includes(n)){missing.push(label+'/'+f.name+' (unknown issue number)');continue}
      const k=series.id+':'+n;
      if(next[k]||duplicates.has(k)){delete next[k];duplicates.add(k);missing.push(label+'/'+f.name+' (duplicate issue '+k+')');continue}
      next[k]=f.id;
     }
    }
   };
   await Promise.all(Array.from({length:Math.min(6,folders.length)},worker));
   if(run!==revision)throw Error('Public Drive scan cancelled.');
   if(!success)throw Error(missing.join('\n')||'No public Drive folders are accessible. Check the sharing settings.');
   index=next;skipped=missing;firstCache.clear();ready=true;
   return status();
  }catch(e){lastError=e.message;throw e}
  finally{if(run===revision)busy=false}
 }
 function has(k){return Boolean(index[k])}
 async function imageEntries(k){
  if(!has(k))return [];
  return (await children(index[k])).filter(f=>image.test(f.name)).sort((a,b)=>natural(a.name,b.name));
 }
 // Reuse recent image blobs and coalesce simultaneous requests for the same Drive file.
 const mediaCache=new Map(),mediaPending=new Map(),MEDIA_LIMIT=32;
 async function download(file){
  remember(file);
  if(mediaCache.has(file.id)){
   const cached=mediaCache.get(file.id);mediaCache.delete(file.id);mediaCache.set(file.id,cached);return cached;
  }
  if(mediaPending.has(file.id))return mediaPending.get(file.id);
  const task=(async()=>{
   const response=await request('files/'+encodeURIComponent(file.id),{alt:'media'},file.id);
   const blob=await response.blob();
   if(!blob.size||blob.type.includes('text/html'))throw Error('Google Drive returned an empty or invalid image: '+file.name);
   const result=new File([blob],file.name,{type:file.mimeType||blob.type||'application/octet-stream'});
   mediaCache.set(file.id,result);
   while(mediaCache.size>MEDIA_LIMIT)mediaCache.delete(mediaCache.keys().next().value);
   return result;
  })();
  mediaPending.set(file.id,task);
  try{return await task}finally{mediaPending.delete(file.id)}
 }
 async function files(k){
  if(!has(k))return [];
  const pages=await imageEntries(k);
  if(!pages.length)throw Error('This public Drive issue folder has no image pages. Add JPG, PNG, WEBP, GIF or AVIF files.');
  const result=new Array(pages.length);let cursor=0;
  const worker=async()=>{while(cursor<pages.length){const i=cursor++;result[i]=await download(pages[i])}};
  await Promise.all(Array.from({length:Math.min(3,pages.length)},worker));
  return result;
 }
 async function firstPage(k){
  if(!has(k))return null;
  if(firstCache.has(k))return firstCache.get(k);
  const task=(async()=>{
   const pages=await imageEntries(k);
   return pages.length?download(pages[0]):null;
  })();
  firstCache.set(k,task);
  try{const file=await task;if(!file)firstCache.delete(k);return file}
  catch(e){firstCache.delete(k);throw e}
 }
 async function initialize(){
  if(!apiKey()||!roots().length)return status();
  return scan(roots());
 }
 function reset(){revision++;index=Object.create(null);skipped=[];busy=false;ready=false;lastError='';firstCache.clear();mediaCache.clear();mediaPending.clear();resourceKeys.clear();if(config().resourceKey&&roots()[0])resourceKeys.set(roots()[0],String(config().resourceKey))}
 return {config:()=>({...config(),roots:roots()}),initialize,scan,status,has,files,firstPage,reset};
})();