// Downloads one landmark photo per country from Wikimedia Commons into www/photos, with author and licence.
// Runs on GitHub during the build. List: tools/landmarks.txt (country code, English Wikipedia article title, optional "| File name.jpg" or "| ?words" to search Commons for a quality photo).
import fs from 'fs';
import sharp from 'sharp';
const UA={headers:{'User-Agent':'MaptaleBuild/1.1 (https://github.com/OdisitikUA/Marka)'}},wait=ms=>new Promise(r=>setTimeout(r,ms));
async function get(u,kind='json',n=0){const r=await fetch(u,UA).catch(e=>({ok:false,status:e.message}));if(r.ok)return kind==='json'?r.json():Buffer.from(await r.arrayBuffer());if(n>4)throw new Error(r.status+' '+u.slice(0,140));await wait((Number(r.headers?.get('retry-after'))||2**n*2)*1000);return get(u,kind,n+1)}
// Wikimedia answers "busy" with status 200 and an error field: wait and ask again
async function api(host,o,n=0){const r=await get(`https://${host}/w/api.php?`+new URLSearchParams({action:'query',format:'json',formatversion:'2',...o}));if(!r.error)return r;if(n>6)throw new Error(r.error.code+' '+r.error.info);await wait(3000*(n+1));return api(host,o,n+1)}
const list=fs.readFileSync('tools/landmarks.txt','utf8').trim().split('\n').map(l=>{const[a,f]=l.split('|').map(s=>s.trim());return{c:a.slice(0,2),t:a.slice(3),f}});
const plain=s=>(s||'').replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#0?39;/g,"'").replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
fs.mkdirSync('www/photos',{recursive:true});
// 1. article -> main photo and its name in Russian and Ukrainian
for(let i=0;i<list.length;i+=40){const part=list.slice(i,i+40);for(const lang of['ru','uk']){let cont={};do{const r=await api('en.wikipedia.org',{titles:part.map(x=>x.t).join('|'),redirects:'1',prop:'pageimages|langlinks',piprop:'name',pilimit:'50',lllang:lang,lllimit:'500',...cont});
  const map={};for(const m of[...(r.query.normalized||[]),...(r.query.redirects||[])])map[m.from]=m.to;const end=t=>{let n=0;while(map[t]&&n++<4)t=map[t];return t};
  for(const x of part){const p=r.query.pages.find(p=>p.title===end(x.t));if(!p||p.missing){x.miss=true;continue}if(p.pageimage)x.img??=p.pageimage;const l=p.langlinks?.[0]?.title;if(l)x[lang]=l}cont=r.continue||null}while(cont)}}
// Search on Commons: featured and quality images first, then any large landscape photo
const NOPE=/map|nasa|satellite|sentinel|orbit|\biss\d|sts\d|logo|flag|stamp|diagram|chart|coat of arms|airport|sign\b|\b(18\d\d|19[0-7]\d)\b|interior|inside|ceiling|\bwar\b/i;
async function find(q){for(const st of['haswbstatement:P6731=Q63348049','haswbstatement:P6731=Q63348069','']){const r=await api('commons.wikimedia.org',{generator:'search',gsrnamespace:'6',gsrlimit:'50',gsrsearch:`${q} filetype:bitmap ${st}`.trim(),prop:'imageinfo',iiprop:'size|mime'});
 const ok=(r.query?.pages||[]).sort((a,b)=>a.index-b.index).filter(p=>{const i=p.imageinfo?.[0];return i&&i.mime==='image/jpeg'&&i.width>=1200&&i.width/i.height>1.15&&i.width/i.height<2.3&&!NOPE.test(p.title)});if(ok[0]){console.log('SEARCH',q,'|',st?st.slice(-9):'any','|',ok.slice(0,9).map(p=>p.title.slice(5)).join(' ;; '));return ok[0].title.slice(5)}if(!st)console.log('SEARCH',q,'| nothing in',(r.query?.pages||[]).length,'files')}return''}
for(const x of list)if(x.f?.startsWith('?')){x.f=await find(x.f.slice(1));x.found=true}
// 2. photo -> address of a 960 px copy, author, licence
for(const x of list)x.file=x.f||(NOPE.test(x.img||'')?'':x.img||'');for(const x of list)x.file=x.file.replace(/_/g,' ');
const ok=list.filter(x=>x.file);
for(let i=0;i<ok.length;i+=40){const part=ok.slice(i,i+40),r=await api('commons.wikimedia.org',{titles:part.map(x=>'File:'+x.file).join('|'),prop:'imageinfo',iiprop:'url|size|mime|extmetadata',iiurlwidth:'960',iiextmetadatafilter:'Artist|LicenseShortName'});
 for(const x of part){const n=(r.query.normalized||[]).find(m=>m.from==='File:'+x.file)?.to||'File:'+x.file,inf=r.query.pages.find(p=>p.title===n)?.imageinfo?.[0];if(!inf)continue;x.url=inf.thumburl||inf.url;x.page=inf.descriptionurl;x.w=inf.width;x.h=inf.height;x.mime=inf.mime;x.a=plain(inf.extmetadata?.Artist?.value).slice(0,60);x.l=plain(inf.extmetadata?.LicenseShortName?.value)}}
// 3. download and crop
const out={};let bytes=0,bad=[];
for(const x of list){const why=x.miss&&!x.file?'no article':!x.file?'no photo':!x.url?'not on Commons':!/jpeg|png|webp/.test(x.mime)?x.mime:!x.l?'no licence':'';if(why){bad.push(x.c+' '+x.t+': '+why);continue}
 try{const b=await sharp(await get(x.url,'bin')).rotate().resize(960,640,{fit:'cover',position:'attention'}).webp({quality:72}).toBuffer();fs.writeFileSync(`www/photos/${x.c}.webp`,b);bytes+=b.length;const cl=s=>s.replace(/ \([^)]*\)$/,'');out[x.c]={n:[cl(x.ru||x.t),cl(x.uk||x.t),cl(x.t)],a:x.a||'Wikimedia Commons',l:x.l,u:x.page};console.log(`${x.c} | ${x.t} | ${x.file} | ${x.w}x${x.h} | ${x.l}`)}catch(e){bad.push(x.c+' '+x.t+': '+e.message)}await wait(120)}
fs.writeFileSync('www/data/photos.js','// Landmark photos: Wikimedia Commons, see author and licence of each\nwindow.PHOTOS='+JSON.stringify(out)+';\n');
console.log(`PHOTOS ${Object.keys(out).length} of ${list.length}, ${(bytes/1e6).toFixed(1)} MB`);for(const b of bad)console.log('MISSING',b);
if(Object.keys(out).length<185)process.exit(1);
