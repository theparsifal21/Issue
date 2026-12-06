// Preloaded catalogs: metadata only. No comic pages are bundled. `cover` is empty until an authorized image URL is supplied.
const CATALOG=[
{id:'inv',name:'Invincible',publisher:'Image Comics',start:2003,end:2018,count:144,status:'Completed',writers:['Robert Kirkman'],artists:['Cory Walker','Ryan Ottley','Cliff Rathburn'],genres:['Superhero','Drama'],cover:'',url:'https://imagecomics.com/comics/series/invincible',desc:'Mark Grayson inherits his father\u2019s powers and a legacy he never asked for. A superhero saga that never stays comfortable.'},
{id:'usm',name:'Ultimate Spider-Man',publisher:'Marvel Comics',start:2000,end:2009,count:133,status:'Completed',writers:['Brian Michael Bendis'],artists:['Mark Bagley','Stuart Immonen'],genres:['Superhero','Teen'],cover:'',url:'https://www.marvel.com/comics',desc:'The original 2000 series: Peter Parker retold for a new generation. Not the 2024 reboot.'},
{id:'ucs',name:'Ultimate Comics: Spider-Man',publisher:'Marvel Comics',start:2009,end:2011,count:15,extra:[150,151,152,153,154,155,156,157,158,159,160],status:'Completed',writers:['Brian Michael Bendis'],artists:['David Lafuente','Mark Bagley'],genres:['Superhero','Teen'],cover:'',url:'https://www.marvel.com/comics',desc:'Peter Parker\u2019s continuation after the original series: issues #1\u201315, then the numbering jumps to #150\u2013160.'}
];
const nums=s=>[...Array.from({length:s.count},(_,i)=>i+1),...(s.extra||[])];
const years=s=>s.start+'\u2013'+s.end;
