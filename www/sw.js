// Keeps the website version working without internet. __V__ becomes the commit id when the site is built.
const V='maptale-__V__',CORE=[
'./',
'css/app.css',
'data/cities.js',
'data/countries.js',
'data/flags.js',
'data/geo_hi.js',
'data/geo_lo.js',
'data/geo_roads.js',
'data/geo_water.js',
'data/icons.js',
'data/langs.js',
'data/photos.js',
'fonts/onest-cyrillic-ext.woff2',
'fonts/onest-cyrillic.woff2',
'fonts/onest-latin.woff2',
'fonts/unbounded-cyrillic-ext.woff2',
'fonts/unbounded-cyrillic.woff2',
'fonts/unbounded-latin.woff2',
'img/icon-180.png',
'img/icon-192.png',
'img/icon-512.png',
'img/logo.png',
'js/app.js',
'js/explore.js',
'js/i18n.js',
'js/landmarks.js',
'js/map.js',
'js/native.js',
'js/online.js',
'js/store.js',
'js/street.js',
'vendor/d3-array.min.js',
'vendor/d3-geo.min.js',
'vendor/maplibre-gl.css',
'vendor/maplibre-gl.js',
'vendor/rtl-text.js',
'vendor/three.min.js',
'vendor/topojson-client.min.js',
];
addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))).then(()=>skipWaiting())));
// Landmark photos stay in their own cache, so an update does not download them again
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==V&&n!=='maptale-photos').map(n=>caches.delete(n)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 if(u.pathname.includes('/photos/')){e.respondWith(caches.open('maptale-photos').then(async c=>{const h=await c.match(e.request);if(h)return h;const r=await fetch(e.request);if(r.ok)c.put(e.request,r.clone());return r}));return}
 e.respondWith(caches.open(V).then(async c=>await c.match(e.request,{ignoreSearch:true})||fetch(e.request).catch(async x=>{const h=e.request.mode==='navigate'&&await c.match('./');if(h)return h;throw x})))});
