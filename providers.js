// Reading providers and metadata providers are separate. Nothing here fakes pages: unavailable means unavailable.
const Providers=(()=>{
const base={searchComics:async()=>[],getComicDetails:async()=>null,getIssues:async()=>[],getIssuePages:async()=>{throw Error('This provider cannot supply pages.')},getCover:async()=>null};
const worker=()=>Store.meta.worker;
const viaWorker=(name,label)=>({...base,id:name,label,kind:'metadata',
 async checkAvailability(){if(!worker())return{ok:false,reason:'Set your Cloudflare Worker URL in Settings to enable this source.'};try{const r=await fetch(worker()+'/health/'+name,{cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);return{ok:true}}catch(e){return{ok:false,reason:'Worker unreachable: '+e.message}}},
 async searchComics(q){const r=await fetch(`${worker()}/${name}/search?q=${encodeURIComponent(q)}`);if(!r.ok)throw Error(label+' returned '+r.status);return r.json()}});
const external=(id,label,url)=>({...base,id,label,kind:'external',url,
 async checkAvailability(){return{ok:false,reason:'No authorized integration is implemented. Opens in a new tab.'}},
 async searchComics(q){return[{title:'Search "'+q+'" on '+label,external:url}]}});
return{list:[viaWorker('comicvine','Comic Vine'),viaWorker('metron','Metron'),external('batcave','BatCave (external link)','https://batcave.biz/')],
 async searchAll(q){const out=[];for(const p of this.list){try{out.push({p,items:await p.searchComics(q)})}catch(e){out.push({p,error:e.message})}}return out}}})();
