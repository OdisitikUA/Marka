// Data kept on the device. places: list, status: {TH:'b'|'w'}, set: settings. Photos are Blobs in IndexedDB.
const S={places:[],status:{},set:{lang:'',pass:'',cur:'USD',theme:'',mode:'mine',flat:false,seen:false},ok:true};
const Store=(()=>{
let db,mem={kv:{},photos:{}};
const open=()=>new Promise((ok,no)=>{const r=indexedDB.open('marka',1);r.onupgradeneeded=()=>{r.result.createObjectStore('kv');r.result.createObjectStore('photos')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);setTimeout(()=>no('slow'),4000)});
const run=(st,mode,f)=>new Promise((ok,no)=>{const x=db.transaction(st,mode),q=f(x.objectStore(st));x.oncomplete=()=>ok(q&&q.result);x.onerror=x.onabort=()=>no(x.error)});
const get=(s,k)=>db?run(s,'readonly',o=>o.get(k)):Promise.resolve(mem[s][k]);
const put=(s,k,v)=>db?run(s,'readwrite',o=>o.put(v,k)):(mem[s][k]=v,Promise.resolve());
const del=(s,k)=>db?run(s,'readwrite',o=>o.delete(k)):(delete mem[s][k],Promise.resolve());
return{
 async load(){try{db=await open()}catch{S.ok=false}
  for(const k of['places','status','set']){const v=await get('kv',k).catch(()=>0);if(v)S[k]=k==='set'?{...S.set,...v}:v}
  navigator.storage?.persist?.().catch(()=>{})},
 save(...ks){return Promise.all(ks.map(k=>put('kv',k,JSON.parse(JSON.stringify(S[k])))))},
 photo:id=>get('photos',id),putPhoto:(id,b)=>put('photos',id,b),delPhoto:id=>del('photos',id)}})();
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
// Country status: a visited place always makes its country visited.
function cst(c){let r=S.status[c]||'';for(const p of S.places)if(p.c===c){if(!p.want)return'b';r=r||'w'}return r}
function allStatus(){const o={};for(const c in S.status)if(DB.c[c]&&S.status[c])o[c]=S.status[c];for(const p of S.places)if(p.c)o[p.c]=p.want?(o[p.c]||'w'):'b';return o}
const passIdx=()=>DB.pass.indexOf(S.set.pass);
const visaCache={};
// Visa rule for the chosen passport: {q: code, days, type:{f:[amount,cur],d,u}, un: unverified}
function visa(c){const d=DB.c[c],i=passIdx();if(i<0||!d)return null;if(c===S.set.pass)return{q:'h',days:0};if(!d.v)return{q:'u',days:0,none:1};
 const k=S.set.pass+c;if(visaCache[k])return visaCache[k];
 for(const[q,days,ty,un,ns]of d.v)for(const r of ns.split(',')){const[a,b=a]=r.split('-').map(Number);if(i>=a&&i<=b)return visaCache[k]={q,days,un,type:ty>=0?d.vt[ty]:null}}
 return{q:'u',days:0}}
const VCOL={f:'#167d53',m:'#167d53',h:'#2b7f93',t:'#8fce6d',a:'#f4d03c',e:'#f5a03a',v:'#c93a23',p:'#c93a23',x:'#4a1626',u:'#9fb3b8'};
const VTXT={f:'#fff',m:'#fff',h:'#fff',t:'#0b2b12',a:'#352800',e:'#351c00',v:'#fff',p:'#fff',x:'#fff',u:'#06282f'};
const RAMP=['#fbe3ef','#f0aecd','#d871a6','#a93a7d','#6b1450'];
const PB=[.3,.42,.6,.85],SB=[5,7,10,14];
const bin=(v,b)=>b.reduce((n,x)=>n+(v>=x),0);
const conv=(v,from,to=S.set.cur)=>DB.rates[from]&&DB.rates[to]?v/DB.rates[from]*DB.rates[to]:null;
const km=(a,b)=>d3.geoDistance([a.lon,a.lat],[b.lon,b.lat])*6371;
const dated=()=>S.places.filter(p=>!p.want&&p.date).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:a.cr-b.cr);
function stats(){const st=allStatus(),v=Object.keys(st).filter(c=>st[c]==='b'),un=v.filter(c=>DB.c[c]?.m);const d=dated();let k=0;for(let i=1;i<d.length;i++)k+=km(d[i-1],d[i]);
 return{v,n:v.length,un:un.length,pct:Math.round(un.length/195*100),cont:new Set(v.map(c=>DB.c[c]?.r).filter(Boolean)),km:Math.round(k),photos:S.places.reduce((a,p)=>a+(p.photos?.length||0),0),want:Object.values(st).filter(x=>x==='w').length}}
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
