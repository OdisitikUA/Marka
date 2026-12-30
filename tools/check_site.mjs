// Opens the live website in Chromium with software WebGL and checks the street map, models, photos and labels.
import{chromium}from'playwright';
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const c=await b.newContext({viewport:{width:390,height:844},locale:'en-GB'}),g=await c.newPage(),bad=[],tiles={};
g.on('pageerror',e=>bad.push('page error: '+e.message));g.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall/.test(m.text()))bad.push(m.type()+': '+m.text().slice(0,220))});
g.on('response',r=>{const u=new URL(r.url());if(u.host.includes('openfreemap')){const k=u.pathname.split('/')[1]+' '+r.status();tiles[k]=(tiles[k]||0)+1}});
await g.goto('https://odisitikua.github.io/Marka/');await g.waitForTimeout(4000);
console.log('WebGL',await g.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')));
await g.evaluate(()=>{const O=maplibregl.Map.prototype,f=O.jumpTo;O.jumpTo=function(...a){window.ML=this;return f.apply(this,a)};A.start();S.set.homes=['UA']});
for(const[l,n,lon,lat,k]of[['en','Prague',14.4213,50.0875,900],['en','Prague streets',14.4213,50.0875,30000],['uk','Kyiv',30.5145,50.4529,20000],['ja','Tokyo',139.767,35.681,12000],['en','Kherson and Crimea',34.2,45.8,150],['en','Prague country view',14.4,50,40]]){
 await g.evaluate(([l,lon,lat,k])=>{A.lang(l);M.fly(lon,lat,k,1)},[l,lon,lat,k]);await g.waitForTimeout(9000);
 console.log('\n##',n,l,JSON.stringify(await g.evaluate(()=>{const q=ML.queryRenderedFeatures(),by={};for(const f of q)by[f.layer.id]=(by[f.layer.id]||0)+1;const nm=id=>[...new Set(q.filter(f=>f.layer.id===id).map(f=>f.properties['name:'+lang]||f.properties['name:latin']||f.properties.name))].slice(0,12);
  return{ok:Street.ok,drawn:Street.drawn,street:M.street,zoom:+ML.getZoom().toFixed(2),visible:getComputedStyle(document.querySelector('#street')).opacity,by,city:nm('city'),streets:nm('street'),poi:nm('poi'),borders:q.filter(f=>f.layer.id==='land1').map(f=>JSON.stringify({...f.properties})).slice(0,8)}}),null,1))}
await g.evaluate(()=>{A.lang('en');openMark(LM.byId.neuschwanstein)});await g.waitForTimeout(4000);
console.log('\n## landmark card',await g.evaluate(()=>{const i=document.querySelector('.lmc img');return JSON.stringify({photo:i?.naturalWidth,credit:document.querySelector('.note a')?.textContent,fps:1})}));
console.log('\ntiles',JSON.stringify(tiles));console.log('\nproblems',[...new Set(bad)].join('\n')||'none');await b.close();
