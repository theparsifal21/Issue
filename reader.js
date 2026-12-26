// Reader: single / double / scroll, LTR/RTL, fit modes, zoom, brightness. Page object URLs are created on demand and revoked when far away.
const IMG=/\.(jpe?g|png|webp|gif|avif)$/i,nat=(a,b)=>a.localeCompare(b,undefined,{numeric:true,sensitivity:'base'});
async function extractPages(files){
 const pages=[],pdfs=[];
 for(const f of [...files].sort((a,b)=>nat(a.name,b.name))){
  if(/\.(cbz|zip)$/i.test(f.name)){
   if(!window.JSZip)throw Error('CBZ decoder not loaded. Connect once to download it, then reload.');
   const z=await JSZip.loadAsync(f);
   for(const n of Object.keys(z.files).filter(n=>IMG.test(n)&&!z.files[n].dir&&!/(^|\/)(__MACOSX|\.)/.test(n)).sort(nat))pages.push(await z.files[n].async('blob'));
  }else if(/\.pdf$/i.test(f.name))pdfs.push(f);
  else if(f.type.startsWith('image/')||IMG.test(f.name))pages.push(f);
 }
 return{pages,pdfs};
}
function openReader(root,{title,previous,next,pages,start,pdfs,onProgress,onExit,onPrevIssue,onNextIssue}){
 const P=Store.prefs(),total=pages.length,urls=new Map(),dims=new Map();
 let p=Math.min(Math.max(start||0,0),Math.max(total-1,0)),mode=P.mode,fit=P.fit,dir=P.dir,zoom=P.zoom,bright=1,io=null,seq=0,uiT;
 const url=i=>{if(!urls.has(i))urls.set(i,URL.createObjectURL(pages[i]));return urls.get(i)};
 const trim=keep=>{for(const[i,u]of urls)if(!keep.has(i)){URL.revokeObjectURL(u);urls.delete(i)}};
 const dim=i=>dims.get(i)||new Promise(ok=>{const im=new Image();im.onload=()=>{const d=im.naturalWidth>im.naturalHeight;dims.set(i,d);ok(d)};im.onerror=()=>ok(false);im.src=url(i)});
 root.innerHTML=`<div class="rd" id="rd"><div class="rtop ui"><button id="x" aria-label="Exit reader">\u2715</button><b>${esc(title)}</b><span></span><button id="pi" ${previous?'':'disabled'} aria-label="Previous issue ${esc(previous||'unavailable')}">‹ ${esc(previous||'Start')}</button><button id="ni" ${next?'':'disabled'} aria-label="Next issue ${esc(next||'unavailable')}">${esc(next||'End')} ›</button><button id="fs" aria-label="Fullscreen">\u26F6</button></div>
 <div class="stage" id="stage"></div>
 <div class="rbot ui"><button id="pv" aria-label="Previous page">\u2039</button><input id="rg" type="range" min="1" max="${total}" aria-label="Page"><span id="ct"></span><button id="nx" aria-label="Next page">\u203A</button>
 <select id="md" aria-label="Reading mode"><option value="single">Single</option><option value="double">Double</option><option value="scroll">Scroll</option></select>
 <select id="ft" aria-label="Fit"><option value="width">Fit width</option><option value="height">Fit height</option><option value="orig">Original</option></select>
 <select id="dr" aria-label="Direction"><option value="ltr">Left to right</option><option value="rtl">Right to left</option></select>
 <button id="zo" aria-label="Zoom out">\u2212</button><button id="zi" aria-label="Zoom in">+</button><input id="br" type="range" min="40" max="120" value="100" aria-label="Brightness"></div></div>`;
 const $=s=>root.querySelector(s),stage=$('#stage'),rd=$('#rd');
 $('#md').value=mode;$('#ft').value=fit;$('#dr').value=dir;
 const step=async(d)=>{ // d=+1/-1 in reading order
  if(mode==='scroll')return;
  if(mode==='single'){p=Math.min(total-1,Math.max(0,p+d))}
  else if(d>0){p=Math.min(total-1,p+((p>0&&p+1<total&&!await dim(p)&&!await dim(p+1))?2:1));}
  else{const q=p-1;p=q<=0?0:(q>=1&&!(await dim(q))&&!(await dim(q-1))&&q-1>=1)?q-1:q}
  show()};
 async function show(){
  const my=++seq;stage.className='stage '+mode+' fit-'+fit+(dir==='rtl'?' rtl':'');stage.style.setProperty('--z',zoom);stage.style.filter=`brightness(${bright})`;
  if(io){io.disconnect();io=null}
  if(mode==='scroll'){
   stage.innerHTML=pages.map((_,i)=>`<img data-i="${i}" alt="Page ${i+1}" class="ph">`).join('');
   io=new IntersectionObserver(es=>{es.forEach(e=>{const i=+e.target.dataset.i;if(e.isIntersecting){e.target.src=url(i);e.target.classList.remove('ph');if(e.intersectionRatio>.5){p=i;mark()}}})},{root:stage,rootMargin:'100% 0px',threshold:[0,.5]});
   stage.querySelectorAll('img').forEach(im=>io.observe(im));
   requestAnimationFrame(()=>stage.querySelector(`[data-i="${p}"]`)?.scrollIntoView());
   // free pages far from view
   stage.onscroll=()=>{clearTimeout(stage._t);stage._t=setTimeout(()=>{trim(new Set([p-2,p-1,p,p+1,p+2,p+3]));stage.querySelectorAll('img').forEach(im=>{const i=+im.dataset.i;if(!urls.has(i)&&im.src){im.removeAttribute('src');im.classList.add('ph')}})},400)};
   return mark();
  }
  stage.onscroll=null;let idx=[p];
  if(mode==='double'&&p>0&&p+1<total){const a=await dim(p),b=await dim(p+1);if(my!==seq)return;if(!a&&!b)idx=[p,p+1]}
  if(dir==='rtl')idx.reverse();
  stage.innerHTML=idx.map(i=>`<img src="${url(i)}" alt="Page ${i+1}">`).join('');
  trim(new Set([p-1,p,p+1,p+2]));stage.scrollTo(0,0);mark();
  [p+1,p+2].forEach(i=>i<total&&dim(i)); // preload
 }
 function mark(){$('#ct').textContent=`${p+1} / ${total}`;$('#rg').value=p+1;onProgress(p,p>=total-1)}
 const toggleUI=()=>{rd.classList.toggle('hide');clearTimeout(uiT)};
 stage.addEventListener('click',e=>{if(mode==='scroll'){toggleUI();return}const x=e.clientX/stage.clientWidth;if(x<.3)step(dir==='rtl'?1:-1);else if(x>.7)step(dir==='rtl'?-1:1);else toggleUI()});
 let sx=null;stage.addEventListener('touchstart',e=>{sx=e.touches[0].clientX},{passive:true});
 stage.addEventListener('touchend',e=>{if(sx==null||mode==='scroll'||zoom>1)return;const dx=e.changedTouches[0].clientX-sx;sx=null;if(Math.abs(dx)>60){e.preventDefault();step((dx<0)===(dir==='ltr')?1:-1)}});
 const keys=e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)&&e.key!=='Escape')return;const k=e.key,r=dir==='rtl';
  if(k==='ArrowRight')step(r?-1:1);else if(k==='ArrowLeft')step(r?1:-1);else if(k==='ArrowDown'){e.preventDefault();if(mode==='scroll'){const target=Math.min(total-1,p+1);stage.querySelector(`[data-i="${target}"]`)?.scrollIntoView({behavior:'smooth',block:'start'})}else step(1)}else if(k==='ArrowUp'&&mode==='scroll'){e.preventDefault();const target=Math.max(0,p-1);stage.querySelector(`[data-i="${target}"]`)?.scrollIntoView({behavior:'smooth',block:'start'})}else if(k===' '&&mode!=='scroll'){e.preventDefault();step(1)}else if(k==='Escape'&&!document.fullscreenElement)onExit();else if(k==='f')$('#fs').click()};
 document.addEventListener('keydown',keys);
 const pref=()=>{Store.meta.prefs={...Store.meta.prefs,mode,fit,dir,zoom};Store.saveM()};
 $('#x').onclick=()=>onExit();$('#pi').onclick=()=>onPrevIssue();$('#ni').onclick=()=>onNextIssue();
 $('#pv').onclick=()=>step(-1);$('#nx').onclick=()=>step(1);
 $('#rg').oninput=e=>{p=+e.target.value-1;show()};
 $('#md').onchange=e=>{mode=e.target.value;pref();show()};$('#ft').onchange=e=>{fit=e.target.value;pref();show()};$('#dr').onchange=e=>{dir=e.target.value;pref();show()};
 $('#zi').onclick=()=>{zoom=Math.min(3,zoom+.25);stage.style.setProperty('--z',zoom)};$('#zo').onclick=()=>{zoom=Math.max(.5,zoom-.25);stage.style.setProperty('--z',zoom)};
 $('#br').oninput=e=>{bright=e.target.value/100;stage.style.filter=`brightness(${bright})`};
 $('#fs').onclick=()=>document.fullscreenElement?document.exitFullscreen():root.requestFullscreen?.().catch(()=>{});
 show();
 return()=>{seq++;clearTimeout(stage._t);document.removeEventListener('keydown',keys);if(io)io.disconnect();urls.forEach(URL.revokeObjectURL);urls.clear()};
}
