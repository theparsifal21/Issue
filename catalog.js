// Preloaded catalogs: metadata only. No comic pages are bundled. `cover` is empty until an authorized image URL is supplied.
const CATALOG=[
{id:'inv',name:'Invincible',publisher:'Image Comics',start:2003,end:2018,count:144,status:'Completed',writers:['Robert Kirkman'],artists:['Cory Walker','Ryan Ottley','Cliff Rathburn'],genres:['Superhero','Drama'],cover:'',url:'https://imagecomics.com/comics/series/invincible',desc:'Mark Grayson inherits his father\u2019s powers and a legacy he never asked for. A superhero saga that never stays comfortable.'},
{id:'usm',name:'Ultimate Spider-Man',publisher:'Marvel Comics',start:2000,end:2009,count:133,status:'Completed',writers:['Brian Michael Bendis'],artists:['Mark Bagley','Stuart Immonen'],genres:['Superhero','Teen'],cover:'',url:'https://www.marvel.com/comics',desc:'The original 2000 series: Peter Parker retold for a new generation. Not the 2024 reboot.'},
{id:'ucs',name:'Ultimate Comics: Spider-Man',publisher:'Marvel Comics',start:2009,end:2011,count:15,extra:[150,151,152,153,154,155,156,157,158,159,160],status:'Completed',writers:['Brian Michael Bendis'],artists:['David Lafuente','Mark Bagley'],genres:['Superhero','Teen'],cover:'',url:'https://www.marvel.com/comics',desc:'Peter Parker\u2019s continuation after the original series: issues #1\u201315, then the numbering jumps to #150\u2013160.'},
{"id":"abs-batman","name":"Absolute Batman","publisher":"DC","start":2024,"end":"present","count":25,"status":"Ongoing / catalog snapshot","writers":[],"artists":[],"genres":["Superhero","Absolute Universe"],"cover":"","url":"https://www.comics.org/universe/577/issues/","desc":"A reimagined Bruce Wayne without his inherited fortune."},
{"id":"abs-superman","name":"Absolute Superman","publisher":"DC","start":2024,"end":"present","count":25,"status":"Ongoing / catalog snapshot","writers":[],"artists":[],"genres":["Superhero","Absolute Universe"],"cover":"","url":"https://www.comics.org/universe/577/issues/","desc":"A Superman shaped by a radically different upbringing."},
{"id":"abs-wonderwoman","name":"Absolute Wonder Woman","publisher":"DC","start":2024,"end":"present","count":26,"status":"Ongoing / catalog snapshot","writers":[],"artists":[],"genres":["Superhero","Absolute Universe"],"cover":"","url":"https://www.comics.org/universe/577/issues/","desc":"Diana rises from a different world and upbringing."},
{"id":"abs-flash","name":"Absolute Flash","publisher":"DC","start":2025,"end":"present","count":21,"status":"Ongoing / catalog snapshot","writers":[],"artists":[],"genres":["Superhero","Absolute Universe"],"cover":"","url":"https://www.comics.org/universe/577/issues/","desc":"A new take on Wally West and the Speed Force."},
{"id":"abs-greenlantern","name":"Absolute Green Lantern","publisher":"DC","start":2025,"end":"present","count":20,"status":"Ongoing / catalog snapshot","writers":[],"artists":[],"genres":["Superhero","Absolute Universe"],"cover":"","url":"https://www.comics.org/universe/577/issues/","desc":"A different origin for the Green Lantern mythology."},
{"id":"abs-martian","name":"Absolute Martian Manhunter","publisher":"DC","start":2025,"end":"present","count":12,"status":"Ongoing / catalog snapshot","writers":[],"artists":[],"genres":["Superhero","Absolute Universe"],"cover":"","url":"https://www.comics.org/universe/577/issues/","desc":"An unusual encounter transforms an investigator's perception of reality."},
{"id":"abs-evil","name":"Absolute Evil","publisher":"DC","start":2025,"end":"present","count":1,"status":"Ongoing / catalog snapshot","writers":[],"artists":[],"genres":["Superhero","Absolute Universe"],"cover":"","url":"https://www.comics.org/universe/577/issues/","desc":"A special exploring the villains of the Absolute Universe."},
{"id":"abs-greenarrow","name":"Absolute Green Arrow","publisher":"DC","start":2026,"end":"present","count":6,"status":"Ongoing / catalog snapshot","writers":[],"artists":[],"genres":["Superhero","Absolute Universe"],"cover":"","url":"https://www.comics.org/universe/577/issues/","desc":"A new interpretation of Green Arrow."},
{"id":"abs-catwoman","name":"Absolute Catwoman","publisher":"DC","start":2026,"end":"present","count":4,"status":"Ongoing / catalog snapshot","writers":[],"artists":[],"genres":["Superhero","Absolute Universe"],"cover":"","url":"https://www.comics.org/universe/577/issues/","desc":"A new interpretation of Selina Kyle."},
{"id":"abs-cassandra","name":"Absolute Cassandra Cain: The Shadow's Hand","publisher":"DC","start":2026,"end":"present","count":1,"status":"Ongoing / catalog snapshot","writers":[],"artists":[],"genres":["Superhero","Absolute Universe"],"cover":"","url":"https://www.comics.org/universe/577/issues/","desc":"A Cassandra Cain story in the Absolute Universe."}
];
// Keep baseline and imported numbers; never remove existing issues or reading progress.
const issueNumbers=(()=>{try{return JSON.parse(localStorage.getItem('issue-numbers')||'{}')||{}}catch{return {}}})();
const nums=s=>[...new Set([...Array.from({length:s.count},(_,i)=>i+1),...(s.extra||[]),...(Array.isArray(issueNumbers[s.id])?issueNumbers[s.id]:[])])].sort((a,b)=>a-b);
function rememberIssue(id,n){if(!Number.isSafeInteger(n)||n<1||n>10000)return;const s=CATALOG.find(x=>x.id===id);if(!s||nums(s).includes(n))return;issueNumbers[id]=[...(issueNumbers[id]||[]),n];try{localStorage.setItem('issue-numbers',JSON.stringify(issueNumbers))}catch{}}
async function syncIssueNumbers(){
 const key='issue-number-check';try{if(Date.now()-Number(localStorage.getItem(key)||0)<86400000)return false;localStorage.setItem(key,String(Date.now()))}catch{}
 let changed=false;
 for(const s of CATALOG.filter(x=>x.id.startsWith('abs-'))){
  try{
   const url='https://www.comics.org/api/series/name/'+encodeURIComponent(s.name)+'/year/'+s.start+'/?format=json';
   const res=await fetch(url,{signal:AbortSignal.timeout(10000),credentials:'omit'});
   if(res.status===429||res.status===403)break;
   if(!res.ok)continue;
   const body=await res.json(),rows=Array.isArray(body)?body:body.results;
   if(!Array.isArray(rows))continue;
   const matches=rows.filter(x=>x.name===s.name&&Number(x.year_began)===s.start&&x.country==='us'&&x.language==='en');
   if(matches.length!==1||!Array.isArray(matches[0].issue_descriptors))continue;
   for(const d of matches[0].issue_descriptors){
    const m=String(d).trim().match(/^#?\s*(\d+)$/);if(!m)continue;
    const n=Number(m[1]);if(n>0&&n<=10000&&!nums(s).includes(n)){rememberIssue(s.id,n);changed=true}
   }
  }catch(e){console.warn('Issue number sync unavailable',e);break}
 }
 return changed;
}
const years=s=>s.start+'\u2013'+s.end;
