// Private read-only Google Drive library; access tokens stay in memory.
const DriveLibrary=(()=>{
 const scope='https://www.googleapis.com/auth/drive.readonly';
 const configKey='issue-drive-config';
 const folderMime='application/vnd.google-apps.folder';
 let token='',expires=0, generation=0, index=Object.create(null), skipped=[], busy=false;
 const config=()=>{try{const c=JSON.parse(localStorage.getItem(configKey)||'{}')||{};return {...c,roots:Array.isArray(c.roots)?c.roots:c.root?[c.root]:[]}}catch{return {roots:[]}}};
 const norm=s=>String(s).toLowerCase().replace(/[^a-z0-9]/g,'');
 const active=()=>Boolean(token&&Date.now()<expires);
 const folderId=s=>{const t=s.trim();if(/^[\w-]{10,}$/.test(t))return t;try{const u=new URL(t);if(u.hostname==='drive.google.com')return u.pathname.match(/\/folders\/([\w-]+)/)?.[1]||''}catch{}return ''};
 const save=(client,folders)=>{client=client.trim();const entries=Array.isArray(folders)?folders:String(folders).split(/[\r\n,]+/);const values=entries.map(x=>String(x).trim()).filter(Boolean);const roots=[...new Set(values.map(folderId))];if(!/^[\w.-]+\.apps\.googleusercontent\.com$/.test(client))throw Error('Enter your OAuth web client ID.');if(!roots.length||roots.includes(''))throw Error('Enter valid Google Drive folder URLs or IDs, one per line.');if(roots.length>20)throw Error('Use at most 20 library folders.');const c={client,roots};localStorage.setItem(configKey,JSON.stringify(c));return c};
 const reset=()=>{generation++;token='';expires=0;index=Object.create(null);skipped=[];busy=false};
 const disconnect=()=>{const t=token;reset();if(t&&window.google?.accounts?.oauth2)google.accounts.oauth2.revoke(t,()=>{})};
 function authorize(client){
  const run=generation;
  return new Promise((resolve,reject)=>{
   if(!window.google?.accounts?.oauth2)return reject(Error('Google sign-in is not loaded. Refresh and retry online.'));
   const c=google.accounts.oauth2.initTokenClient({client_id:client,scope,callback:r=>{
    if(run!==generation)return reject(Error('Sign-in cancelled.'));
    if(r.error)return reject(Error(r.error_description||r.error));
    if(!r.access_token)return reject(Error('Google did not return an access token.'));
    token=r.access_token;expires=Date.now()+Math.max(0,Number(r.expires_in||3600)-30)*1000;resolve();
   },error_callback:e=>reject(Error(e.type||'Google sign-in failed'))});
   c.requestAccessToken({prompt:'select_account'});
  });
 }
 async function request(path,params={}){
  if(!active())throw Error('Google Drive session expired. Connect again in Settings.');
  const url=new URL('https://www.googleapis.com/drive/v3/'+path);
  for(const [k,v] of Object.entries(params))url.searchParams.set(k,v);
  const response=await fetch(url,{headers:{Authorization:'Bearer '+token},cache:'no-store'});
  if(response.status===401){reset();throw Error('Google Drive session expired. Connect again in Settings.')}
  if(!response.ok)throw Error('Google Drive API: HTTP '+response.status);
  return response;
 }
 async function children(id){
  if(!/^[\w-]+$/.test(id))throw Error('Invalid folder ID');
  const all=[];let pageToken;
  do{
   const p={q:"'"+id+"' in parents and trashed = false",fields:'nextPageToken,files(id,name,mimeType)',pageSize:'1000'};
   if(pageToken)p.pageToken=pageToken;
   const data=await (await request('files',p)).json();
   all.push(...(data.files||[]));pageToken=data.nextPageToken;
  }while(pageToken);
  return all;
 }
 function candidates(name){
  const years=String(name).match(/(?:\(|\s)(19\d{2}|20\d{2})\)?$/);
  const key=norm(years?name.slice(0,years.index):name);
  const aliases={ultimatespidermanv1:'usm',ultimatespidermanv2:'ucs',ultimatespidermanv3:'ucsm-miles',ultimateavengers1:'uav',ultimateavengers2:'uav2',ultimateavengers3:'uav3',ultimateavengersvsnewultimates:'uavnu',ultimatearmorwars:'uarmor',ultimatecaptainamerica:'ucap',ultimatedoom:'udoom',ultimateenemy:'uenemy',ultimatehawkeye:'uhawk',ultimatemystery:'umyst',ultimatethor:'uthor',ultimatex:'ux',ultimatenewultimates:'unewult'};
  if(aliases[key]){const s=CATALOG.find(s=>s.id===aliases[key]);return s&&(!years||s.start===Number(years[1]))?[s]:[]}
  let rows=CATALOG.filter(s=>[norm(s.name),norm(s.name.replace(/^The /,'')),...(s.id==='ucsm-miles'?['ultimatecomicsspiderman','ultimatecomicsallnewspiderman']:[]),...(s.id==='ucult'?['ultimatecomicsultimates']:[])].includes(key));
  if(years)rows=rows.filter(s=>s.start===Number(years[1]));
  return rows;
 }
 function number(name){
  const s=name.trim().replace(/\s*\((?:19|20)\d{2}\)\s*$/,'');
  if(/(?:\s|#)(?:1\/2|½|0\.5)$/.test(s))return .5;
  const m=s.match(/(?:^|[\s#_-])(\d{1,3}(?:\.\d+)?)$/);
  return m?Number(m[1]):null;
 }
 async function scan(roots,onProgress=()=>{}){
  if(busy)throw Error('A scan is already running.');
  roots=[...new Set(Array.isArray(roots)?roots:[roots])];
  if(!roots.length)throw Error('Add at least one series folder.');
  const run=++generation;busy=true;
  const next=Object.create(null),missing=[],duplicates=new Set(),folders=[],seenFolders=new Set();
  let success=0;
  try{
   for(let j=0;j<roots.length;j++){
    if(run!==generation)throw Error('Scan cancelled.');
    try{
     const root=roots[j];
     const meta=await (await request('files/'+encodeURIComponent(root),{fields:'id,name,mimeType'})).json();
     if(meta.mimeType!==folderMime)throw Error('Selected item is not a folder.');
     for(const f of (await children(root)).filter(f=>f.mimeType===folderMime)){
      if(!seenFolders.has(f.id)){seenFolders.add(f.id);folders.push({...f,source:j+1})}
     }
     success++;
    }catch(e){if(run!==generation)throw e;missing.push('Drive folder '+(j+1)+': '+e.message)}
   }
   for(let i=0;i<folders.length;i++){
    if(run!==generation)throw Error('Scan cancelled.');
    const folder=folders[i];onProgress(i+1,folders.length);
    const matches=candidates(folder.name),label='Folder '+folder.source+' / '+folder.name;
    if(matches.length!==1){missing.push(label+' (unknown or ambiguous series)');continue}
    const s=matches[0],valid=nums(s);
    let sub;
    try{sub=(await children(folder.id)).filter(f=>f.mimeType===folderMime)}
    catch(e){if(run!==generation)throw e;missing.push(label+': '+e.message);continue}
    if(!sub.length&&valid.length!==1){missing.push(label+' (no issue folders)');continue}
    for(const f of sub.length?sub:valid.length===1?[folder]:[]){
     const n=f===folder?valid[0]:number(f.name)??(valid.length===1?valid[0]:null);
     if(!valid.includes(n)){missing.push(label+'/'+f.name+' (unknown issue number)');continue}
     const k=s.id+':'+n;
     if(next[k]===f.id)continue;
     if(next[k]||duplicates.has(k)){delete next[k];duplicates.add(k);missing.push(label+'/'+f.name+' (duplicate issue '+k+')');continue}
     next[k]=f.id;
    }
   }
   if(run!==generation)throw Error('Scan cancelled.');
   index=next;skipped=missing;
   if(!success)throw Error('No Drive folders accessible. Check sharing permissions and folder links.');
   return status();
  }finally{if(run===generation)busy=false}
 }
 function status(){return {connected:active(),busy,count:Object.keys(index).length,skipped:[...skipped]}}
 function has(k){return active()&&Boolean(index[k])}
 async function files(k){
  if(!has(k))return [];
  const pages=(await children(index[k])).filter(f=>/\.(jpe?g|png|webp|gif|avif)$/i.test(f.name)).sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true,sensitivity:'base'}));
  if(!pages.length)throw Error('This Drive issue folder is empty. Add page images, then reopen the issue.');
  const result=[];
  for(let i=0;i<pages.length;i+=4){
   result.push(...await Promise.all(pages.slice(i,i+4).map(async p=>{
    const blob=await (await request('files/'+encodeURIComponent(p.id),{alt:'media'})).blob();
    return new File([blob],p.name,{type:blob.type});
   })));
  }
  return result;
 }
 return {config,save,authorize,scan,status,has,files,disconnect,reset,candidates,number};
})();
