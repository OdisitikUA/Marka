// Data kept on the device. places: list, status: {TH:'b'|'w'}, set: settings. Photos are Blobs in IndexedDB.
const S={places:[],status:{},friends:[],set:{lang:'',pass:'',homes:null,cur:'EUR',cmp:'GB',map:'mono',theme:'',mode:'mine',flat:false,seen:false,name:'',id:'',v:0},ok:true};
const Store=(()=>{
let db,mem={kv:{},photos:{}};
const open=()=>new Promise((ok,no)=>{const r=indexedDB.open('marka',1);r.onupgradeneeded=()=>{r.result.createObjectStore('kv');r.result.createObjectStore('photos')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);setTimeout(()=>no('slow'),4000)});
const run=(st,mode,f)=>new Promise((ok,no)=>{const x=db.transaction(st,mode),q=f(x.objectStore(st));x.oncomplete=()=>ok(q&&q.result);x.onerror=x.onabort=()=>no(x.error)});
const get=(s,k)=>db?run(s,'readonly',o=>o.get(k)):Promise.resolve(mem[s][k]);
const put=(s,k,v)=>db?run(s,'readwrite',o=>o.put(v,k)):(mem[s][k]=v,Promise.resolve());
const del=(s,k)=>db?run(s,'readwrite',o=>o.delete(k)):(delete mem[s][k],Promise.resolve());
return{get:k=>get('kv',k),put:(k,v)=>put('kv',k,v),
 async load(){try{db=await open()}catch{S.ok=false}
  for(const k of['places','status','friends','set']){const v=await get('kv',k).catch(()=>0);if(v)S[k]=k==='set'?{...S.set,...v}:v}
  // first start of version 2: euros by default, one passport becomes a list of home countries
  if(S.set.v<2){if(S.set.cur==='USD')S.set.cur='EUR';S.set.homes??=S.set.pass?[S.set.pass]:[];S.set.v=2}
  if(!canCmp(S.set.cmp))S.set.cmp='GB';S.set.homes??=[];S.set.pass=S.set.homes[0]||'';S.set.id||=uid();
  navigator.storage?.persist?.().catch(()=>{})},
 save(...ks){Online.changed(ks);return Promise.all(ks.map(k=>put('kv',k,JSON.parse(JSON.stringify(S[k])))))},
 photo:id=>get('photos',id),putPhoto:(id,b)=>put('photos',id,b),delPhoto:id=>del('photos',id)}})();
// A country can be compared with any other one that has price data
const canCmp=c=>DB.c[c]?.pl>0&&DB.c[c].ar>0;
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
// Country status: a visited place always makes its country visited.
function cst(c){let r=S.status[c]||'';for(const p of S.places)if(p.c===c){if(!p.want)return'b';r=r||'w'}return r}
function allStatus(){const o={};for(const c in S.status)if(DB.c[c]&&S.status[c])o[c]=S.status[c];for(const p of S.places)if(p.c)o[p.c]=p.want?(o[p.c]||'w'):'b';return o}
const visaCache={};
// Best visa rule among the home countries: {q: code, days, type:{f:[amount,cur],d,u}, un: unverified, by: passport}
const EASE='mftaevpux';
function visa(c){const d=DB.c[c],H=S.set.homes;if(!H.length||!d)return null;if(H.includes(c))return{q:'h',days:0};if(!d.v)return{q:'u',days:0,none:1};
 return H.map(h=>visaFor(h,c)).reduce((a,b)=>EASE.indexOf(b.q)<EASE.indexOf(a.q)||b.q===a.q&&b.days>a.days?b:a)}
function visaFor(h,c){const d=DB.c[c],i=DB.pass.indexOf(h),k=h+c;if(visaCache[k])return visaCache[k];
 for(const[q,days,ty,un,ns]of d.v)for(const r of ns.split(',')){const[a,b=a]=r.split('-').map(Number);if(i>=a&&i<=b)return visaCache[k]={q,days,un,by:h,type:ty>=0?d.vt[ty]:null}}
 return{q:'u',days:0,by:h}}
// Map colours. Each has a light and a dark set: space, sea, sea edge, land, borders, visited, wanted.
const HATCH='hatch',PK=['sky','sea','sea2','land','edge','been','want'];
const PAL={mono:[['#ffffff','#ececec','#d3d3d3','#ffffff','#a3a3a3','#0c0c0c',HATCH],['#000000','#1d1d1d','#0d0d0d','#3b3b3b','#0b0b0b','#ffffff',HATCH]],
 atlas:[['#c4ebf0','#5ec4d4','#2fa3b8','#f3f8f4','#8fc9d1','#f4452e','#ffc22e'],['#04191f','#0a3a45','#062a33','#1f5a63','#0a343d','#ff6249','#ffc93f']],
 forest:[['#e6f0e8','#bcd8c4','#93bda0','#fbfdf9','#a9c7b2','#1d6a3a','#e2a52b'],['#06120b','#12301f','#0b2016','#2c5a40','#0c2417','#8fe0a8','#f0bd4d']],
 sunset:[['#ffeadd','#ffc9a8','#f6a57f','#fffaf5','#e8b698','#c92a5c','#7a4ad0'],['#1a0a10','#47203a','#2c1226','#7a4560','#331529','#ff8a5c','#c9a2ff']],
 ocean:[['#e0ebfb','#a5c5f2','#7ba5e2','#f8fbff','#9ab7de','#173fa5','#ff9a1f'],['#050d1f','#10275a','#0a1a3f','#33518f','#0c1e49','#a9c8ff','#ffb14a']]};
const pal=()=>PAL[S.set.map]||PAL.mono,mono=()=>pal()===PAL.mono;
const pcol=k=>pal()[M.isDark()?1:0][PK.indexOf(k)];
// Home country on the black and white map, and the way walked in Explore
const homeCol=()=>M.isDark()?'#5b93ff':'#2563eb',trackCol=()=>'#ff5a1f';
// CSS background for a legend square: the hatch needs a gradient
const sw=c=>c===HATCH?`repeating-linear-gradient(45deg,${M.isDark()?'#fff':'#0c0c0c'} 0 2px,${M.isDark()?'#3b3b3b':'#fff'} 2px 5px)`:c;
const VCOL={f:'#167d53',m:'#167d53',h:'#2b7f93',t:'#8fce6d',a:'#f4d03c',e:'#f5a03a',v:'#c93a23',p:'#c93a23',x:'#4a1626',u:'#9fb3b8'};
const VTXT={f:'#fff',m:'#fff',h:'#fff',t:'#0b2b12',a:'#352800',e:'#351c00',v:'#fff',p:'#fff',x:'#fff',u:'#06282f'};
const VG=[{f:'#0c0c0c',m:'#0c0c0c',h:'#0c0c0c',t:'#4a4a4a',a:'#7c7c7c',e:'#ababab',v:'#ffffff',p:'#ffffff',x:'#ffffff',u:'#dadada'},{f:'#ffffff',m:'#ffffff',h:'#ffffff',t:'#c6c6c6',a:'#999999',e:'#6c6c6c',v:'#333333',p:'#333333',x:'#333333',u:'#151515'}];
const vcol=q=>mono()?VG[M.isDark()?1:0][q]:VCOL[q];
const vtxt=q=>{if(!mono())return VTXT[q];const n=parseInt(vcol(q).slice(1,3),16);return n>118?'#0c0c0c':'#ffffff'};
const GRAMP=[['#f4f4f4','#c9c9c9','#939393','#565656','#0c0c0c'],['#2b2b2b','#565656','#8a8a8a','#c4c4c4','#ffffff']];
const ramp=()=>mono()?GRAMP[M.isDark()?1:0]:RAMP;
const RAMP=['#fbe3ef','#f0aecd','#d871a6','#a93a7d','#6b1450'];
const PB=[.3,.42,.6,.85],SB=[5,7,10,14];
const bin=(v,b)=>b.reduce((n,x)=>n+(v>=x),0);
const conv=(v,from,to=S.set.cur)=>DB.rates[from]&&DB.rates[to]?v/DB.rates[from]*DB.rates[to]:null;
const km=(a,b)=>d3.geoDistance([a.lon,a.lat],[b.lon,b.lat])*6371;
const dated=()=>S.places.filter(p=>!p.want&&p.date).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:a.cr-b.cr);
function stats(){const st=allStatus(),v=Object.keys(st).filter(c=>st[c]==='b'),un=v.filter(c=>DB.c[c]?.m);const d=dated();let k=0;for(let i=1;i<d.length;i++)k+=km(d[i-1],d[i]);
 return{v,area:v.reduce((a,c)=>a+Math.max(0,DB.c[c]?.ar||0),0),n:v.length,un:un.length,pct:Math.round(un.length/195*100),cont:new Set(v.map(c=>DB.c[c]?.r).filter(Boolean)),km:Math.round(k),photos:S.places.reduce((a,p)=>a+(p.photos?.length||0),0),want:Object.values(st).filter(x=>x==='w').length}}
// Photos: read place and date from EXIF, then shrink.
async function exif(file){try{const v=new DataView(await file.slice(0,262144).arrayBuffer());if(v.getUint16(0)!==0xffd8)return{};let o=2;
 while(o<v.byteLength-10){const m=v.getUint16(o),l=v.getUint16(o+2);if(m===0xffe1&&v.getUint32(o+4)===0x45786966){const b=o+10,le=v.getUint16(b)===0x4949,u16=x=>v.getUint16(x,le),u32=x=>v.getUint32(x,le);
  const ifd=p=>{const r={};for(let n=u16(p),i=0;i<n;i++){const e=p+2+i*12;r[u16(e)]={t:u16(e+2),n:u32(e+4),p:e+8}}return r};
  const str=e=>{const p=e.n>4?b+u32(e.p):e.p;let s='';for(let i=0;i<e.n-1;i++)s+=String.fromCharCode(v.getUint8(p+i));return s};
  const dms=e=>{const p=b+u32(e.p);return[0,1,2].reduce((a,i)=>a+u32(p+i*8)/(u32(p+i*8+4)||1)/60**i,0)};
  const r=ifd(b+u32(b+4)),out={};if(r[0x8769]){const x=ifd(b+u32(r[0x8769].p));if(x[0x9003]){const s=str(x[0x9003]).slice(0,10).replace(/:/g,'-');if(/^(19|20)\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(s))out.date=s}}
  if(r[0x8825]){const g=ifd(b+u32(r[0x8825].p));if(g[2]&&g[4]){const la=dms(g[2])*(str(g[1])[0]==='S'?-1:1),lo=dms(g[4])*(str(g[3])[0]==='W'?-1:1);if(Math.abs(la)<=90&&Math.abs(lo)<=180&&(la||lo)){out.lat=la;out.lon=lo}}}
  return out}o+=2+l}}catch{}return{}}
async function shrink(file){let im;try{im=await createImageBitmap(file,{imageOrientation:'from-image'})}catch{im=await new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=no;i.src=URL.createObjectURL(file)})}
 const cv=(w,h,sx,sy,sw,sh)=>{const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(im,sx,sy,sw,sh,0,0,w,h);return c};
 const k=Math.min(1,1600/Math.max(im.width,im.height)),big=cv(Math.round(im.width*k),Math.round(im.height*k),0,0,im.width,im.height),m=Math.min(im.width,im.height);
 const th=cv(220,220,(im.width-m)/2,(im.height-m)/2,m,m).toDataURL('image/jpeg',.78);
 return{blob:await new Promise(r=>big.toBlob(r,'image/jpeg',.84)),th}}
// Friends: there is no server, so people swap a short text code with a name and country lists.
const enc=o=>btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
function myCode(){const st=allStatus(),l=k=>Object.keys(st).filter(c=>st[c]===k).sort().join('');return'MT1.'+enc({i:S.set.id,n:S.set.name.trim(),h:S.set.homes.join(''),b:l('b'),w:l('w')})}
function readCode(text){try{const m=text.match(/MT1\.([\w-]+)/);if(!m)return null;const j=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1].replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt()))),l=s=>[...new Set((String(s||'').match(/../g)||[]).filter(c=>DB.c[c]))];
 const id=String(j.i||'').replace(/[^a-z0-9]/gi,'').slice(0,24);if(!id)return null;const b=l(j.b);return{id,n:String(j.n||'').slice(0,40),h:l(j.h).slice(0,3),b,w:l(j.w).filter(c=>!b.includes(c)),at:Date.now()}}catch{return null}}
