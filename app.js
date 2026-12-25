const VERSION='3.10.1',$app=document.querySelector('#app'),dlg=document.querySelector('#dlg');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ICON={home:'<path d="m3 10 9-7 9 7v11h-6v-7H9v7H3z"/>',discover:'<circle cx="11" cy="11" r="7"/><path d="m21 21-5-5"/>',library:'<path d="M4 4h5v16H4zM10 4h5v16h-5zM16 5l4-1 4 15-4 1z"/>',history:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',downloads:'<path d="M12 3v12m-5-5 5 5 5-5M4 20h16"/>',settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4M5 5l3 3m8 8 3 3M5 19l3-3m8-8 3-3"/>'};
const NAV=[['home','Home'],['discover','Discover'],['library','Library'],['history','History'],['downloads','Downloads'],['settings','Settings']];
const link=(r,l,on)=>`<a href="#/${r}" class="${on?'on':''}" ${on?'aria-current="page"':''}><svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICON[r]}</svg><span>${l}</span></a>`;
function drawNav(cur){document.querySelector('#nav').innerHTML=NAV.map(([r,l])=>link(r,l,r===cur)).join('');document.querySelector('#tabs').innerHTML=NAV.filter(n=>n[0]!=='history').map(([r,l])=>link(r,l,r===cur)).join('')}
document.querySelector('#col').onclick=()=>{document.body.classList.toggle('col');localStorage.setItem('issue-col',document.body.classList.contains('col')?1:'')};
if(localStorage.getItem('issue-col'))document.body.classList.add('col');
const toast=(m,btn)=>{const t=document.querySelector('#toast');t.innerHTML=esc(m)+(btn?` <button id="tb">${btn[0]}</button>`:'');t.classList.add('on');if(btn)t.querySelector('#tb').onclick=btn[1];else setTimeout(()=>t.classList.remove('on'),3500)};
const fmt=b=>b>1e9?(b/1e9).toFixed(2)+' GB':b>1e6?(b/1e6).toFixed(1)+' MB':Math.round(b/1e3)+' KB';
const S=id=>CATALOG.find(s=>s.id===id),P=Store.progress,M=Store.meta;
const universe=s=>s.universe||'ultimate';
const universeOptions='<option value="">All universes</option><option value="ultimate">Ultimate Marvel</option><option value="amalgam">Amalgam Comics</option>';
const done=s=>nums(s).filter(n=>P[Store.key(s.id,n)]?.done).length;
const pct=s=>Math.round(done(s)/nums(s).length*100);
const usmExtras=new Map([[28,['usm-super',1]],[45,['usmhalf',0.5]],[85,['usmann',1]],[105,['usmann',2]],[128,['usmann',3]]]);
function readingParent(id){return ['usm-super','usmhalf','usmann'].includes(id)?'usm':id}
const battleOrder=[...nums(S('sw2015')).slice(0,4).map(n=>['sw2015',n]),...nums(S('swbw')).map(n=>['swbw',n]),...nums(S('uend')).slice(0,4).map(n=>['uend',n]),...nums(S('sw2015')).slice(4).map(n=>['sw2015',n]),['uend',5]];
const battleLink='<p><a href="#/series/battleworld">Battleworld · 2015 reading order →</a></p>';
function battleLabel([id,n]){return ({sw2015:'Secret Wars',swbw:'Battleworld',uend:'Ultimate End'})[id]+' #'+n}
function readingOrder(s){
 return nums(s).flatMap(n=>s.id==='usm'&&usmExtras.has(n)?[[s.id,n],usmExtras.get(n)]:[[s.id,n]]);
}
const started=s=>nums(s).some(n=>P[Store.key(s.id,n)]);
const STATUS={none:'Not started',reading:'Reading',completed:'Completed',hold:'On hold',plan:'Plan to read'};
const status=s=>M.status[s.id]||(pct(s)===100?'completed':started(s)?'reading':'none');
const hue=id=>({inv:'#4A3E54',usm:'#334750',ucs:'#6B5878'}[id]||'#4A3E54');
// Keep file handles and cover data on this device. Release offscreen images.
const coverObserver=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
 for(const {target,isIntersecting} of entries){
  if(isIntersecting && target.isConnected)target.show();
  else target.release();
 }
},{rootMargin:'360px'}):null;
customElements.define('issue-cover',class extends HTMLElement{
 connectedCallback(){
  if(coverObserver)coverObserver.observe(this);
  else this.show();
 }
 disconnectedCallback(){coverObserver?.unobserve(this);this.release()}
 release(){
  this.ticket=null;
  if(this.url)URL.revokeObjectURL(this.url);
  this.url=null;
  this.replaceChildren();
 }
 async show(){
  if(this.ticket)return;
  const ticket=this.ticket={};
  try{
   const key=this.dataset.key;
   let file=null;
   if(LocalFolderLibrary.has(key))file=await LocalFolderLibrary.firstPage(key);
   else if(PublicDriveLibrary.has(key))file=await PublicDriveLibrary.firstPage(key);
   else if(DriveLibrary.has(key))file=await DriveLibrary.firstPage(key);
   if(!file||this.ticket!==ticket||!this.isConnected)return;
   const img=new Image();
   img.alt='';img.decoding='async';
   if(this.hasAttribute('hero'))img.className='bg';
   img.src=this.url=URL.createObjectURL(file);
   await img.decode();
   if(this.ticket===ticket && this.isConnected)this.replaceChildren(img);
  }catch{if(this.ticket===ticket)this.release()}
 }
});
function coverKey(s,n){
 const available=key=>LocalFolderLibrary.has(key)||PublicDriveLibrary.has(key)||DriveLibrary.has(key);
 const issue=n??nums(s).find(num=>available(Store.key(s.id,num)));
 if(issue==null)return '';
 const key=Store.key(s.id,issue);
 return available(key)?key:'';
}
const coverStyle=document.createElement('style');
coverStyle.textContent=`
 .cv issue-cover{position:absolute;inset:0}
 .cv issue-cover:not(:empty)+span{display:none}
 .cv issue-cover:not(:empty)+span.issue-number{display:block;position:absolute;bottom:4px;left:4px;padding:3px 6px;border-radius:4px;background:#090909dc;color:white;font:600 13px/1.2 system-ui}
 .irow .cv issue-cover:not(:empty)+span.issue-number{display:none}
`;
document.head.append(coverStyle);
const cover=(s,label,n)=>{
 const k=coverKey(s,n);
 const art=k?`<issue-cover data-key="${esc(k)}"></issue-cover>`:!label&&s.cover?`<img loading="lazy" src="${esc(s.cover)}" alt="" onerror="this.remove()">`:'';
 return `<div class="cv" style="--cc:${hue(s.id)}">${art}<span class="${label?.startsWith('#')?'issue-number':''}">${esc(label||s.name)}</span></div>`;
};
const card=s=>`<button class="card" data-s="${s.id}" aria-label="${esc(s.name)}">${cover(s)}<h3>${esc(s.name)}</h3><div class="mu">${s.start} \u00B7 ${done(s)}/${nums(s).length} read</div><div class="bar"><i style="width:${pct(s)}%"></i></div></button>`;
const bind=()=>$app.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>location.hash='#/series/'+b.dataset.s);
const lastRead=()=>Object.entries(P).filter(([,v])=>v.t).sort((a,b)=>b[1].t-a[1].t).map(([k,v])=>{const i=k.lastIndexOf(':'),s=S(k.slice(0,i)),n=+k.slice(i+1);return s&&nums(s).includes(n)&&{s,n,k,v}}).filter(Boolean);
const empty=(t,a)=>`<div class="empty">${t}${a||''}</div>`;
function toggleLib(id){M.lib[id]=!Store.inLib(id);Store.saveM()}

// ---------- views ----------
const views={
home(){
 const lr=lastRead(),inProg=lr.filter(x=>!x.v.done).filter((x,i,a)=>a.findIndex(y=>y.s===x.s)===i).slice(0,8),feat=inProg[0]?.s||CATALOG[0];
 const lib=CATALOG.filter(s=>Store.inLib(s.id)),rec=CATALOG.filter(s=>!Store.inLib(s.id)&&lib.some(l=>l.publisher===s.publisher||l.genres.some(g=>s.genres.includes(g))));
 $app.innerHTML=`<section class="hero" style="--hc:${hue(feat.id)}">${coverKey(feat)?`<issue-cover hero data-key="${esc(coverKey(feat))}"></issue-cover>`:feat.cover?`<img class="bg" src="${esc(feat.cover)}" alt="" onerror="this.remove()">`:''}<div><h1>${esc(feat.name)}</h1><p class="mu">${esc(feat.publisher)} \u00B7 ${years(feat)} \u00B7 ${nums(feat).length} issues</p><p>${esc(feat.desc)}</p><div class="row"><button class="pri" id="fr">${started(feat)?'Continue reading':'Start reading'}</button><button id="fl">${Store.inLib(feat.id)?'In library':'Add to library'}</button></div></div></section>
 <h2>Continue reading</h2>${inProg.length?`<div class="rail">${inProg.map(x=>`<button class="card" data-r="${x.k}">${cover(x.s,x.s.name,x.n)}<h3>${esc(x.s.name)} #${issueLabel(x.n)}</h3><div class="mu">Page ${(x.v.page||0)+1}</div><div class="bar"><i style="width:${x.v.done?100:0}%"></i></div></button>`).join('')}</div>`:empty('Nothing started yet. Open a series to browse issues.')}
 <h2>Ultimate Universe library</h2>${battleLink}${lib.some(s=>universe(s)==='ultimate')?`<div class="grid">${lib.filter(s=>universe(s)==='ultimate').map(card).join('')}</div>`:empty('No Ultimate titles in your library.')}
 <h2>Amalgam Comics · 1996</h2><div class="grid">${lib.filter(s=>universe(s)==='amalgam'&&!s.related&&s.start===1996).map(card).join('')}</div>
 <h2>Amalgam Comics · 1997</h2><div class="grid">${lib.filter(s=>universe(s)==='amalgam'&&!s.related&&s.start===1997).map(card).join('')}</div>
 <h2>Related DC / Marvel crossovers</h2><div class="grid">${lib.filter(s=>s.related).map(card).join('')}</div>
 <h2>Recently added</h2><div id="ra"></div>${rec.length?`<h2>Recommended</h2><div class="grid">${rec.map(card).join('')}</div>`:''}`;
 const first=()=>{const l=lastRead().find(x=>x.s===feat&&!x.v.done);if(l)return`#/read/${l.s.id}/${l.n}`;return`#/read/${feat.id}/${nums(feat)[0]}`};
 $app.querySelector('#fr').onclick=()=>location.hash=first();
 $app.querySelector('#fl').onclick=()=>{toggleLib(feat.id);views.home()};
 $app.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{const i=b.dataset.r.lastIndexOf(':');location.hash=`#/read/${b.dataset.r.slice(0,i)}/${b.dataset.r.slice(i+1)}`});
 const imp=Object.entries(M.imports).filter(([k])=>S(k.slice(0,k.lastIndexOf(':')))).sort((a,b)=>b[1]-a[1]).slice(0,6);
 $app.querySelector('#ra').innerHTML=imp.length?`<div class="lst">${imp.map(([k])=>{const i=k.lastIndexOf(':'),s=S(k.slice(0,i));return s?`<a class="irow" href="#/read/${s.id}/${k.slice(i+1)}">${esc(s.name)} #${issueLabel(k.slice(i+1))}</a>`:''}).join('')}</div>`:empty('Available issues will appear here.');
 bind()},

discover(){
 $app.innerHTML=`<h1>Discover</h1>${battleLink}<p class="mu">Ultimate Marvel and Amalgam Comics</p><div class="tools"><input id="q" type="search" placeholder="Search comics" aria-label="Search"><select id="un" aria-label="Universe">${universeOptions}</select></div><div id="res"></div>`;
 const q=$app.querySelector('#q'),res=$app.querySelector('#res');
 const draw=()=>{const t=q.value.trim().toLowerCase();const u=$app.querySelector('#un').value;const found=CATALOG.filter(s=>(!u||universe(s)===u)&&[s.name,s.publisher,...s.genres].join(' ').toLowerCase().includes(t));res.innerHTML=found.length?`<div class="grid">${found.map(card).join('')}</div>`:empty('No matching series.');bind()};
 q.oninput=draw;$app.querySelector('#un').onchange=draw;draw()},

library(){
 const L=JSON.parse(localStorage.getItem('issue-view')||'{"v":"grid","sort":"title"}');
 const opt=(a,all)=>`<option value="">${all}</option>`+[...new Set(a)].sort().map(x=>`<option>${esc(x)}</option>`).join('');
 $app.innerHTML=`<h1>Comic Library</h1>${battleLink}<div class="tools"><input id="q" type="search" placeholder="Search library" aria-label="Search"><select id="un" aria-label="Universe">${universeOptions}</select><select id="pu" aria-label="Publisher">${opt(CATALOG.map(s=>s.publisher),'All publishers')}</select><select id="ge" aria-label="Genre">${opt(CATALOG.flatMap(s=>s.genres),'All genres')}</select><select id="yr" aria-label="Year">${opt(CATALOG.map(s=>s.start),'Any year')}</select><select id="st" aria-label="Status"><option value="">Any status</option>${Object.entries(STATUS).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}<option value="fav">Favourites</option></select><select id="so" aria-label="Sort"><option value="title">Title</option><option value="read">Recently read</option><option value="added">Recently added</option><option value="prog">Progress</option></select><button id="vw">${L.v==='grid'?'List':'Grid'}</button></div><div id="out"></div>`;
 const g=s=>$app.querySelector(s);g('#so').value=L.sort;g('#un').value=L.universe||'';
 const draw=()=>{const q=g('#q').value.toLowerCase(),u=g('#un').value,pu=g('#pu').value,ge=g('#ge').value,yr=g('#yr').value,st=g('#st').value,lr=lastRead();
  let r=CATALOG.filter(s=>(!u||universe(s)===u)&&Store.inLib(s.id)&&s.name.toLowerCase().includes(q)&&(!pu||s.publisher===pu)&&(!ge||s.genres.includes(ge))&&(!yr||String(s.start)===yr)&&(!st||(st==='fav'?M.fav[s.id]:status(s)===st)));
  const so=g('#so').value,lt=s=>lr.find(x=>x.s===s)?.v.t||0;
  r.sort(so==='read'?(a,b)=>lt(b)-lt(a):so==='prog'?(a,b)=>pct(b)-pct(a):so==='added'?(a,b)=>(M.lib[b.id]||0)-(M.lib[a.id]||0):(a,b)=>a.name.localeCompare(b.name));
  g('#out').innerHTML=!r.length?empty('No series match these filters.'):L.v==='grid'?`<div class="grid">${r.map(card).join('')}</div>`:`<div class="lst">${r.map(s=>`<button class="irow card" data-s="${s.id}"><div class="g"><h3>${esc(s.name)}${M.fav[s.id]?' \u2605':''}</h3><div class="mu">${esc(s.publisher)} \u00B7 ${years(s)} \u00B7 ${STATUS[status(s)]}</div></div><span class="mu">${pct(s)}%</span></button>`).join('')}</div>`;bind()};
 $app.querySelectorAll('.tools input,.tools select').forEach(e=>e.oninput=()=>{localStorage.setItem('issue-view',JSON.stringify({...L,sort:g('#so').value,universe:g('#un').value}));draw()});
 g('#vw').onclick=()=>{L.v=L.v==='grid'?'list':'grid';localStorage.setItem('issue-view',JSON.stringify({...L,sort:g('#so').value,universe:g('#un').value}));views.library()};draw()},

async series(id){
 const arc=id==='battleworld',suffix=arc?'/battleworld':'';
 const s=arc?{...S('sw2015'),name:'Battleworld',desc:'Secret Wars, Battleworld and Ultimate End in one reading order.',writers:['Various'],artists:['Various']}:S(id);if(!s){$app.innerHTML=empty('Series not found.','<p><a href="#/library">Back to library</a></p>');return}
 const order=arc?battleOrder:readingOrder(s),progress=order.map(([sid,n])=>P[Store.key(sid,n)]);
 const keys=new Set(await Store.getKeys());const lv=localStorage.getItem('issue-iv')||'list';
 $app.innerHTML=`<div class="det">${cover(s)}<div><h1>${esc(s.name)}</h1>${!arc&&battleOrder.some(([sid])=>sid===id)?battleLink:""}<dl><dt>Publisher</dt><dd>${esc(s.publisher)}</dd><dt>Writers</dt><dd>${esc(s.writers.join(', '))}</dd><dt>Artists</dt><dd>${esc(s.artists.join(', '))}</dd><dt>Published</dt><dd>${years(s)} \u00B7 ${s.status}</dd><dt>Genres</dt><dd>${esc(s.genres.join(', '))}</dd><dt>Issues</dt><dd>${order.length} \u00B7 ${progress.filter(v=>v?.done).length} read</dd><dt>Status</dt><dd><select id="ss">${Object.entries(STATUS).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></dd></dl><p>${esc(s.desc)}</p><div class="row"><button class="pri" id="go">${progress.some(Boolean)?'Continue reading':'Start reading'}</button><button id="fv">${M.fav[s.id]?'\u2605 Favourited':'\u2606 Favourite'}</button><button id="lb">${Store.inLib(s.id)?'Remove from library':'Add to library'}</button><a href="${s.url}" target="_blank" rel="noopener">Reference page</a></div></div></div>
 <h2>${arc||id==='usm'?'Reading order':'Issues'}</h2><div class="row"><input id="f" placeholder="Find issue number" aria-label="Find issue"><button id="iv">${lv==='grid'?'List':'Grid'} view</button></div><br><div id="il" class="${lv==='grid'?'grid':'lst'}"></div>`;
 const q=x=>$app.querySelector(x);if(arc){q('#ss').parentElement.previousElementSibling.remove();q('#ss').parentElement.hidden=true;q('#lb').hidden=q('#fv').hidden=true}q('#ss').value=status(s);q('#ss').onchange=e=>{M.status[s.id]=e.target.value;Store.saveM()};
 q('#fv').onclick=()=>{M.fav[s.id]=!M.fav[s.id];Store.saveM();views.series(id)};q('#lb').onclick=()=>{toggleLib(id);views.series(id)};
 q('#go').onclick=()=>{const l=lastRead().find(x=>order.some(([sid,n])=>sid===x.s.id&&n===x.n));location.hash=`#/read/${l?l.s.id:order[0][0]}/${l?l.n:order[0][1]}${suffix}`};
 q('#iv').onclick=()=>{localStorage.setItem('issue-iv',lv==='grid'?'list':'grid');views.series(id)};
 const draw=()=>{const f=q('#f').value;q('#il').innerHTML=order.filter(([sid,n])=>issueLabel(n).includes(f)||S(sid).name.toLowerCase().includes(f.toLowerCase())||(sid==='usmhalf'&&'1/2'.includes(f))).map(([id,n])=>{const s=S(id),extra=id==='usmann'?'Annual #'+n:id==='usm-super'?'Super-Special':id==='usmhalf'?'#1/2':'',k=Store.key(id,n),pr=P[k],loc=keys.has(k)||LocalFolderLibrary.has(k),host=hostedPaths(k).length>0||PublicDriveLibrary.has(k)||DriveLibrary.has(k);
  const st=pr?.done?'Read':pr?'In progress':'Unread';
  return lv==='grid'?`<a class="card" href="#/read/${id}/${n}${suffix}" style="text-decoration:none;color:inherit">${cover(s,'#'+issueLabel(n),n)}<div class="mu">${arc?battleLabel([id,n])+' · ':extra?extra+' · ':''}${st}${loc?' \u00B7 Local':host?' \u00B7 Available':''}</div></a>`:
  `<div class="irow">${cover(s,'#'+issueLabel(n),n)}<div class="g"><b>${extra?'Ultimate Spider-Man '+extra:esc(s.name)+' #'+issueLabel(n)}</b><div class="mu">${st}</div></div><span class="tag ${loc||host?'ok':''}">${loc?'On this device':host?'Available':'Not available'}</span><a href="#/read/${id}/${n}${suffix}" class="pri" style="padding:9px 14px;text-decoration:none;color:inherit;border-radius:3px">${loc||host?'Read':'View'}</a><button data-t="${esc(k)}" aria-label="Toggle read">${pr?.done?'\u2713 Read':'Mark read'}</button></div>`}).join('')||empty('No issue with that number.');
  q('#il').querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{const k=b.dataset.t;Store.setProg(k,{done:!P[k]?.done});views.series(id)})};
 q('#f').oninput=draw;draw()},

history(){const h=lastRead();$app.innerHTML=`<h1>History</h1><br>${h.length?`<div class="lst">${h.map(x=>`<a class="irow" href="#/read/${x.s.id}/${x.n}" style="color:inherit;text-decoration:none">${cover(x.s,x.s.name,x.n)}<div class="g"><b>${esc(x.s.name)} #${issueLabel(x.n)}</b><div class="mu">Page ${(x.v.page||0)+1} \u00B7 ${new Date(x.v.t).toLocaleString()}${x.v.done?' \u00B7 Read':''}</div></div></a>`).join('')}</div>`:empty('Reading activity will show here.')}`},

async downloads(){
 const [sizes,est]=await Promise.all([Store.sizes(),navigator.storage?.estimate?.().catch(()=>null)]);const ks=Object.keys(sizes).filter(k=>S(k.slice(0,k.lastIndexOf(':')))),tot=ks.reduce((a,k)=>a+sizes[k],0);
 $app.innerHTML=`<h1>Downloads</h1><p class="mu">Imported files on this device: ${ks.length} issues, ${fmt(tot)}${est?.quota?` \u00B7 browser quota ${fmt(est.usage)} / ${fmt(est.quota)}`:''}</p><br>${ks.length?`<div class="lst">${ks.map(k=>{const i=k.lastIndexOf(':'),s=S(k.slice(0,i));return`<div class="irow"><div class="g"><b>${esc(s?s.name:k)} #${issueLabel(k.slice(i+1))}</b><div class="mu">${fmt(sizes[k])}</div></div><button data-d="${esc(k)}">Remove file</button></div>`}).join('')}</div>`:empty('No saved issues yet.')}`;
 $app.querySelectorAll('[data-d]').forEach(b=>b.onclick=async()=>{if(confirm('Remove this imported file? Your reading progress is kept.')){await Store.delFiles(b.dataset.d);views.downloads()}});
 },

settings(){
 const p=Store.prefs();
 $app.innerHTML =
 '<div class="settings-page">' +
  '<header class="settings-head"><h1>Settings</h1><p class="mu">Manage your reading preferences, libraries and app data.</p></header>' +
  '<section class="settings-section"><h2>Reading</h2><div class="settings-grid">' +
   '<label class="settings-field">Reading mode<select id="m"><option value="single">Single page</option><option value="double">Double page</option><option value="scroll">Vertical scroll</option></select></label>' +
   '<label class="settings-field">Page fit<select id="f"><option value="width">Fit width</option><option value="height">Fit height</option><option value="orig">Original size</option></select></label>' +
   '<label class="settings-field">Reading direction<select id="d"><option value="ltr">Left to right</option><option value="rtl">Right to left</option></select></label>' +
  '</div></section>' +
  '<section class="settings-section"><h2>Libraries</h2>' +
   '<div class="settings-card settings-feature"><div class="settings-card-head"><div><h3>Public Google Drive</h3><p class="mu">Shared comic images for ISSUE visitors. No Google sign-in required.</p></div><span class="settings-meta">Main library</span></div>' +
    '<div class="row"><button id="public-drive-rescan" class="pri">Rescan public folder</button></div><p class="mu" id="public-drive-status" role="status"></p>' +
    '<details id="public-drive-skipped" class="settings-warning" hidden><summary>Scan warnings</summary><pre id="public-drive-errors"></pre></details>' +
   '</div>' +
   '<details class="settings-card"><summary><span>Local library</span><span class="settings-meta">Files on this device</span></summary><div class="settings-body">' +
    '<p class="mu">Select the existing series folder on this PC. Your comic files stay on your device and are not uploaded.</p>' +
    '<div class="row"><button id="local-pick" class="pri">Select series folder</button><input id="local-input" type="file" webkitdirectory multiple hidden><button id="local-refresh">Rescan</button><button id="local-disconnect">Disconnect</button></div>' +
    '<p class="mu" id="local-status" role="status"></p><details id="local-warnings" class="settings-warning" hidden><summary>Scan warnings</summary><pre id="local-errors"></pre></details>' +
   '</div></details>' +
   '<details class="settings-card"><summary><span>Private Google Drive</span><span class="settings-meta">Optional · sign-in required</span></summary><div class="settings-body">' +
    '<p class="mu">Connect private series folders with Google sign-in. This is separate from the public image library.</p>' +
    '<div class="settings-private-fields"><input id="drive-client" placeholder="Google OAuth client ID" aria-label="Google OAuth client ID"><textarea id="drive-folder" rows="3" placeholder="One Google Drive series folder URL per line" aria-label="Google Drive series folder URLs"></textarea></div>' +
    '<div class="row"><button id="drive-connect">Connect &amp; scan</button><button id="drive-rescan">Rescan</button><button id="drive-disconnect">Disconnect</button></div>' +
    '<p class="mu" id="drive-status" role="status"></p><details id="drive-skipped" class="settings-warning" hidden><summary>Scan warnings</summary><pre id="drive-errors"></pre></details>' +
   '</div></details>' +
  '</section>' +
  '<section class="settings-section"><h2>Backup & app</h2>' +
   '<div class="settings-card settings-feature"><div class="settings-card-head"><div><h3>Cloud sync</h3><p class="mu">Sync reading progress and collection settings across your devices. Comic files stay on their existing storage.</p></div><span class="settings-meta" id="sync-state">Checking…</span></div><p class="mu" id="sync-user" role="status">Checking sign-in status…</p><div class="row"><button id="sync-signin" class="pri">Sign in with Google</button><button id="sync-signout" hidden>Sign out</button><button id="sync-now" hidden>Sync now</button></div><p class="mu" id="sync-detail" role="status"></p></div>' +
   '<details class="settings-card"><summary><span>Backup and restore</span><span class="settings-meta">Progress and preferences</span></summary><div class="settings-body">' +
    '<p class="mu">Imports merge safely: newer reading progress wins; existing local favourites, statuses and preferences are kept. Imported comic files are not included.</p>' +
    '<div class="row"><button id="ex">Export JSON</button><label class="settings-file">Import JSON<input id="im" type="file" accept=".json" hidden></label></div>' +
   '</div></details>' +
   '<details class="settings-card"><summary><span>Install and updates</span><span class="settings-meta">App version 3.10.1</span></summary><div class="settings-body">' +
    '<div class="row"><button id="in">Install app</button><button id="up">Check for update</button></div>' +
    '<p class="mu">If install is unavailable: use your browser menu and choose Install or Add to Home Screen.</p>' +
   '</div></details>' +
   '<details class="settings-card"><summary><span>Storage and data</span><span class="settings-meta">Manage saved files</span></summary><div class="settings-body">' +
    '<div class="row"><button id="cc">Clear app cache</button><button id="da" class="settings-danger">Delete all imported files</button></div>' +
    '<p class="mu">Clearing the cache reloads app files. Deleting imported comics keeps your reading progress.</p>' +
   '</div></details>' +
  '</section>' +
  '<footer class="settings-footer">ISSUE. · v3.10.1</footer>' +
 '</div>';
 const q=x=>$app.querySelector(x);
 window.IssueSync?.attach?.();
 q('#m').value=p.mode;q('#f').value=p.fit;q('#d').value=p.dir;
 [['#m','mode'],['#f','fit'],['#d','dir']].forEach(([s,k])=>q(s).onchange=e=>{M.prefs[k]=e.target.value;Store.saveM();toast('Saved')});
 const lp=q('#local-pick'),li=q('#local-input'),lr=q('#local-refresh'),ld=q('#local-disconnect'),ls=q('#local-status'),lw=q('#local-warnings'),le=q('#local-errors');
 const lstatus=(message)=>{const a=LocalFolderLibrary.status();lr.textContent=a.pending?'Reconnect':'Rescan';ls.textContent=message||(a.pending?'Reconnect '+a.pending+' to continue.':'')||(a.folder?a.folder+' — '+a.count+' issues ready on this device.'+(a.remembered?' Folder saved.':''):'No local folder selected.');le.textContent=a.warnings.join('\n');lw.hidden=!a.warnings.length;lp.disabled=a.busy;lr.disabled=(!a.pending&&!a.canRescan)||a.busy;ld.disabled=!a.pending&&!a.folder&&!a.busy};
 const lrun=async fn=>{try{lp.disabled=lr.disabled=true;ls.textContent='Scanning local folder…';await fn();lstatus();if(LocalFolderLibrary.status().count)toast('Local library ready');else toast('No matching issues found')}catch(e){lstatus(e.name==='AbortError'?'Folder selection cancelled.':e.message)}};
 lp.onclick=()=>window.showDirectoryPicker?lrun(()=>LocalFolderLibrary.pick()):li.click();
 li.onchange=()=>{if(li.files.length)lrun(()=>LocalFolderLibrary.selectFiles(li.files));li.value=''};
 lr.onclick=()=>lrun(()=>LocalFolderLibrary.status().pending?LocalFolderLibrary.reconnect():LocalFolderLibrary.rescan());
 ld.onclick=async()=>{try{await LocalFolderLibrary.disconnect();lstatus('Folder forgotten. Original files are unchanged.')}catch{lstatus('Disconnected, but could not clear saved access. Check browser site settings.')}document.querySelector('#toast').classList.remove('on')};lstatus();
 const pdr=q('#public-drive-rescan'),pds=q('#public-drive-status'),pderr=q('#public-drive-errors'),pdetails=q('#public-drive-skipped');
 const pstatus=(message)=>{const a=PublicDriveLibrary.status();pds.textContent=message||(a.error||(!a.configured?'Add your restricted Google Drive API key to drive-public-config.js.':a.connected?a.count+' public issue folders indexed.':'Public Drive is not scanned yet.'));pderr.textContent=a.skipped.join('\n');pdetails.hidden=!a.skipped.length;pdr.disabled=!a.configured||a.busy};
 pdr.onclick=async()=>{try{pstatus('Scanning public Google Drive folder…');await PublicDriveLibrary.scan();pstatus();toast('Public Drive library indexed')}catch(e){pstatus(e.message)}};
 pstatus();
 const dclient=q('#drive-client'),dfolder=q('#drive-folder'),ds=q('#drive-status'),derr=q('#drive-errors'),ddetails=q('#drive-skipped'),dc=q('#drive-connect'),dr=q('#drive-rescan'),dd=q('#drive-disconnect');
 const cfg=DriveLibrary.config();dclient.value=cfg.client||'';dfolder.value=cfg.roots.join('\n');
 const dstatus=(message)=>{const a=DriveLibrary.status();ds.textContent=message||(a.connected?a.count+' issue folders indexed across Google Drive (pages checked when opened).':'Not connected. Sign in to access your private folder.');derr.textContent=a.skipped.join('\n');ddetails.hidden=!a.skipped.length;dc.disabled=a.busy;dr.disabled=!a.connected||a.busy;dd.disabled=!a.connected&&!a.busy};
 const dscan=async roots=>{dstatus('Scanning series folders…');await DriveLibrary.scan(roots,(i,n)=>{ds.textContent='Scanning series '+i+' / '+n;dc.disabled=true;dr.disabled=true;dd.disabled=false});dstatus();toast('Drive library indexed')};
 dc.onclick=async()=>{try{const next=DriveLibrary.save(dclient.value,dfolder.value);DriveLibrary.reset();dc.disabled=true;ds.textContent='Waiting for Google sign-in…';await DriveLibrary.authorize(next.client);await dscan(next.roots)}catch(e){dstatus(e.message);dc.disabled=false}};
 dr.onclick=async()=>{try{const next=DriveLibrary.config();await dscan(next.roots)}catch(e){dstatus(e.message)}};
 dd.onclick=()=>{DriveLibrary.disconnect();dstatus('Disconnected from Google Drive.')};dstatus();
 q('#ex').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([Store.exportJSON()],{type:'application/json'}));a.download='issue-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1e3)};
 q('#im').onchange=async e=>{try{if(!confirm('Merge this backup into your current data?'))return;const result=Store.importJSON(await e.target.files[0].text());toast('Backup merged safely · '+result.added+' added, '+result.updated+' updated')}catch(x){toast(x.message)}};
 q('#in').onclick=()=>window.installEvent?window.installEvent.prompt():toast('Use your browser menu to install ISSUE.');
 q('#up').onclick=async()=>{const r=await navigator.serviceWorker?.getRegistration();if(!r)return toast('Offline mode is not active.');await r.update();toast(r.waiting||r.installing?'Update ready':'You have the latest version')};
 q('#cc').onclick=async()=>{if(confirm('Clear the app cache? Imported comics and progress are not affected.')){await Promise.all((await caches.keys()).filter(k=>k.startsWith('issue-v')).map(k=>caches.delete(k)));toast('Cache cleared. Reload while online.')}};
 q('#da').onclick=async()=>{if(confirm('Delete ALL imported comic files from this device? Reading progress is kept.')&&confirm('This cannot be undone. Delete files?')){for(const k of await Store.keys())await Store.delFiles(k);toast('Imported files deleted')}}
}
};
Store.getKeys=Store.keys;

// Read-only local library. Files stay on the user's own computer.
const localLibrary = ['127.0.0.1','localhost','[::1]'].includes(location.hostname);
const localIssues = Object.create(null);
async function loadLocalLibrary(){
 if(!localLibrary)return;
 try{
  const res=await fetch('series-index.json',{cache:'no-store'});
  if(!res.ok)return;
  const data=await res.json();
  if(data&&typeof data==='object'&&!Array.isArray(data))Object.assign(localIssues,data);
 }catch(e){console.warn('Local series index unavailable',e)}
}
const hostedPaths=k=>{
 const list=localIssues[k]||HOSTED_ISSUES[k];
 return Array.isArray(list)?list.filter(p=>typeof p==='string'&&
  (p.startsWith('comics/')||(localLibrary&&p.startsWith('series/')))&&
  !p.includes('\\')&&!p.split('/').some(x=>x==='..'||x==='.'||!x)&&
  /\.(cbz|zip|pdf|jpe?g|png|webp|gif|avif)$/i.test(p)):[];
};
async function hostedFiles(k){
 const paths=hostedPaths(k),files=[];
 for(let i=0;i<paths.length;i+=4){
  const batch=await Promise.all(paths.slice(i,i+4).map(async p=>{
   const response=await fetch(p.split('/').map(encodeURIComponent).join('/'));
   if(!response.ok)throw Error('Comic file unavailable: '+response.status);
   const blob=await response.blob();
   if(blob.type.includes('text/html'))throw Error('Comic file is missing');
   return new File([blob],p.split('/').pop(),{type:blob.type});
  }));
  files.push(...batch);
 }
 return files;
}
// ---------- reader route ----------
let cleanup=null;
function issueDestination(entry){
 if(!entry)return '';
 const [id,n]=entry;
 if(id==='usmann')return 'Annual #'+n;
 if(id==='usm-super')return 'Super-Special';
 if(id==='usmhalf')return '#1/2';
 return '#'+issueLabel(n);
}
async function readRoute(id,n){
 const s=S(id);if(!s||!nums(s).includes(n)){location.hash='#/library';return}
 const k=Store.key(id,n),arc=location.hash.endsWith('/battleworld')&&battleOrder.some(([sid,num])=>sid===id&&num===n),parentId=arc?'battleworld':readingParent(id),list=arc?battleOrder:readingOrder(S(parentId)),destination=arc?entry=>entry?battleLabel(entry):'':issueDestination,at=list.findIndex(([sid,num])=>sid===id&&num===n);
 $app.innerHTML='<div class="sk"></div>';
 let files;try{files=await Store.getFiles(k);if(!files?.length&&LocalFolderLibrary.has(k))files=await LocalFolderLibrary.files(k);if(!files?.length&&PublicDriveLibrary.has(k))files=await PublicDriveLibrary.files(k);if(!files?.length&&DriveLibrary.has(k))files=await DriveLibrary.files(k);if(!files?.length)files=await hostedFiles(k)}catch(e){$app.innerHTML=empty('Could not load issue: '+esc(e.message),`<p><a href="#/series/${parentId}">Back to issues</a></p>`);return}
 const go=d=>{const m=list[at+d];m!==undefined?location.hash=`#/read/${m[0]}/${m[1]}${arc?'/battleworld':''}`:toast('No more issues in this series')};
 if(!files?.length){
  $app.innerHTML=`<h1>${esc(s.name)} #${issueLabel(n)}</h1><p class="mu">This issue is not available in your library yet. Select your local series folder or connect Google Drive in Settings.</p><div class="row"><a href="#/settings">Connect library</a><a href="#/series/${parentId}">Back to issues</a></div>`;return}
 let r;try{r=await extractPages(files)}catch(e){$app.innerHTML=empty('Could not open this issue: '+esc(e.message),`<p><a href="#/series/${parentId}">Back</a></p>`);return}
 if(!r.pages.length){$app.innerHTML=`<h1>${esc(s.name)} #${issueLabel(n)}</h1><p>${r.pdfs.length?'PDF files open in your device viewer. Page-by-page reading is available for CBZ, ZIP and images.':'No readable pages found in this file.'}</p>${r.pdfs.map((f,i)=>`<p><a href="${(window._pu=URL.createObjectURL(f))}" target="_blank" rel="noopener">Open ${esc(f.name)}</a></p>`).join('')}<a href="#/series/${parentId}">Back to issues</a>`;return}
 cleanup=openReader($app,{previous:destination(list[at-1]),next:destination(list[at+1]),title:`${s.name} #${issueLabel(n)}`,pages:r.pages,start:P[k]?.page||0,
  onProgress:(pg,end)=>Store.setProg(k,end?{page:pg,done:true}:{page:pg}),onExit:()=>location.hash='#/series/'+parentId,onPrevIssue:()=>go(-1),onNextIssue:()=>go(1)})}

// ---------- router ----------
async function route(){
 // The app shell survives issue changes. Release fullscreen only on leaving the reader.
 if(document.fullscreenElement===$app&&!location.hash.startsWith('#/read/'))document.exitFullscreen().catch(()=>{});
 if(cleanup){cleanup();cleanup=null}if(window._pu){URL.revokeObjectURL(window._pu);window._pu=null}
 const [r='home',a,b]=location.hash.replace(/^#\//,'').split('/');drawNav(r==='series'||r==='read'?'library':r);
 document.querySelector('#side').style.display=r==='read'?'none':'';document.querySelector('#tabs').style.display=r==='read'?'none':'';
 $app.style.marginLeft=r==='read'?'0':'';$app.style.padding=r==='read'?'0':'';
 try{if(r==='read')await readRoute(a,+b);else await (views[r]||views.home)(a);if(r!=='read')window.scrollTo(0,0)}catch(e){$app.innerHTML=empty('Something went wrong: '+esc(e.message),'<p><a href="#/home">Go home</a></p>')}}

addEventListener('beforeinstallprompt',e=>{e.preventDefault();window.installEvent=e});
if(!localLibrary&&'serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').then(reg=>{
 const ask=w=>toast('Update available',['Reload',()=>w.postMessage('SKIP_WAITING')]);
 if(reg.waiting&&navigator.serviceWorker.controller)ask(reg.waiting);
 reg.addEventListener('updatefound',()=>{const w=reg.installing;w.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)ask(w)})})
}).catch(console.warn);
let reloading;const hadSW=!!navigator.serviceWorker?.controller;navigator.serviceWorker?.addEventListener('controllerchange',()=>{if(hadSW&&!reloading){reloading=1;location.reload()}});
async function startIssue(){
 $app.innerHTML='<p class="mu" role="status">Opening your library…</p>';
 await loadLocalLibrary();
 try{await LocalFolderLibrary.restore?.()}catch{ /* Offer a user-initiated retry below. */ }
 addEventListener('hashchange',route);
 await route();
 // Render the app immediately; discover the public Drive library in the background.
 PublicDriveLibrary.initialize().then(()=>{
  if(!location.hash.startsWith('#/read/'))route();
 }).catch(e=>console.warn('Public Google Drive unavailable',e));
 if(LocalFolderLibrary.status().pending)toast('Allow access to your saved comics folder.', ['Reconnect',async()=>{
  try{
   const opening=LocalFolderLibrary.reconnect();
   toast('Opening your library…');
   await opening;
   await route();
   toast('Local library ready');
  }catch{toast('Open Settings to reconnect or select your series folder.')}
 }]);
}
startIssue();
