// Explore: the way a person walks, squares of about 250 m that it uncovers, and stops. Everything stays on the device.
const X=(()=>{
const STEP=.00225,CELL=.0625,LAND=148.94e6;
// segs: [{d:'2026-12-30', p:[[lon,lat,time],...]}], cells: 'row:col' -> country, stops: [{lon,lat,a,b,c}]
let segs=[],cells=new Map,stops=[],now=null,anchor=null,watch=0,pullT=0,wake=null,onchange=()=>{},boxes=[],saveT,byDay=null;
const m=(a,b)=>d3.geoDistance([a[0],a[1]],[b[0],b[1]])*6371000;
const day=t=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const colStep=r=>STEP/Math.max(.02,Math.cos((r+.5)*STEP/57.29578)),id=(lon,lat)=>{const r=Math.floor(lat/STEP);return r+':'+Math.floor(lon/colStep(r))};
const rect=k=>{const[r,c]=k.split(':').map(Number),s=colStep(r);return[c*s,r*STEP,(c+1)*s,(r+1)*STEP]};
function uncover(lon,lat){const k=id(lon,lat);if(cells.has(k))return;const w=M.whereIs([lon,lat]);cells.set(k,w.c||'');byDay=null;if(w.c&&!S.set.homes.includes(w.c)&&allStatus()[w.c]!=='b'){S.status[w.c]='b';Store.save('status');Native.sync()}}
const grow=(b,p)=>{b[0]=Math.min(b[0],p[0]);b[1]=Math.min(b[1],p[1]);b[2]=Math.max(b[2],p[0]);b[3]=Math.max(b[3],p[1])};
const boxOf=s=>{const b=[1e9,1e9,-1e9,-1e9];for(const p of s.p)grow(b,p);return b};
// One reading of the location: {lon,lat,t,acc}
function add(q){if(!isFinite(q.lon)||!isFinite(q.lat)||q.acc>65)return false;const p=[+q.lon.toFixed(5),+q.lat.toFixed(5),q.t],s=segs.at(-1),l=s?.p.at(-1);now={lon:p[0],lat:p[1]};
 if(l&&p[2]<l[2])return false;
 // a stop: 20 minutes or longer within 120 metres
 if(!anchor)anchor={p,b:p[2]};else{const d=m(anchor.p,p);if(d<300&&p[2]-anchor.p[2]<864e5)anchor.b=p[2];if(d>120){if(anchor.b-anchor.p[2]>=12e5&&!stops.some(x=>m([x.lon,x.lat],anchor.p)<120&&x.b>anchor.p[2]-36e5))stops.push({lon:anchor.p[0],lat:anchor.p[1],a:anchor.p[2],b:anchor.b,c:M.whereIs(anchor.p).c||''});anchor={p,b:p[2]}}}
 const d=l?m(l,p):0,dt=l?(p[2]-l[2])/1000:0;if(l&&d<Math.max(8,q.acc*.4))return false;
 // a long pause, a jump or a flight starts a new line
 if(!l||s.d!==day(p[2])||dt>1200&&d>400||d>3000||d/Math.max(1,dt)>70){segs.push({d:day(p[2]),p:[p]});boxes.push(boxOf(segs.at(-1)));uncover(p[0],p[1])}
 else{s.p.push(p);grow(boxes[segs.length-1],p);const n=Math.max(1,Math.ceil(d/120));for(let i=1;i<=n;i++)uncover(l[0]+(p[0]-l[0])*i/n,l[1]+(p[1]-l[1])*i/n)}
 byDay=null;return true}
const save=()=>{clearTimeout(saveT);saveT=setTimeout(flush,1500)};
const flush=()=>{clearTimeout(saveT);return Store.put('track',{segs,cells:[...cells],stops,anchor})};
const lenOf=s=>{let k=0;for(let i=1;i<s.p.length;i++)k+=m(s.p[i-1],s.p[i]);return k/1000};
function stats(){if(byDay)return byDay;const c={},days={};for(const v of cells.values())if(v)c[v]=(c[v]||0)+1;let km=0;for(const s of segs){const l=lenOf(s);km+=l;(days[s.d]??={km:0,at:s.p[0]}).km+=l}
 return byDay={km,area:cells.size*CELL,world:cells.size*CELL/LAND*100,by:Object.entries(c).map(([k,n])=>({c:k,area:n*CELL,pct:Math.min(100,n*CELL/Math.max(.4,DB.c[k]?.ar||1)*100)})).sort((a,b)=>b.area-a.area),days:Object.entries(days).sort((a,b)=>a[0]<b[0]?1:-1)}}
async function lock(){try{if(WEB&&S.set.track&&!document.hidden)wake=await navigator.wakeLock?.request('screen')}catch{}}
const got=()=>{save();M.draw();onchange()};
async function pull(){if(!Native.android)return;try{const r=await Native.trackPull();let n=0;for(const l of(r.points||'').split('\n')){const[lon,lat,t,acc]=l.split(',').map(Number);if(l&&add({lon,lat,t,acc}))n++}
 if(S.set.track&&!r.wanted){S.set.track=false;Store.save('set');onchange()}else if(S.set.track&&!r.running)await Native.trackStart(t('x_on'),t('x_priv'),t('x_stop'));if(n){await flush();got()}else if(now)M.draw()}catch(e){console.warn('track',e)}}
function listen(){if(Native.android){pull();clearInterval(pullT);pullT=setInterval(()=>{if(!document.hidden)pull()},4000)}
 else{if(watch)return;watch=navigator.geolocation.watchPosition(p=>{const c=p.coords;if(add({lon:c.longitude,lat:c.latitude,t:p.timestamp,acc:c.accuracy}))got();else{M.draw();onchange()}},e=>{if(e.code===1){stop();toast(t('x_deny'))}},{enableHighAccuracy:true,maximumAge:4000,timeout:60000});lock()}}
async function start(){const p=await new Promise(ok=>navigator.geolocation?navigator.geolocation.getCurrentPosition(ok,e=>ok(e.code===1?null:0),{enableHighAccuracy:true,timeout:15000,maximumAge:60000}):ok(null));if(p===null){toast(t('x_deny'));return false}
 if(Native.android){try{await Native.trackStart(t('x_on'),t('x_priv'),t('x_stop'))}catch(e){console.warn(e);toast(t('x_deny'));return false}}
 S.set.track=true;await Store.save('set');if(p){now={lon:p.coords.longitude,lat:p.coords.latitude};if(add({...now,t:p.timestamp,acc:p.coords.accuracy}))save();M.fly(now.lon,now.lat,Math.max(M.v.k,6000),1400)}
 listen();onchange();return true}
function stop(){S.set.track=false;Store.save('set');if(watch)navigator.geolocation.clearWatch(watch);watch=0;clearInterval(pullT);wake?.release?.().catch(()=>{});wake=null;if(Native.android)pull().finally(()=>Native.trackStop().catch(()=>{}));now=null;flush();M.draw();onchange()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)flush();else if(S.set.track){if(Native.android)pull();else lock()}});
const okP=p=>Array.isArray(p)&&p.length>2&&p.every(Number.isFinite)&&Math.abs(p[0])<=180&&Math.abs(p[1])<=90;
function set(d){segs=(d?.segs||[]).filter(s=>/^\d{4}-\d\d-\d\d$/.test(s?.d)&&Array.isArray(s.p)).map(s=>({d:s.d,p:s.p.filter(okP).map(p=>p.slice(0,3))})).filter(s=>s.p.length);cells=new Map((d?.cells||[]).filter(c=>Array.isArray(c)&&/^-?\d+:-?\d+$/.test(c[0])).map(c=>[c[0],DB.c[c[1]]?c[1]:'']));stops=(d?.stops||[]).filter(s=>okP([s.lon,s.lat,s.a])&&isFinite(s.b)).map(s=>({lon:s.lon,lat:s.lat,a:s.a,b:s.b,c:DB.c[s.c]?s.c:''}));anchor=okP(d?.anchor?.p||0)?d.anchor:null;boxes=segs.map(boxOf);byDay=null}
return{get now(){return S.set.track?now:null},get on(){return!!S.set.track},get cells(){return cells.size},get stops(){return stops},stats,dayOf:day,start,stop,add,flush,
 set onchange(f){onchange=f},
 async load(){set(await Store.get('track').catch(()=>null));if(S.set.track)listen()},
 show:()=>cells.size>0&&(S.set.mode==='mine'||tab==='explore')||S.set.track,
 near([lo,la],r){const k=Math.max(.05,Math.cos(la/57.3)),o=[];segs.forEach((s,i)=>{const b=boxes[i];if(b[0]<lo+r/k&&b[2]>lo-r/k&&b[1]<la+r&&b[3]>la-r)o.push(s.p.length>1?s.p:[s.p[0],s.p[0]])});return o},
 squares([lo,la],r){const k=Math.max(.05,Math.cos(la/57.3)),o=[];for(const c of cells.keys()){const q=rect(c);if(q[0]<lo+r/k&&q[2]>lo-r/k&&q[1]<la+r&&q[3]>la-r)o.push(q)}return o},
 async clear(){if(S.set.track)stop();if(Native.android)await Native.trackPull().catch(()=>{});set(null);now=null;await flush();M.draw();onchange()},
 dump:()=>({segs,cells:[...cells],stops}),restore(d){const a={segs,cells:[...cells],stops};const have=new Set(a.segs.map(s=>s.d+s.p[0][2]));set({segs:[...a.segs,...(d.segs||[]).filter(s=>!have.has(s?.d+s?.p?.[0]?.[2]))].sort((x,y)=>(x.p?.[0]?.[2]||0)-(y.p?.[0]?.[2]||0)),cells:[...(d.cells||[]),...a.cells],stops:[...a.stops,...(d.stops||[]).filter(s=>!a.stops.some(x=>x.a===s?.a))]});return flush()}}
})();
window.X=X;
