// The globe: canvas, d3-geo. Two border sets: light one while moving, detailed one when still and close.
const M=(()=>{
const cv=document.getElementById('map'),x=cv.getContext('2d');
const v={lon:22,lat:34,k:1,oy:0,ox:0};let W,H,R,dpr,proj,lo,hi,hiLoading,moving=false,raf=0,labels=[],anim=0,pins=[],pinsDrawn=[],onCountry,onPins,onPress,film=null;
const css={};const readCss=()=>{const p=document.createElement('i');document.body.append(p);for(const k of['sky','sea','sea2','land','edge','been','want','ink','card','bg']){p.style.color=`var(--${k})`;css[k]=getComputedStyle(p).color}p.remove();draw()};
// A tiny ring can flip when simplified and would then cover the whole globe: drop those.
const sane=f=>{f.geometry.coordinates=f.geometry.coordinates.map(pg=>[pg[0],...pg.slice(1).filter(r=>d3.geoArea({type:'Polygon',coordinates:[[...r].reverse()]})<6)]).filter(pg=>d3.geoArea({type:'Polygon',coordinates:pg})<6);return f.geometry.coordinates.length};
const prep=t=>topojson.feature(t,t.objects.c).features.filter(f=>f.geometry&&f.geometry.coordinates.length&&sane(f)).map(f=>{const c=d3.geoCentroid(f);let r=0;for(const pg of f.geometry.coordinates)for(const p of pg[0]){const d=d3.geoDistance(c,p);if(d>r)r=d}
  // label goes on the biggest part
  let best=f.geometry.coordinates[0],ba=0;for(const pg of f.geometry.coordinates){const a=d3.geoArea({type:'Polygon',coordinates:pg});if(a>ba){ba=a;best=pg}}
  return{id:f.id,f,c,r,lab:d3.geoCentroid({type:'Polygon',coordinates:best}),ang:Math.sqrt(ba)}});
function size(){dpr=Math.min(devicePixelRatio||1,2.5);W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;R=Math.min(W*.46,H*.33);draw()}
function setup(){proj=(S.set.flat?d3.geoNaturalEarth1().scale(R*.42*v.k):d3.geoOrthographic().scale(R*v.k).clipAngle(90)).translate([W/2+v.ox,H/2-8+v.oy]).precision(moving?1.2:.5).rotate(S.set.flat?[-v.lon,0]:[-v.lon,-v.lat]);
 if(S.set.flat)proj.center([0,v.lat]);proj.clipExtent([[-60,-60],[W+60,H+60]]);return proj}
const degPx=()=>57.3/(S.set.flat?R*.42*v.k:R*v.k);
const viewR=()=>{const r=Math.hypot(W,H)/2/(R*v.k);return S.set.flat?Math.min(3.2,r*2.6):r>=1?1.58:Math.asin(r)+.02};
function colour(c){const m=S.set.mode;if(m==='mine'){const s=st[c];return s==='b'?css.been:s==='w'?css.want:css.land}
 if(m==='visa'){const r=visa(c);return r?VCOL[r.q]:css.land}const d=DB.c[c]||{};const val=m==='price'?d.pl:d.sim;return val==null?css.land:RAMP[bin(val,m==='price'?PB:SB)]}
let st={};
function draw(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;if(W)paint()})}
function paint(){st=allStatus();setup();x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);
 const path=d3.geoPath(proj,x),cx=W/2+v.ox,cy=H/2-8+v.oy,r=R*v.k;
 const big=!S.set.flat&&r<Math.hypot(W,H);
 if(S.set.flat){x.fillStyle=css.sea;x.fillRect(0,0,W,H)}else{
  if(big){const g=x.createRadialGradient(cx,cy,r*.96,cx,cy,r*1.16);g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.globalAlpha=isDark()?.28:1;x.fillStyle=g;x.beginPath();x.arc(cx,cy,r*1.16,0,7);x.fill();x.globalAlpha=1}
  const g=x.createRadialGradient(cx-r*.35,cy-r*.42,r*.1,cx,cy,r);g.addColorStop(0,css.sea);g.addColorStop(1,css.sea2);x.fillStyle=g;x.beginPath();x.arc(cx,cy,r,0,7);x.fill()}
 if(v.k<9){x.beginPath();path(grat);x.strokeStyle='rgba(255,255,255,.17)';x.lineWidth=.7;x.stroke()}
 const vr=viewR(),ctr=[v.lon,v.lat],vis=f=>d3.geoDistance(ctr,f.c)<vr+f.r;
 const near=v.k>2.1&&hi&&(!moving||v.k>8),set=near?hi:lo,groups={};
 for(const f of set)if(vis(f))(groups[colour(f.id)]??=[]).push(f);
 x.lineJoin='round';
 for(const col in groups){x.beginPath();for(const f of groups[col])path(f.f);x.fillStyle=col;x.fill();x.strokeStyle=css.edge;x.lineWidth=near?.9:.6;x.stroke()}
 // tiny countries as dots
 for(const c of tiny){const px=c.ang*r*(S.set.flat?.42:1);if(px>9||d3.geoDistance(ctr,c.ll)>(S.set.flat?vr:Math.min(vr,1.5)))continue;const s=st[c.id];if(S.set.mode==='mine'&&!s&&v.k<3)continue;const p=proj(c.ll);if(!p)continue;x.beginPath();x.arc(p[0],p[1],s?4.5:3.4,0,7);x.fillStyle=colour(c.id);x.fill();x.strokeStyle=css.edge;x.lineWidth=1;x.stroke()}
 const d=film?film.done:S.set.mode==='mine'?dated():[];
 if(d.length>1){x.beginPath();path({type:'LineString',coordinates:d.map(p=>[p.lon,p.lat])});x.strokeStyle=css.ink;x.lineWidth=2;x.setLineDash([2,7]);x.lineCap='round';x.stroke();x.setLineDash([])}
 drawLabels();if(S.set.mode==='mine'||film)drawPins();
 if(focus&&!film){const f=(hi||lo).find(f=>f.id===focus);if(f){x.beginPath();path(f.f);x.strokeStyle=css.ink;x.lineWidth=2.4;x.stroke()}}}
const grat=d3.geoGraticule().step([20,20])();let tiny=[],focus=null;
const shown=ll=>S.set.flat||d3.geoDistance([v.lon,v.lat],ll)<1.45;
function layout(){labels=[];if(v.k<1.9)return;setup();const vr=viewR(),r=R*v.k*(S.set.flat?.42:1),boxes=[],free=(a,b,w,h)=>{const q=[a-w/2-4,b-h/2-2,a+w/2+4,b+h/2+2];if(q[0]<4||q[2]>W-4||boxes.some(o=>q[0]<o[2]&&q[2]>o[0]&&q[1]<o[3]&&q[3]>o[1]))return 0;boxes.push(q);return 1};
 for(const f of[...(hi||lo)].sort((a,b)=>b.ang-a.ang)){if(d3.geoDistance([v.lon,v.lat],f.lab)>vr||f.id==='AQ')continue;const p=proj(f.lab);if(!p)continue;const n=cname(f.id);x.font='600 13px Onest';const w=x.measureText(n).width;if(f.ang*r*1.05<w||f.ang*r>W*2.2)continue;if(free(p[0],p[1],w,15))labels.push({ll:f.lab,n,c:1})}
 if(v.k>3.4&&window.CITIES){const lim=Math.log2(v.k)*1.55-1,max=v.k>25?1e9:7342;let n=0;for(let i=0;i<Math.min(max,CITIES.length)&&n<46;i++){const c=CITIES[i];if(!(c[7]&&v.k>4)&&c[8]>lim&&!(c[8]===20&&v.k>40))continue;const ll=[c[4],c[3]];if(Math.abs(c[3]-v.lat)>vr*58||d3.geoDistance([v.lon,v.lat],ll)>vr)continue;const p=proj(ll);if(!p||p[0]<0||p[0]>W||p[1]<0||p[1]>H)continue;const nm=cityName(c);x.font='500 12.5px Onest';const w=x.measureText(nm).width;if(free(p[0]+w/2+7,p[1],w+8,14)){labels.push({ll,n:nm,cap:c[7]});n++}}}}
function drawLabels(){x.textBaseline='middle';const dark=isDark(),m=S.set.mode;for(const l of labels){if(!shown(l.ll))continue;const p=proj(l.ll);if(!p)continue;x.lineWidth=3.2;x.strokeStyle=dark&&m==='mine'?'rgba(4,30,37,.85)':'rgba(255,255,255,.88)';x.fillStyle=dark&&m==='mine'?'#fff':'#06282f';
  if(l.c){x.font='600 13px Onest';x.textAlign='center';x.strokeText(l.n,p[0],p[1]);x.fillText(l.n,p[0],p[1])}else{x.beginPath();x.arc(p[0],p[1],l.cap?3.2:2.3,0,7);x.fill();x.font=(l.cap?600:500)+' 12.5px Onest';x.textAlign='left';x.strokeText(l.n,p[0]+7,p[1]);x.fillText(l.n,p[0]+7,p[1])}}}
const imgs={};const img=s=>{if(!imgs[s]){imgs[s]=new Image;imgs[s].onload=draw;imgs[s].src=s}return imgs[s]};
const iconImg=k=>img('data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${ICONS[k]}</svg>`));
function drawPins(){pinsDrawn=[];const g=[],r0=film?1:v.k>70?20:40;for(const p of S.places){if(film&&!film.done.includes(p))continue;const ll=[p.lon,p.lat];if(!shown(ll))continue;const q=proj(ll);if(!q||q[0]<-30||q[0]>W+30||q[1]<-30||q[1]>H+60)continue;const n=g.find(o=>Math.hypot(o.x-q[0],o.y-q[1])<r0);if(n){n.p.push(p)}else g.push({x:q[0],y:q[1],p:[p]})}
 for(const o of g.sort((a,b)=>a.y-b.y)){const lead=o.p.find(p=>p.th)||o.p[0],r=lead.th?20:15,cy=o.y-r-8;pinsDrawn.push({...o,cy,r});
  x.shadowColor='rgba(0,30,40,.4)';x.shadowBlur=9;x.shadowOffsetY=3;x.fillStyle='#fff';x.beginPath();x.moveTo(o.x-6,cy+r-1);x.lineTo(o.x,o.y);x.lineTo(o.x+6,cy+r-1);x.fill();x.beginPath();x.arc(o.x,cy,r+2.5,0,7);x.fill();x.shadowColor='transparent';x.shadowBlur=0;x.shadowOffsetY=0;
  x.save();x.beginPath();x.arc(o.x,cy,r,0,7);x.clip();x.fillStyle=lead.want?'#b77900':CATS[lead.cat]?.[1]||'#2fa3b8';x.fillRect(o.x-r,cy-r,2*r,2*r);if(lead.th){const i=img(lead.th);if(i.complete&&i.width)x.drawImage(i,o.x-r,cy-r,2*r,2*r)}else{const i=iconImg(lead.cat);if(i.complete&&i.width)x.drawImage(i,o.x-9,cy-9,18,18)}x.restore();
  if(o.p.length>1){x.fillStyle='#06282f';x.beginPath();x.arc(o.x+r-1,cy-r+3,10,0,7);x.fill();x.fillStyle='#fff';x.font='600 12px Onest';x.textAlign='center';x.textBaseline='middle';x.fillText(o.p.length,o.x+r-1,cy-r+3.5)}}}
let setT;function settle(){clearTimeout(setT);setT=setTimeout(()=>{moving=false;if(v.k>2)loadHi();layout();draw()},110)}
function touch(){moving=true;draw();settle()}
const script=s=>new Promise((ok,no)=>{const e=document.createElement('script');e.src=s;e.onload=ok;e.onerror=no;document.head.append(e)});
let cityP;const cities=()=>cityP??=script('data/cities.js').then(()=>{layout();draw()});
function loadHi(){if(!hiLoading)hiLoading=script('data/geo_hi.js').then(()=>{hi=prep(GEO_HI);window.GEO_HI=null;tiny=tinyList();layout();draw()}).catch(()=>hiLoading=null);return hiLoading}
const tinyList=()=>{const by={};for(const f of hi||lo)by[f.id]=f;return Object.keys(DB.c).filter(c=>c!=='AQ'&&(!by[c]||by[c].ang<.012)).map(c=>({id:c,ll:by[c]?.lab||[DB.c[c].ll[1],DB.c[c].ll[0]],ang:by[c]?.ang||0}))};
const clampK=k=>Math.max(.85,Math.min(260,k)),clampLat=l=>Math.max(-84,Math.min(84,l)),wrap=l=>((l+540)%360)-180;
function at(px,py){setup();const p=proj.invert?.([px,py]);if(!p||isNaN(p[0]))return null;if(!S.set.flat&&Math.hypot(px-W/2-v.ox,py-H/2+8-v.oy)>R*v.k)return null;return p}
function countryAt(p){if(!p)return null;let best=null;for(const f of hi||lo)if(d3.geoDistance(p,f.c)<=f.r+.002&&d3.geoContains(f.f,p)){best=f.id;break}
 if(!best){let m=1e9;for(const c of tiny){const d=d3.geoDistance(p,c.ll);if(d<m){m=d;best=c.id}}if(m*R*v.k>22&&m>.012)best=null}return best}
// Coastal cities can fall just outside simplified borders, so use the nearest city as a hint.
function whereIs(p){let c=countryAt(p),city=null,m=.02;for(const a of window.CITIES||[]){if(Math.abs(a[3]-p[1])>1.2)continue;const d=d3.geoDistance(p,[a[4],a[3]]);if(d<m){m=d;city=a}}if(!c&&city&&m<.006)c=city[5];return{c,city}}
function zoomAt(k,px,py){const a=at(px,py);v.k=clampK(k);if(a){const b=at(px,py);if(b){v.lon=wrap(v.lon+a[0]-b[0]);v.lat=clampLat(v.lat+a[1]-b[1])}}touch()}
function fly(lon,lat,k,ms=1100,oy=0,ox=0){cancelAnimationFrame(anim);k=clampK(k);const a={...v},ip=d3.geoInterpolate([v.lon,v.lat],[lon,lat]),dist=d3.geoDistance([v.lon,v.lat],[lon,lat]),t0=performance.now(),dip=dist>.15?Math.min(Math.log(Math.max(a.k,k)/1.1),dist*1.6+.3):0;
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)ms=1;
 return new Promise(done=>{const step=n=>{const u=Math.min(1,(n-t0)/ms),e=u<.5?4*u**3:1-((-2*u+2)**3)/2,p=ip(e);v.lon=p[0];v.lat=clampLat(p[1]);v.k=clampK(Math.exp(Math.log(a.k)*(1-e)+Math.log(k)*e-Math.max(0,dip)*Math.sin(Math.PI*e)));v.oy=a.oy+(oy-a.oy)*e;v.ox=a.ox+(ox-a.ox)*e;touch();if(u<1)anim=requestAnimationFrame(step);else done()};anim=requestAnimationFrame(step)})}
const pts=new Map;let last=null,vel=[0,0],start,moved,pressT,lastTap=0,tapT;
const mid=()=>{const a=[...pts.values()];return a.length>1?{x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2,d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)}:{x:a[0].x,y:a[0].y,d:0}};
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});cancelAnimationFrame(anim);last=mid();vel=[0,0];if(pts.size===1){moved=0;start={x:e.clientX,y:e.clientY};clearTimeout(pressT);pressT=setTimeout(()=>{if(!moved&&pts.size===1){moved=99;const p=at(start.x,start.y);if(p&&onPress){navigator.vibrate?.(15);onPress(p)}}},520)}else{moved=99;clearTimeout(pressT)}};
cv.onpointermove=e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});const m=mid();if(pts.size===1&&!moved&&Math.hypot(m.x-start.x,m.y-start.y)<7)return;moved=moved||1;clearTimeout(pressT);
 if(m.d&&last.d)zoomAt(v.k*m.d/last.d,m.x,m.y);const dx=m.x-last.x,dy=m.y-last.y,s=degPx();v.lon=wrap(v.lon-dx*s/Math.max(.3,Math.cos(v.lat/57.3)*(S.set.flat?1:1)));v.lat=clampLat(v.lat+dy*s);vel=[vel[0]*.6+dx*.4,vel[1]*.6+dy*.4];last=m;touch()};
const up=e=>{if(!pts.delete(e.pointerId))return;clearTimeout(pressT);if(pts.size){last=mid();return}if(e.type==='pointercancel')return;
 if(!moved){const now=performance.now(),px=e.clientX,py=e.clientY;if(now-lastTap<290){clearTimeout(tapT);lastTap=0;const p=at(px,py);if(p)fly(p[0],p[1],v.k*2.2,420,v.oy,v.ox);return}lastTap=now;tapT=setTimeout(()=>tap(px,py),pick?0:230);return}
 if(moved<99&&Math.hypot(...vel)>2.5){let[a,b]=vel;const go=()=>{a*=.93;b*=.93;const s=degPx();v.lon=wrap(v.lon-a*s/Math.max(.3,Math.cos(v.lat/57.3)));v.lat=clampLat(v.lat+b*s);touch();if(Math.hypot(a,b)>.4)anim=requestAnimationFrame(go)};anim=requestAnimationFrame(go)}};
cv.onpointerup=cv.onpointercancel=up;
cv.addEventListener('wheel',e=>{e.preventDefault();cancelAnimationFrame(anim);zoomAt(v.k*Math.exp(-e.deltaY*.0016),e.clientX,e.clientY)},{passive:false});
cv.onkeydown=e=>{const s=degPx()*60,k=e.key;if(k==='ArrowLeft')v.lon=wrap(v.lon-s);else if(k==='ArrowRight')v.lon=wrap(v.lon+s);else if(k==='ArrowUp')v.lat=clampLat(v.lat+s);else if(k==='ArrowDown')v.lat=clampLat(v.lat-s);else if(k==='+'||k==='=')v.k=clampK(v.k*1.4);else if(k==='-')v.k=clampK(v.k/1.4);else if(k==='Enter'){tap(W/2,H/2-8);return}else return;e.preventDefault();touch()};
let pick=false;
function tap(px,py){if(pick||film)return;const h=[...pinsDrawn].reverse().find(p=>S.set.mode==='mine'&&Math.hypot(p.x-px,p.cy-py)<p.r+9);if(h){if(h.p.length>1&&v.k<60&&h.p.some(p=>km(p,h.p[0])>1.5)){const c=d3.geoCentroid({type:'MultiPoint',coordinates:h.p.map(p=>[p.lon,p.lat])}),far=Math.max(...h.p.map(p=>d3.geoDistance(c,[p.lon,p.lat])));fly(c[0],c[1],Math.min(120,Math.max(v.k*1.7,W*.3/(R*far))),800)}else onPins(h.p);return}
 const c=countryAt(at(px,py));if(c)onCountry(c)}
const isDark=()=>S.set.theme?S.set.theme==='dark':document.documentElement.dataset.theme?document.documentElement.dataset.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches;
// Small flat world map for the widget and previews.
function mini(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const y=c.getContext('2d'),s=allStatus(),fc={type:'FeatureCollection',features:lo.filter(f=>f.id!=='AQ').map(f=>f.f)},p=d3.geoNaturalEarth1().rotate([-11,0]).fitExtent([[4,4],[w-4,h-4]],fc),g=d3.geoPath(p,y);
 for(const[k,col]of[['','#5f97a2'],['w','#ffc22e'],['b','#ff6249']]){y.beginPath();for(const f of lo)if(f.id!=='AQ'&&(s[f.id]||'')===k)g(f.f);for(const t of tiny)if(k&&s[t.id]===k){const q=p(t.ll);y.moveTo(q[0]+w/160,q[1]);y.arc(q[0],q[1],w/160,0,7)}y.fillStyle=col;y.fill()}return c}
return{v,draw,fly,cities,loadHi,mini,isDark,readCss,countryAt,whereIs,
 init(o){({onCountry,onPins,onPress}=o);lo=prep(GEO_LO);tiny=tinyList();addEventListener('resize',size);size();readCss();new MutationObserver(readCss).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});matchMedia('(prefers-color-scheme:dark)').addEventListener('change',readCss);document.fonts?.ready.then(()=>{layout();draw()})},
 refresh(){layout();draw()},set pick(b){pick=b},set film(f){film=f;draw()},get film(){return film},set focus(c){focus=c;draw()},center:()=>at(W/2+v.ox,H/2-8+v.oy)||[v.lon,v.lat],
 country(c,oy,ox){const f=(hi||lo).find(f=>f.id===c),d=DB.c[c];if(!f)return fly(d.ll[1],d.ll[0],26,1100,oy,ox);const r=Math.max(.012,f.ang*.75);return fly(f.lab[0],f.lab[1],Math.min(40,Math.max(1.15,W*.34/(R*r))),1100,oy,ox)},R:()=>R}
})();
const cityName=c=>(lang==='ru'?c[1]:lang==='uk'?c[2]:c[0])||c[0];
