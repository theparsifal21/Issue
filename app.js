
// Automatic series covers: GCD issue search followed by issue detail.
const gcdCoverCache=(()=>{try{return JSON.parse(localStorage.getItem('issue-gcd-covers')||'{}')}catch{return {}}})();
for(const s of CATALOG)if(gcdCoverCache[s.id]?.url)s.cover=gcdCoverCache[s.id].url;
async function syncGcdCovers(){
 const api='https://www.comics.org/api/';
 const get=async u=>{const x=new URL(u,api);if(x.origin!=='https://www.comics.org')throw Error('Unexpected GCD URL');x.searchParams.set('format','json');const r=await fetch(x,{signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('GCD HTTP '+r.status);return r.json()};
 for(const s of CATALOG){
  if(gcdCoverCache[s.id]&&Date.now()-gcdCoverCache[s.id].time<7*86400000)continue;
  try{
   const name=s.id==='ucs'?'Ultimate Comics Spider-Man':s.name;
   const data=await get(api+'series/name/'+encodeURIComponent(name)+'/issue/1/year/'+s.start+'/');
   const rows=Array.isArray(data)?data:data.results||[];
   const norm=x=>String(x||'').toLowerCase().replace(/[^a-z0-9]/g,'');
   const hit=rows.find(x=>norm(x.series_name)===norm(name)&&!x.variant_of)||rows.find(x=>norm(x.series_name)===norm(name));
   if(!hit?.api_url)continue;
   const issue=await get(hit.api_url);
   if(!issue.cover)continue;
   const url=new URL(issue.cover,api);if(url.protocol!=='https:')continue;
   s.cover=url.href;gcdCoverCache[s.id]={url:s.cover,time:Date.now()};
   localStorage.setItem('issue-gcd-covers',JSON.stringify(gcdCoverCache));
   document.querySelectorAll('[data-cover-series="'+s.id+'"]').forEach(el=>{if(!el.querySelector('img')){const im=document.createElement('img');im.loading='lazy';im.alt='';im.src=s.cover;im.onerror=()=>im.remove();el.prepend(im)}});
  }catch(e){console.warn('GCD cover sync stopped:',e);break}
  await new Promise(resolve=>setTimeout(resolve,3000));
 }
}

const VERSION='2.0.3',$app=document.querySelector('#app'),dlg=document.querySelector('#dlg');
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
const done=s=>nums(s).filter(n=>P[Store.key(s.id,n)]?.done).length;
const pct=s=>Math.round(done(s)/nums(s).length*100);
const started=s=>nums(s).some(n=>P[Store.key(s.id,n)]);
const STATUS={none:'Not started',reading:'Reading',completed:'Completed',hold:'On hold',plan:'Plan to read'};
const status=s=>M.status[s.id]||(pct(s)===100?'completed':started(s)?'reading':'none');
const hue=id=>({inv:'#3a1b22',usm:'#1b2438',ucs:'#2a1d33'}[id]||'#2a1519');
const cover=(s,label)=>`<div class="cv" ${!label?`data-cover-series="${s.id}"`:``} style="--cc:${hue(s.id)}">${!label&&s.cover?`<img loading="lazy" src="${esc(s.cover)}" alt="" onerror="this.remove()">`:''}<span>${esc(label||s.name)}</span></div>`;
const card=s=>`<button class="card" data-s="${s.id}" aria-label="${esc(s.name)}">${cover(s)}<h3>${esc(s.name)}</h3><div class="mu">${s.start} \u00B7 ${done(s)}/${nums(s).length} read</div><div class="bar"><i style="width:${pct(s)}%"></i></div></button>`;
const bind=()=>$app.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>location.hash='#/series/'+b.dataset.s);
const lastRead=()=>Object.entries(P).filter(([,v])=>v.t).sort((a,b)=>b[1].t-a[1].t).map(([k,v])=>{const i=k.lastIndexOf(':'),s=S(k.slice(0,i));return s&&{s,n:+k.slice(i+1),k,v}}).filter(Boolean);
const empty=(t,a)=>`<div class="empty">${t}${a||''}</div>`;
function toggleLib(id){M.lib[id]=!Store.inLib(id);Store.saveM()}

// ---------- views ----------
const views={
home(){
 const lr=lastRead(),inProg=lr.filter(x=>!x.v.done).filter((x,i,a)=>a.findIndex(y=>y.s===x.s)===i).slice(0,8),feat=inProg[0]?.s||CATALOG[0];
 const lib=CATALOG.filter(s=>Store.inLib(s.id)),rec=CATALOG.filter(s=>!Store.inLib(s.id)&&lib.some(l=>l.publisher===s.publisher||l.genres.some(g=>s.genres.includes(g))));
 $app.innerHTML=`<section class="hero" style="--hc:${hue(feat.id)}">${feat.cover?`<img class="bg" src="${esc(feat.cover)}" alt="" onerror="this.remove()">`:''}<div><h1>${esc(feat.name)}</h1><p class="mu">${esc(feat.publisher)} \u00B7 ${years(feat)} \u00B7 ${nums(feat).length} issues</p><p>${esc(feat.desc)}</p><div class="row"><button class="pri" id="fr">${started(feat)?'Continue reading':'Start reading'}</button><button id="fl">${Store.inLib(feat.id)?'In library':'Add to library'}</button></div></div></section>
 <h2>Continue reading</h2>${inProg.length?`<div class="rail">${inProg.map(x=>`<button class="card" data-r="${x.k}">${cover(x.s,x.s.name)}<h3>${esc(x.s.name)} #${x.n}</h3><div class="mu">Page ${(x.v.page||0)+1}</div><div class="bar"><i style="width:${x.v.done?100:0}%"></i></div></button>`).join('')}</div>`:empty('Nothing started yet. Open a series and import an issue to begin.')}
 <h2>My library</h2>${lib.length?`<div class="grid">${lib.map(card).join('')}</div>`:empty('Your library is empty. Add a series from Discover.')}
 <h2>Recently added</h2><div id="ra"></div>${rec.length?`<h2>Recommended</h2><div class="grid">${rec.map(card).join('')}</div>`:''}`;
 const first=()=>{const l=lastRead().find(x=>x.s===feat&&!x.v.done);if(l)return`#/read/${l.s.id}/${l.n}`;return`#/read/${feat.id}/${nums(feat)[0]}`};
 $app.querySelector('#fr').onclick=()=>location.hash=first();
 $app.querySelector('#fl').onclick=()=>{toggleLib(feat.id);views.home()};
 $app.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{const i=b.dataset.r.lastIndexOf(':');location.hash=`#/read/${b.dataset.r.slice(0,i)}/${b.dataset.r.slice(i+1)}`});
 const imp=Object.entries(M.imports).sort((a,b)=>b[1]-a[1]).slice(0,6);
 $app.querySelector('#ra').innerHTML=imp.length?`<div class="lst">${imp.map(([k])=>{const i=k.lastIndexOf(':'),s=S(k.slice(0,i));return s?`<a class="irow" href="#/read/${s.id}/${k.slice(i+1)}">${esc(s.name)} #${k.slice(i+1)}</a>`:''}).join('')}</div>`:empty('Imported issues will appear here. Online providers are not connected yet.');
 bind()},

discover(){
 $app.innerHTML=`<h1>Discover</h1><div class="tools"><input id="q" type="search" placeholder="Search comics and sources" aria-label="Search"></div><div id="res"></div><h2>Sources</h2><div class="lst" id="src"></div>`;
 const res=$app.querySelector('#res');
 Promise.all(Providers.list.map(async p=>({p,a:await p.checkAvailability()}))).then(r=>$app.querySelector('#src').innerHTML=r.map(({p,a})=>`<div class="irow"><div class="g"><b>${p.label}</b><div class="mu">${p.kind==='metadata'?'Metadata':'External link'} \u00B7 ${a.ok?'Available':esc(a.reason)}</div></div><span class="tag ${a.ok?'ok':''}">${a.ok?'Online':'Unavailable'}</span>${p.url?`<a href="${p.url}" target="_blank" rel="noopener">Open</a>`:''}</div>`).join(''));
 let t;$app.querySelector('#q').oninput=e=>{clearTimeout(t);t=setTimeout(async()=>{const q=e.target.value.trim();if(!q){res.innerHTML='';return}
  const local=CATALOG.filter(s=>s.name.toLowerCase().includes(q.toLowerCase()));
  res.innerHTML=`<h2>In ISSUE.</h2>${local.length?`<div class="grid">${local.map(card).join('')}</div>`:empty('No matching series in your catalog.')}<div id="rem"></div>`;bind();
  const out=await Providers.searchAll(q);if(e.target.value.trim()!==q)return;
  const el=res.querySelector('#rem');if(el)el.innerHTML=out.map(o=>o.error?`<p class="mu">${o.p.label}: ${esc(o.error)}</p>`:o.items.map(i=>`<p>${i.external?`<a href="${i.external}" target="_blank" rel="noopener">${esc(i.title)}</a>`:esc(i.name||i.title||'')}</p>`).join('')).join('')},250)}},

library(){
 const L=JSON.parse(localStorage.getItem('issue-view')||'{"v":"grid","sort":"title"}');
 const opt=(a,all)=>`<option value="">${all}</option>`+[...new Set(a)].sort().map(x=>`<option>${esc(x)}</option>`).join('');
 $app.innerHTML=`<h1>Library</h1><div class="tools"><input id="q" type="search" placeholder="Search library" aria-label="Search"><select id="pu" aria-label="Publisher">${opt(CATALOG.map(s=>s.publisher),'All publishers')}</select><select id="ge" aria-label="Genre">${opt(CATALOG.flatMap(s=>s.genres),'All genres')}</select><select id="yr" aria-label="Year">${opt(CATALOG.map(s=>s.start),'Any year')}</select><select id="st" aria-label="Status"><option value="">Any status</option>${Object.entries(STATUS).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}<option value="fav">Favourites</option></select><select id="so" aria-label="Sort"><option value="title">Title</option><option value="read">Recently read</option><option value="added">Recently added</option><option value="prog">Progress</option></select><button id="vw">${L.v==='grid'?'List':'Grid'}</button></div><div id="out"></div>`;
 const g=s=>$app.querySelector(s);g('#so').value=L.sort;
 const draw=()=>{const q=g('#q').value.toLowerCase(),pu=g('#pu').value,ge=g('#ge').value,yr=g('#yr').value,st=g('#st').value,lr=lastRead();
  let r=CATALOG.filter(s=>Store.inLib(s.id)&&s.name.toLowerCase().includes(q)&&(!pu||s.publisher===pu)&&(!ge||s.genres.includes(ge))&&(!yr||String(s.start)===yr)&&(!st||(st==='fav'?M.fav[s.id]:status(s)===st)));
  const so=g('#so').value,lt=s=>lr.find(x=>x.s===s)?.v.t||0;
  r.sort(so==='read'?(a,b)=>lt(b)-lt(a):so==='prog'?(a,b)=>pct(b)-pct(a):so==='added'?(a,b)=>(M.lib[b.id]||0)-(M.lib[a.id]||0):(a,b)=>a.name.localeCompare(b.name));
  g('#out').innerHTML=!r.length?empty('No series match these filters.'):L.v==='grid'?`<div class="grid">${r.map(card).join('')}</div>`:`<div class="lst">${r.map(s=>`<button class="irow card" data-s="${s.id}"><div class="g"><h3>${esc(s.name)}${M.fav[s.id]?' \u2605':''}</h3><div class="mu">${esc(s.publisher)} \u00B7 ${years(s)} \u00B7 ${STATUS[status(s)]}</div></div><span class="mu">${pct(s)}%</span></button>`).join('')}</div>`;bind()};
 $app.querySelectorAll('.tools input,.tools select').forEach(e=>e.oninput=()=>{localStorage.setItem('issue-view',JSON.stringify({...L,sort:g('#so').value}));draw()});
 g('#vw').onclick=()=>{L.v=L.v==='grid'?'list':'grid';localStorage.setItem('issue-view',JSON.stringify({...L,sort:g('#so').value}));views.library()};draw()},

async series(id){
 const s=S(id);if(!s){$app.innerHTML=empty('Series not found.','<p><a href="#/library">Back to library</a></p>');return}
 const keys=new Set(await Store.getKeys());const lv=localStorage.getItem('issue-iv')||'list';
 $app.innerHTML=`<div class="det">${cover(s)}<div><h1>${esc(s.name)}</h1><dl><dt>Publisher</dt><dd>${esc(s.publisher)}</dd><dt>Writers</dt><dd>${esc(s.writers.join(', '))}</dd><dt>Artists</dt><dd>${esc(s.artists.join(', '))}</dd><dt>Published</dt><dd>${years(s)} \u00B7 ${s.status}</dd><dt>Genres</dt><dd>${esc(s.genres.join(', '))}</dd><dt>Issues</dt><dd>${nums(s).length} \u00B7 ${done(s)} read</dd><dt>Status</dt><dd><select id="ss">${Object.entries(STATUS).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></dd></dl><p>${esc(s.desc)}</p><div class="row"><button class="pri" id="go">${started(s)?'Continue reading':'Start reading'}</button><button id="fv">${M.fav[s.id]?'\u2605 Favourited':'\u2606 Favourite'}</button><button id="lb">${Store.inLib(s.id)?'Remove from library':'Add to library'}</button><a href="${s.url}" target="_blank" rel="noopener">Publisher page</a></div></div></div>
 <h2>Issues</h2><div class="row"><input id="f" placeholder="Find issue number" aria-label="Find issue"><button id="iv">${lv==='grid'?'List':'Grid'} view</button></div><br><div id="il" class="${lv==='grid'?'grid':'lst'}"></div>`;
 const q=x=>$app.querySelector(x);q('#ss').value=status(s);q('#ss').onchange=e=>{M.status[s.id]=e.target.value;Store.saveM()};
 q('#fv').onclick=()=>{M.fav[s.id]=!M.fav[s.id];Store.saveM();views.series(id)};q('#lb').onclick=()=>{toggleLib(id);views.series(id)};
 q('#go').onclick=()=>{const l=lastRead().find(x=>x.s===s);location.hash=`#/read/${id}/${l?l.n:nums(s)[0]}`};
 q('#iv').onclick=()=>{localStorage.setItem('issue-iv',lv==='grid'?'list':'grid');views.series(id)};
 const draw=()=>{const f=q('#f').value;q('#il').innerHTML=nums(s).filter(n=>String(n).includes(f)).map(n=>{const k=Store.key(id,n),pr=P[k],loc=keys.has(k);
  const st=pr?.done?'Read':pr?'In progress':'Unread';
  return lv==='grid'?`<a class="card" href="#/read/${id}/${n}" style="text-decoration:none;color:inherit">${cover(s,'#'+n)}<div class="mu">${st}${loc?' \u00B7 Local':''}</div></a>`:
  `<div class="irow">${cover(s,'#'+n)}<div class="g"><b>${esc(s.name)} #${n}</b><div class="mu">${st}</div></div><span class="tag ${loc?'ok':''}">${loc?'On this device':'Not imported'}</span><span class="tag">Online: not linked</span><a href="#/read/${id}/${n}" class="pri" style="padding:9px 14px;text-decoration:none;color:inherit;border-radius:3px">${loc?'Read':'Import'}</a><button data-t="${n}" aria-label="Toggle read">${pr?.done?'\u2713 Read':'Mark read'}</button></div>`}).join('')||empty('No issue with that number.');
  q('#il').querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{const k=Store.key(id,b.dataset.t);Store.setProg(k,{done:!P[k]?.done});views.series(id)})};
 q('#f').oninput=draw;draw()},

history(){const h=lastRead();$app.innerHTML=`<h1>History</h1><br>${h.length?`<div class="lst">${h.map(x=>`<a class="irow" href="#/read/${x.s.id}/${x.n}" style="color:inherit;text-decoration:none"><div class="g"><b>${esc(x.s.name)} #${x.n}</b><div class="mu">Page ${(x.v.page||0)+1} \u00B7 ${new Date(x.v.t).toLocaleString()}${x.v.done?' \u00B7 Read':''}</div></div></a>`).join('')}</div>`:empty('Reading activity will show here.')}`},

async downloads(){
 const [sizes,est]=await Promise.all([Store.sizes(),navigator.storage?.estimate?.().catch(()=>null)]);const ks=Object.keys(sizes),tot=Object.values(sizes).reduce((a,b)=>a+b,0);
 $app.innerHTML=`<h1>Downloads</h1><p class="mu">Imported files on this device: ${ks.length} issues, ${fmt(tot)}${est?.quota?` \u00B7 browser quota ${fmt(est.usage)} / ${fmt(est.quota)}`:''}</p><div class="row"><label class="pri" style="padding:10px 16px;cursor:pointer;border-radius:3px">Import files<input id="bi" type="file" multiple hidden accept=".cbz,.zip,.pdf,image/*"></label><span class="mu">CBR is not supported. Filenames are matched automatically and you can correct them before saving.</span></div><br>${ks.length?`<div class="lst">${ks.map(k=>{const i=k.lastIndexOf(':'),s=S(k.slice(0,i));return`<div class="irow"><div class="g"><b>${esc(s?s.name:k)} #${k.slice(i+1)}</b><div class="mu">${fmt(sizes[k])}</div></div><button data-d="${esc(k)}">Remove file</button></div>`}).join('')}</div>`:empty('No imported issues yet.')}`;
 $app.querySelectorAll('[data-d]').forEach(b=>b.onclick=async()=>{if(confirm('Remove this imported file? Your reading progress is kept.')){await Store.delFiles(b.dataset.d);views.downloads()}});
 $app.querySelector('#bi').onchange=e=>importDialog([...e.target.files])},

settings(){
 const p=Store.prefs();$app.innerHTML=`<h1>Settings</h1><h2>Reading</h2><div class="row"><label>Mode <select id="m"><option value="single">Single</option><option value="double">Double</option><option value="scroll">Scroll</option></select></label><label>Zoom/fit <select id="f"><option value="width">Fit width</option><option value="height">Fit height</option><option value="orig">Original</option></select></label><label>Direction <select id="d"><option value="ltr">Left to right</option><option value="rtl">Right to left</option></select></label></div>
 <h2>Providers</h2><p class="mu">Optional Cloudflare Worker URL for metadata sources. API keys live in the Worker, never in this app.</p><div class="row"><input id="w" placeholder="https://your-worker.workers.dev" value="${esc(M.worker||'')}" aria-label="Worker URL"><button id="ws">Save</button></div>
 <h2>Backup</h2><p class="mu">Exports progress, statuses, favourites and preferences. Imported comic files are not included.</p><div class="row"><button id="ex">Export JSON</button><label class="ghost" style="border:1px solid var(--ln);padding:9px 14px;cursor:pointer;border-radius:3px">Import JSON<input id="im" type="file" accept=".json" hidden></label></div>
 <h2>Install and updates</h2><div class="row"><button id="in">Install app</button><button id="up">Check for update</button></div><p class="mu" id="ih">If install is unavailable: iOS Safari \u2192 Share \u2192 Add to Home Screen. Android/desktop Chrome \u2192 browser menu \u2192 Install.</p>
 <h2>Storage</h2><div class="row"><button id="cc">Clear app cache</button><button id="da" style="border-color:var(--ac)">Delete all imported files</button></div><p class="mu">Clearing the cache only removes saved app files and re-downloads them. Deleting imported files removes comic files but keeps progress.</p><p class="mu">ISSUE. v${VERSION}</p>`;
 const q=x=>$app.querySelector(x);q('#m').value=p.mode;q('#f').value=p.fit;q('#d').value=p.dir;
 [['#m','mode'],['#f','fit'],['#d','dir']].forEach(([s,k])=>q(s).onchange=e=>{M.prefs[k]=e.target.value;Store.saveM();toast('Saved')});
 q('#ws').onclick=()=>{M.worker=q('#w').value.trim().replace(/\/$/,'');Store.saveM();toast('Saved')};
 q('#ex').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([Store.exportJSON()],{type:'application/json'}));a.download='issue-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1e3)};
 q('#im').onchange=async e=>{try{if(!confirm('Merge this backup into your current data?'))return;Store.importJSON(await e.target.files[0].text());toast('Backup restored')}catch(x){toast(x.message)}};
 q('#in').onclick=()=>window.installEvent?window.installEvent.prompt():toast('Use your browser menu to install ISSUE.');
 q('#up').onclick=async()=>{const r=await navigator.serviceWorker?.getRegistration();if(!r)return toast('Offline mode is not active.');await r.update();toast(r.waiting||r.installing?'Update ready':'You have the latest version')};
 q('#cc').onclick=async()=>{if(confirm('Clear the app cache? Imported comics and progress are not affected.')){await Promise.all((await caches.keys()).filter(k=>k.startsWith('issue-v')).map(k=>caches.delete(k)));toast('Cache cleared. Reload while online.')}};
 q('#da').onclick=async()=>{if(confirm('Delete ALL imported comic files from this device? Reading progress is kept.')&&confirm('This cannot be undone. Delete files?')){for(const k of await Store.keys())await Store.delFiles(k);toast('Imported files deleted')}}}
};
Store.getKeys=Store.keys;

// ---------- import with manual correction ----------
function guess(name){const n=name.replace(/\.[^.]+$/,'').toLowerCase(),m=[...n.matchAll(/#?\b0*(\d{1,3})\b/g)].pop();
 const s=/ultimate comics/.test(n)?S('ucs'):/invincible/.test(n)?S('inv'):/ultimate/.test(n)?S('usm'):null;return{s:s?.id||'',n:m?+m[1]:''}}
function importDialog(files){
 const rows=files.map(f=>({f,...guess(f.name)}));
 dlg.innerHTML=`<h3>Check before importing</h3><table>${rows.map((r,i)=>`<tr><td>${esc(r.f.name)}</td><td><select data-i="${i}" data-k="s"><option value="">Choose series</option>${CATALOG.map(s=>`<option value="${s.id}" ${s.id===r.s?'selected':''}>${esc(s.name)}</option>`).join('')}</select></td><td><input data-i="${i}" data-k="n" type="number" min="1" style="width:84px" value="${r.n}" aria-label="Issue number"></td></tr>`).join('')}</table><p class="mu">Several files with the same series and issue are combined into one issue.</p><div class="row"><button class="pri" id="ok">Import</button><button id="no">Cancel</button></div>`;
 dlg.showModal();dlg.querySelectorAll('[data-i]').forEach(e=>e.onchange=()=>rows[e.dataset.i][e.dataset.k]=e.value);
 dlg.querySelector('#no').onclick=()=>dlg.close();
 dlg.querySelector('#ok').onclick=async()=>{const by={};let bad=0;rows.forEach(r=>{const s=S(r.s);if(!s||!nums(s).includes(+r.n)){bad++;return}(by[Store.key(r.s,+r.n)]??=[]).push(r.f)});
  if(bad){toast(bad+' file(s) need a valid series and issue number.');return}
  try{for(const[k,f]of Object.entries(by)){const old=await Store.getFiles(k);if(old?.length&&!confirm(`Replace existing files for ${k}?`))continue;await Store.putFiles(k,f)}dlg.close();toast('Imported');if(location.hash==='#/downloads')views.downloads()}catch(e){toast('Import failed: '+e.message)}}}

// ---------- reader route ----------
let cleanup=null;
async function readRoute(id,n){
 const s=S(id);if(!s||!nums(s).includes(n)){location.hash='#/library';return}
 const k=Store.key(id,n),list=nums(s),at=list.indexOf(n);
 $app.innerHTML='<div class="sk"></div>';
 let files;try{files=await Store.getFiles(k)}catch(e){$app.innerHTML=empty('Could not read storage: '+esc(e.message));return}
 const go=d=>{const m=list[at+d];m?location.hash=`#/read/${id}/${m}`:toast('No more issues in this series')};
 if(!files){
  $app.innerHTML=`<h1>${esc(s.name)} #${n}</h1><p class="mu">This issue is not on your device. Online reading is not connected, so import your own copy.</p><div class="row"><label class="pri" style="padding:10px 16px;cursor:pointer;border-radius:3px">Import file(s)<input id="fi" type="file" multiple hidden accept=".cbz,.zip,.pdf,image/*"></label><a href="#/series/${id}">Back to issues</a></div>`;
  $app.querySelector('#fi').onchange=async e=>{try{await Store.putFiles(k,[...e.target.files]);readRoute(id,n)}catch(x){toast('Import failed: '+x.message)}};return}
 let r;try{r=await extractPages(files)}catch(e){$app.innerHTML=empty('Could not open this issue: '+esc(e.message),`<p><a href="#/series/${id}">Back</a></p>`);return}
 if(!r.pages.length){$app.innerHTML=`<h1>${esc(s.name)} #${n}</h1><p>${r.pdfs.length?'PDF files open in your device viewer. Page-by-page reading is available for CBZ, ZIP and images.':'No readable pages found in this file.'}</p>${r.pdfs.map((f,i)=>`<p><a href="${(window._pu=URL.createObjectURL(f))}" target="_blank" rel="noopener">Open ${esc(f.name)}</a></p>`).join('')}<a href="#/series/${id}">Back to issues</a>`;return}
 cleanup=openReader($app,{title:`${s.name} #${n}`,pages:r.pages,start:P[k]?.page||0,
  onProgress:(pg,end)=>Store.setProg(k,end?{page:pg,done:true}:{page:pg}),onExit:()=>location.hash='#/series/'+id,onPrevIssue:()=>go(-1),onNextIssue:()=>go(1)})}

// ---------- router ----------
async function route(){
 if(cleanup){cleanup();cleanup=null}if(window._pu){URL.revokeObjectURL(window._pu);window._pu=null}
 const [r='home',a,b]=location.hash.replace(/^#\//,'').split('/');drawNav(r==='series'||r==='read'?'library':r);
 document.querySelector('#side').style.display=r==='read'?'none':'';document.querySelector('#tabs').style.display=r==='read'?'none':'';
 $app.style.marginLeft=r==='read'?'0':'';$app.style.padding=r==='read'?'0':'';
 try{if(r==='read')await readRoute(a,+b);else await (views[r]||views.home)(a);if(r!=='read')window.scrollTo(0,0)}catch(e){$app.innerHTML=empty('Something went wrong: '+esc(e.message),'<p><a href="#/home">Go home</a></p>')}}
addEventListener('hashchange',route);
addEventListener('beforeinstallprompt',e=>{e.preventDefault();window.installEvent=e});
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').then(reg=>{
 const ask=w=>toast('Update available',['Reload',()=>w.postMessage('SKIP_WAITING')]);
 if(reg.waiting&&navigator.serviceWorker.controller)ask(reg.waiting);
 reg.addEventListener('updatefound',()=>{const w=reg.installing;w.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)ask(w)})})
}).catch(console.warn);
let reloading;const hadSW=!!navigator.serviceWorker?.controller;navigator.serviceWorker?.addEventListener('controllerchange',()=>{if(hadSW&&!reloading){reloading=1;location.reload()}});
route();

syncGcdCovers();
