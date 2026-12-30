// Downloads one landmark photo per country from Wikimedia Commons into www/photos, with author and licence.
// Runs on GitHub during the build. List: tools/landmarks.txt (country code, English Wikipedia article title, optional "| File name.jpg" or "| *" for the photo picked on Wikidata).
import fs from 'fs';
import sharp from 'sharp';
const UA={headers:{'User-Agent':'MaptaleBuild/1.1 (https://github.com/OdisitikUA/Marka)'}},wait=ms=>new Promise(r=>setTimeout(r,ms));
async function get(u,kind='json',n=0){const r=await fetch(u,UA).catch(e=>({ok:false,status:e.message}));if(r.ok)return kind==='json'?r.json():Buffer.from(await r.arrayBuffer());if(n>4)throw new Error(r.status+' '+u.slice(0,140));await wait((Number(r.headers?.get('retry-after'))||2**n*2)*1000);return get(u,kind,n+1)}
// Wikimedia answers "busy" with status 200 and an error field: wait and ask again
async function api(host,o,n=0){const r=await get(`https://${host}/w/api.php?`+new URLSearchParams({action:'query',format:'json',formatversion:'2',...o}));if(!r.error)return r;if(n>6)throw new Error(r.error.code+' '+r.error.info);await wait(3000*(n+1));return api(host,o,n+1)}
const list=fs.readFileSync('tools/landmarks.txt','utf8').trim().split('\n').map(l=>{const[a,f]=l.split('|').map(s=>s.trim());return{c:a.slice(0,2),t:a.slice(3),f}});
// Photos behind the 3D models: tools/models.txt (model id, article title). They are saved as photos/m-<id>.webp
for(const l of fs.readFileSync('tools/models.txt','utf8').trim().split('\n')){const[a,f]=l.split('|').map(s=>s.trim()),i=a.indexOf(' ');list.push({c:'m-'+a.slice(0,i),t:a.slice(i+1),f})}
const plain=s=>(s||'').replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#0?39;/g,"'").replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
fs.mkdirSync('www/photos',{recursive:true});
const EXTRA=['de','fr','es','it','pt','pl','tr'];
// 1. article -> main photo and its name in Russian and Ukrainian
for(let i=0;i<list.length;i+=40){const part=list.slice(i,i+40);for(const lang of['ru','uk',...EXTRA]){let cont={};do{const r=await api('en.wikipedia.org',{titles:part.map(x=>x.t).join('|'),redirects:'1',prop:'pageimages|langlinks',piprop:'name',pilimit:'50',lllang:lang,lllimit:'500',...cont});
  const map={};for(const m of[...(r.query.normalized||[]),...(r.query.redirects||[])])map[m.from]=m.to;const end=t=>{let n=0;while(map[t]&&n++<4)t=map[t];return t};
  for(const x of part){const p=r.query.pages.find(p=>p.title===end(x.t));if(!p||p.missing){x.miss=true;continue}if(p.pageimage)x.img??=p.pageimage;const l=p.langlinks?.[0]?.title;if(l)EXTRA.includes(lang)?(x.tr??={})[lang]=l:x[lang]=l}cont=r.continue||null}while(cont)}}
// Maps, satellite images and logos are not what we want
const NOPE=/\bmap\b|nasa|satellite|sentinel|orbit|\biss\d|sts\d|logo|flag|stamp|diagram|chart|coat of arms|airport|sign\b|\b(18\d\d|19[0-7]\d)\b|interior|inside|ceiling|\bwar\b/i;
// Wikidata keeps one picked photo for each place. It is used where the article has none, or where the list says "| *"
const need=list.filter(x=>x.f==='*'||!x.f&&(!x.img||NOPE.test(x.img)||!/\.jpe?g$/i.test(x.img)));
for(let i=0;i<need.length;i+=40){const part=need.slice(i,i+40),r=await api('www.wikidata.org',{action:'wbgetentities',sites:'enwiki',titles:part.map(x=>x.t).join('|'),props:'claims|sitelinks',sitefilter:'enwiki',redirects:'yes'});
 for(const e of Object.values(r.entities||{})){const t=e.sitelinks?.enwiki?.title,xs=part.filter(x=>x.t===t),x=xs[0],all=(e.claims?.P18||[]).map(c=>c.mainsnak?.datavalue?.value).filter(Boolean);if(!x)continue;const f=all.find(f=>/\.jpe?g$/i.test(f)&&!NOPE.test(f));console.log('WIKIDATA',x.c,x.t,'|',all.join(' ;; '),f?'':'-> none');if(f)for(const y of xs)if(y.f==='*'||!y.f)y.f=f}}
for(const x of list){if(x.f==='*')x.f='';x.file=(x.f||(NOPE.test(x.img||'')?'':x.img)||'').replace(/_/g,' ')}
// 2. photo -> address of a 960 px copy, author, licence
const ok=list.filter(x=>x.file);
for(let i=0;i<ok.length;i+=40){const part=ok.slice(i,i+40),r=await api('commons.wikimedia.org',{titles:part.map(x=>'File:'+x.file).join('|'),prop:'imageinfo',iiprop:'url|size|mime|extmetadata',iiurlwidth:'960',iiextmetadatafilter:'Artist|LicenseShortName'});
 for(const x of part){const n=(r.query.normalized||[]).find(m=>m.from==='File:'+x.file)?.to||'File:'+x.file,inf=r.query.pages.find(p=>p.title===n)?.imageinfo?.[0];if(!inf)continue;x.url=inf.thumburl||inf.url;x.page=inf.descriptionurl;x.w=inf.width;x.h=inf.height;x.mime=inf.mime;x.a=plain(inf.extmetadata?.Artist?.value).slice(0,60);x.l=plain(inf.extmetadata?.LicenseShortName?.value)}}
// 3. download and crop
const out={};let bytes=0,bad=[];
for(const x of list){const why=x.miss&&!x.file?'no article':!x.file?'no photo':!x.url?'not on Commons':!/jpeg|png|webp/.test(x.mime)?x.mime:!x.l?'no licence':'';if(why){bad.push(x.c+' '+x.t+': '+why);continue}
 try{const b=await sharp(await get(x.url,'bin')).rotate().resize(960,640,{fit:'cover',position:'attention'}).webp({quality:72}).toBuffer();fs.writeFileSync(`www/photos/${x.c}.webp`,b);bytes+=b.length;const cl=s=>s.replace(/ \([^)]*\)$/,'');out[x.c]={n:[cl(x.ru||x.t),cl(x.uk||x.t),cl(x.t)],a:x.a||'Wikimedia Commons',l:x.l,u:x.page,t:Object.fromEntries(Object.entries(x.tr||{}).map(([k,v])=>[k,cl(v)]))};console.log(`${x.c} | ${x.t} | ${x.file} | ${x.w}x${x.h} | ${x.l}`)}catch(e){bad.push(x.c+' '+x.t+': '+e.message)}await wait(120)}
const pick=m=>Object.fromEntries(Object.entries(out).filter(([k])=>k.startsWith('m-')===m).map(([k,v])=>[m?k.slice(2):k,v]));
fs.writeFileSync('www/data/photos.js','// Landmark photos: Wikimedia Commons, see author and licence of each\nwindow.PHOTOS='+JSON.stringify(pick(false))+';\nwindow.MARKS='+JSON.stringify(pick(true))+';\n');
console.log(`PHOTOS ${Object.keys(out).length} of ${list.length}, ${(bytes/1e6).toFixed(1)} MB`);for(const b of bad)console.log('MISSING',b);
if(Object.keys(out).length<265)process.exit(1);
