// The globe: canvas, d3-geo. Two border sets: light one while moving, detailed one when still and close.
const M=(()=>{
const cv=document.getElementById('map'),x=cv.getContext('2d');
const v={lon:22,lat:34,k:1,oy:0,ox:0};let W,H,R,dpr,proj,lo,hi,hiLoading,moving=false,raf=0,labels=[],anim=0,pins=[],pinsDrawn=[],onCountry,onPins,onPress,onMark,onPoi=()=>{},film=null;
const css={};const readCss=()=>{const p=document.createElement('i');document.body.append(p);for(const k of['ink','card']){p.style.color=`var(--${k})`;css[k]=getComputedStyle(p).color}p.remove();for(const k of PK)css[k]=pcol(k);document.documentElement.style.setProperty('--sky',css.sky);hatchP=null;draw();if(css.look&&css.look!==S.set.map+isDark()+lang)Street.restyle();css.look=S.set.map+isDark()+lang};
let hatchP=null;const hatch=(y,k)=>{const n=Math.round(6*k),c=document.createElement('canvas');c.width=c.height=n;const z=c.getContext('2d');z.fillStyle=isDark()?'#3b3b3b':'#fff';z.fillRect(0,0,n,n);z.strokeStyle=isDark()?'#fff':'#0c0c0c';z.lineWidth=1.7*k;for(const d of[-n,0,n]){z.beginPath();z.moveTo(d-1,n+1);z.lineTo(d+n+1,-1);z.stroke()}return y.createPattern(c,'repeat')};
const ink=c=>{if(c!==HATCH)return c;if(!hatchP){hatchP=hatch(x,dpr);hatchP.setTransform(new DOMMatrix().scale(1/dpr))}return hatchP};
// A tiny ring can flip when simplified and would then cover the whole globe: drop those.
const sane=f=>{f.geometry.coordinates=f.geometry.coordinates.map(pg=>[pg[0],...pg.slice(1).filter(r=>d3.geoArea({type:'Polygon',coordinates:[[...r].reverse()]})<6)]).filter(pg=>d3.geoArea({type:'Polygon',coordinates:pg})<6);return f.geometry.coordinates.length};
const prep=t=>topojson.feature(t,t.objects.c).features.filter(f=>f.geometry&&f.geometry.coordinates.length&&sane(f)).map(f=>{const c=d3.geoCentroid(f);let r=0;for(const pg of f.geometry.coordinates)for(const p of pg[0]){const d=d3.geoDistance(c,p);if(d>r)r=d}
  // label goes on the biggest part
  let best=f.geometry.coordinates[0],ba=0;for(const pg of f.geometry.coordinates){const a=d3.geoArea({type:'Polygon',coordinates:pg});if(a>ba){ba=a;best=pg}}
  return{id:f.id,f,c,r,lab:d3.geoCentroid({type:'Polygon',coordinates:best}),ang:Math.sqrt(ba)}});
function size(){dpr=Math.min(devicePixelRatio||1,2.5);W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;R=Math.min(W*.46,H*.33);Street.resize();draw()}
// The street map: from K1 the globe hands over to it, below K0 the globe is back. mixS goes from 0 (globe) to 1 (streets).
const K1=26,K0=20;let street=false,mixS=0,mixT=0;
const pxRad=()=>S.set.flat?R*.42*v.k:R*v.k;
function streets(){const want=Street.ok&&S.set.street!==false&&!film&&v.k*(S.set.flat?.42:1)>=(street?K0:K1);if(want!==street){street=want;Street.show(want);if(!want&&mixS){mixS=0;Street.opacity(0);setTimeout(()=>{layout();draw()},0)}else if(want)setTimeout(()=>{layout();draw()},0);document.documentElement.toggleAttribute('data-street',want)}
 if(street&&Street.drawn&&mixS<1){const n=performance.now();mixS=Math.min(1,mixS+(mixT?Math.min(60,n-mixT):16)/260);mixT=n;Street.opacity(1);setTimeout(draw,0)}else mixT=0}
function setup(){if(street){proj=d3.geoMercator().rotate([-v.lon,0]).center([0,v.lat]).scale(pxRad()*Math.cos(v.lat/57.29578)).translate([W/2+v.ox,H/2-8+v.oy]).precision(.5).clipExtent([[-60,-60],[W+60,H+60]]);return proj}
 proj=(S.set.flat?d3.geoNaturalEarth1().scale(R*.42*v.k):d3.geoOrthographic().scale(R*v.k).clipAngle(90)).translate([W/2+v.ox,H/2-8+v.oy]).precision(moving?1.2:.5).rotate(S.set.flat?[-v.lon,0]:[-v.lon,-v.lat]);
 if(S.set.flat)proj.center([0,v.lat]);proj.clipExtent([[-60,-60],[W+60,H+60]]);return proj}
const degPx=()=>57.3/(S.set.flat?R*.42*v.k:R*v.k);
const viewR=()=>{const r=Math.hypot(W,H)/2/(R*v.k);return S.set.flat?Math.min(3.2,r*2.6):r>=1?1.58:Math.asin(r)+.02};
const home=c=>mono()&&!friend&&S.set.homes.includes(c);
function colour(c){if(home(c))return homeCol();if(friend){const a=st[c]==='b',b=friend.b.includes(c);return a&&b?css.been:b?css.want:a?'#8f8f8f':css.land}const m=S.set.mode;if(m==='mine'){const s=st[c];return s==='b'?css.been:s==='w'?css.want:css.land}
 if(m==='visa'){const r=visa(c);return r?vcol(r.q):css.land}const d=DB.c[c]||{};const val=m==='price'?d.pl:d.sim;return val==null?css.land:ramp()[bin(val,m==='price'?PB:SB)]}
let st={},friend=null;
// Lakes, rivers and roads. Lines are kept as points on a unit sphere, which is the fastest way to turn them.
let water=null,roads=null,roadsP;
const unpack=a=>{let x=0,y=0;const n=a.length/2,P=new Float32Array(n*3),L=[];for(let i=0;i<n;i++){x+=a[2*i];y+=a[2*i+1];const lo=x/500/57.29578,la=y/500/57.29578,c=Math.cos(la);P[3*i]=c*Math.cos(lo);P[3*i+1]=c*Math.sin(lo);P[3*i+2]=Math.sin(la);L.push([x/500,y/500])}
 let cx=0,cy=0,cz=0;for(let i=0;i<n;i++){cx+=P[3*i];cy+=P[3*i+1];cz+=P[3*i+2]}const l=Math.hypot(cx,cy,cz)||1;cx/=l;cy/=l;cz/=l;let m=1;for(let i=0;i<n;i++)m=Math.min(m,P[3*i]*cx+P[3*i+1]*cy+P[3*i+2]*cz);return{P,n,cx,cy,cz,r:Math.acos(Math.max(-1,m)),L}};
function loadWater(){return script('data/geo_water.js').then(()=>{water={riv:WATER.riv.map(unpack),lakes:prep2(WATER.lakes)};window.WATER=null;draw()}).catch(()=>{})}
const prep2=l=>l.map(c=>{let f={type:'Polygon',coordinates:c};if(d3.geoArea(f)>6)f={type:'Polygon',coordinates:c.map(r=>[...r].reverse())};const a=d3.geoCentroid(f);return{f,c:a,r:Math.max(...f.coordinates[0].map(p=>d3.geoDistance(a,p)))}}).filter(l=>d3.geoArea(l.f)<6);
function loadRoads(){return roadsP??=script('data/geo_roads.js').then(()=>{roads=ROADS.map(t=>t.map(unpack));window.ROADS=null;draw()}).catch(()=>roadsP=null)}
// Adds the visible lines of a list to the current path
function trace(list,vr){const l0=v.lon/57.29578,p0=v.lat/57.29578,cl=Math.cos(l0),sl=Math.sin(l0),cp=Math.cos(p0),sp=Math.sin(p0),X=cp*cl,Y=cp*sl,Z=sp,r=R*v.k,ox=W/2+v.ox,oy=H/2-8+v.oy;x.beginPath();
 for(const o of list){if(Math.acos(Math.max(-1,Math.min(1,o.cx*X+o.cy*Y+o.cz*Z)))>vr+o.r)continue;if(S.set.flat){let up=true,q;for(const p of o.L){const a=proj(p);if(!a||(q&&Math.abs(a[0]-q[0])>W)){up=true;q=a;continue}up?x.moveTo(a[0],a[1]):x.lineTo(a[0],a[1]);up=false;q=a}continue}
  const P=o.P;let up=true;for(let i=0;i<o.n*3;i+=3){const d=P[i]*cl+P[i+1]*sl;if(P[i+2]*sp+d*cp<.02){up=true;continue}const a=ox+r*(P[i+1]*cl-P[i]*sl),b=oy-r*(P[i+2]*cp-d*sp);up?x.moveTo(a,b):x.lineTo(a,b);up=false}}}
function drawWater(path,vr,ctr){if(!water||v.k<1.6)return;x.fillStyle=css.sea;x.strokeStyle=css.edge;x.lineWidth=.6;x.beginPath();for(const l of water.lakes)if(d3.geoDistance(ctr,l.c)<vr+l.r&&(v.k>4||l.r>.012))path(l.f);x.fill();x.stroke();if(v.k<2.6||moving&&v.k<5)return;trace(water.riv,vr);x.strokeStyle=css.sea2;x.lineWidth=Math.min(2.4,.6+Math.log2(v.k)*.28);x.stroke()}
function drawRoads(vr){if(!roads||S.set.roads===false||v.k<4.5||S.set.mode!=='mine'||friend)return;const z=Math.log2(v.k),dark=isDark(),lv=[[0,4.5],[1,9],[2,17]].filter(([i,k])=>v.k>=k&&(!moving||i===0||v.k>20*i));x.lineCap='round';
 for(const[i]of[...lv].reverse()){trace(roads[i],vr);const w=Math.max(.7,[.5,.3,.1][i]+(z-2)*[.42,.32,.24][i]);if(i===0&&v.k>14&&!moving){x.strokeStyle=dark?'#000':'#fff';x.lineWidth=w+2;x.stroke()}x.strokeStyle=dark?['#b4b4b4','#8c8c8c','#707070'][i]:['#6a6a6a','#8b8b8b','#a5a5a5'][i];x.lineWidth=w;x.stroke()}}
// 3D landmarks: the important ones first, and no two on top of each other
let marks=[];
function placeMarks(){marks=[];if(!LM.on||v.k<3.5||tab==='explore'&&v.k>1500||S.set.marks===false||S.set.mode!=='mine'||friend)return;const z=Math.log2(Math.max(1,v.k)),size=Math.min(124,(34+z*12)*(W>700?1.2:1)),lim=v.k<6?1:v.k<12?2:3;
 for(const l of LM.LIST){if(l.rank>lim)continue;const a=d3.geoDistance([v.lon,v.lat],l.ll);if(!S.set.flat&&a>1.3||street&&a>.3)continue;const p=proj(l.ll);if(!p||p[0]<-size||p[0]>W+size||p[1]<-10||p[1]>H+size)continue;if(marks.some(m=>Math.abs(m.x-p[0])<size*.8&&Math.abs(m.y-p[1])<size*.62))continue;marks.push({l,x:p[0],y:p[1]-size*.1,size,yaw:.6+(l.lon-v.lon)/57.3*1.3+(p[0]-W/2)/W*.7})}
 marks.sort((a,b)=>a.y-b.y)}
function drawMarks(){placeMarks();if(!marks.length)return;const im=LM.render(marks,W,H,dpr);if(im)x.drawImage(im,0,0,W,H);
 // a model that burns needs new frames
 if(!fireT&&!calm()&&marks.some(m=>m.l.fire)&&!document.hidden&&!cv.hasAttribute('data-off'))fireT=setTimeout(()=>{fireT=0;draw()},moving?40:110)}
let fireT=0;const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
function draw(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;if(W)paint()})}
// Borders go over the roads: a light line with a dark one inside, so that they show on land of any colour
function borders(path,fs,near){const d=isDark(),z=Math.max(0,Math.log2(v.k)),a=Math.min(4.6,1.7+z*.62),b=Math.min(2,.65+z*.27);x.lineJoin=x.lineCap='round';x.beginPath();for(const f of fs)path(f.f);x.strokeStyle=d?'#000':'#fff';x.lineWidth=a;x.stroke();x.strokeStyle=mono()?(d?'#e9e9e9':'#141414'):d?'rgba(255,255,255,.8)':'rgba(20,38,44,.82)';x.lineWidth=b;x.stroke()}
function paint(){st=allStatus();streets();setup();if(street&&mixS>=0&&(street)){const c=proj.invert([W/2,H/2]);Street.sync(c,Math.log2(2*Math.PI*proj.scale()/512),mixS>0)}x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);
 const path=d3.geoPath(proj,x),cx=W/2+v.ox,cy=H/2-8+v.oy,r=R*v.k,vr=viewR(),ctr=[v.lon,v.lat],vis=f=>d3.geoDistance(ctr,f.c)<vr+f.r;
 if(mixS<1){x.globalAlpha=1-mixS;ground(path,cx,cy,r,vr,ctr,vis);x.globalAlpha=1}
 if(street&&S.set.mode!=='mine'||street&&friend){x.globalAlpha=.34*mixS;for(const f of hi||lo)if(vis(f)){x.beginPath();path(f.f);x.fillStyle=ink(colour(f.id));x.fill()}x.globalAlpha=1}
 else if(street&&mono()){x.globalAlpha=.09*mixS;for(const f of hi||lo)if(home(f.id)&&vis(f)){x.beginPath();path(f.f);x.fillStyle=homeCol();x.fill()}x.globalAlpha=1}
 top(path,r,vr,ctr)}
function ground(path,cx,cy,r,vr,ctr,vis){
 const big=!S.set.flat&&r<Math.hypot(W,H),ga=x.globalAlpha;
 if(S.set.flat||street){x.fillStyle=css.sea;x.fillRect(0,0,W,H)}else{
  if(big){const w=mono()&&!isDark()?'0,0,0':'255,255,255',g=x.createRadialGradient(cx,cy,r*.96,cx,cy,r*1.16);g.addColorStop(0,`rgba(${w},.55)`);g.addColorStop(1,`rgba(${w},0)`);x.globalAlpha=isDark()?.3:mono()?.3:1;x.fillStyle=g;x.beginPath();x.arc(cx,cy,r*1.16,0,7);x.fill();x.globalAlpha=ga}
  const g=x.createRadialGradient(cx-r*.35,cy-r*.42,r*.1,cx,cy,r);g.addColorStop(0,css.sea);g.addColorStop(1,css.sea2);x.fillStyle=g;x.beginPath();x.arc(cx,cy,r,0,7);x.fill()}
 if(v.k<9){x.beginPath();path(grat);x.strokeStyle=mono()&&!isDark()?'rgba(0,0,0,.09)':'rgba(255,255,255,.17)';x.lineWidth=.7;x.stroke()}
 const near=v.k>2.1&&hi&&(!moving||v.k>8),set=near?hi:lo,groups={};
 for(const f of set)if(vis(f))(groups[colour(f.id)]??=[]).push(f);
 x.lineJoin='round';
 for(const col in groups){x.beginPath();for(const f of groups[col])path(f.f);x.fillStyle=ink(col);x.fill()}
 drawWater(path,vr,ctr);drawRoads(vr);
 borders(path,set.filter(vis),near);
}
function top(path,r,vr,ctr){
 // tiny countries as dots
 for(const c of tiny){const px=c.ang*r*(S.set.flat?.42:1);if(px>9||d3.geoDistance(ctr,c.ll)>(S.set.flat?vr:Math.min(vr,1.5))||street)continue;const s=st[c.id];if(S.set.mode==='mine'&&!s&&!friend?.b.includes(c.id)&&v.k<3)continue;const p=proj(c.ll);if(!p)continue;x.beginPath();x.arc(p[0],p[1],s?4.5:3.4,0,7);x.fillStyle=ink(colour(c.id));x.fill();x.strokeStyle=css.edge;x.lineWidth=1;x.stroke()}
 const d=film?film.done:S.set.mode==='mine'&&!friend?dated():[];
 if(d.length>1){x.beginPath();path({type:'LineString',coordinates:d.map(p=>[p.lon,p.lat])});x.lineCap='round';x.setLineDash([]);x.strokeStyle=isDark()?'rgba(0,0,0,.55)':'rgba(255,255,255,.75)';x.lineWidth=4;x.stroke();x.strokeStyle=css.ink;x.lineWidth=2;x.setLineDash([2,7]);x.stroke();x.setLineDash([])}
 drawTracks(path,vr,ctr);if(!pick)drawMarks();drawLabels();if(S.set.mode==='mine'||film)drawPins();
 if(focus&&!film){const f=(hi||lo).find(f=>f.id===focus);if(f){x.beginPath();path(f.f);x.strokeStyle=css.ink;x.lineWidth=2.4;x.stroke()}}}
// Explored on foot: soft squares for the area, a bright line for the way itself
function drawTracks(path,vr,ctr){if(!window.X||film||friend||!X.show())return;const w=X.near(ctr,vr*57.3+.2),col=trackCol();if(!w.length&&!X.cells)return;
 if(pxRad()>3e4){const q=X.squares(ctr,vr*57.3);x.fillStyle=col;x.globalAlpha=.2;x.beginPath();for(const[a,b,c,d]of q){const p=proj([a,b]),e=proj([c,d]);if(p&&e)x.rect(p[0],e[1],e[0]-p[0]+.6,p[1]-e[1]+.6)}x.fill();x.globalAlpha=1}
 x.lineJoin=x.lineCap='round';if(pxRad()>3000){x.beginPath();for(const l of w)path({type:'LineString',coordinates:l});x.strokeStyle='#fff';x.lineWidth=7;x.stroke();x.strokeStyle=col;x.lineWidth=4;x.stroke()}else for(const l of w){const p=proj(l[0]);if(!p||!shown(l[0]))continue;x.beginPath();x.arc(p[0],p[1],4,0,7);x.fillStyle=col;x.fill();x.strokeStyle='#fff';x.lineWidth=1.6;x.stroke()}
 if(pxRad()>3000)for(const s of X.stops){const p=proj([s.lon,s.lat]);if(!p||p[0]<0||p[0]>W||p[1]<0||p[1]>H)continue;x.beginPath();x.arc(p[0],p[1],6.5,0,7);x.fillStyle='#fff';x.fill();x.strokeStyle=col;x.lineWidth=3.5;x.stroke()}
 const me=X.now;if(me&&shown([me.lon,me.lat])){const p=proj([me.lon,me.lat]);if(p){x.beginPath();x.arc(p[0],p[1],15,0,7);x.fillStyle=col;x.globalAlpha=.22;x.fill();x.globalAlpha=1;x.beginPath();x.arc(p[0],p[1],8,0,7);x.fillStyle=col;x.fill();x.strokeStyle='#fff';x.lineWidth=3;x.stroke()}}}
const grat=d3.geoGraticule().step([20,20])();let tiny=[],focus=null;
const shown=ll=>S.set.flat||street||d3.geoDistance([v.lon,v.lat],ll)<1.45;
function layout(){labels=[];if(v.k<1.9)return;setup();const vr=viewR(),r=R*v.k*(S.set.flat?.42:1),boxes=[],free=(a,b,w,h)=>{const q=[a-w/2-4,b-h/2-2,a+w/2+4,b+h/2+2];if(q[0]<4||q[2]>W-4||boxes.some(o=>q[0]<o[2]&&q[2]>o[0]&&q[1]<o[3]&&q[3]>o[1]))return 0;boxes.push(q);return 1};placeMarks();for(const m of marks)boxes.push([m.x-m.size*.4,m.y-m.size*.8,m.x+m.size*.4,m.y+m.size*.04]);
 for(const f of[...(hi||lo)].sort((a,b)=>b.ang-a.ang)){if(d3.geoDistance([v.lon,v.lat],f.lab)>vr||f.id==='AQ')continue;const p=proj(f.lab);if(!p)continue;const n=cname(f.id);x.font='600 13px Onest';const w=x.measureText(n).width;if(f.ang*r*1.05<w||f.ang*r>W*2.2||street&&f.ang*r>W*.9)continue;if(free(p[0],p[1],w,15))labels.push({ll:f.lab,n,c:1})}
 if(v.k>3.4&&window.CITIES&&!street){const lim=Math.log2(v.k)*1.55-1,max=v.k>25?1e9:7342;let n=0;for(let i=0;i<Math.min(max,CITIES.length)&&n<46;i++){const c=CITIES[i];if(!(c[7]&&v.k>4)&&c[8]>lim&&!(c[8]===20&&v.k>40))continue;const ll=[c[4],c[3]];if(Math.abs(c[3]-v.lat)>vr*58||d3.geoDistance([v.lon,v.lat],ll)>vr)continue;const p=proj(ll);if(!p||p[0]<0||p[0]>W||p[1]<0||p[1]>H)continue;const nm=cityName(c);x.font='500 12.5px Onest';const w=x.measureText(nm).width;if(free(p[0]+w/2+7,p[1],w+8,14)){labels.push({ll,n:nm,cap:c[7]});n++}}}}
function drawLabels(){x.textBaseline='middle';const dark=isDark(),m=S.set.mode;for(const l of labels){if(!shown(l.ll))continue;const p=proj(l.ll);if(!p)continue;x.lineWidth=3.2;x.strokeStyle=dark&&(m==='mine'||street)?'rgba(0,0,0,.85)':'rgba(255,255,255,.88)';x.fillStyle=dark&&(m==='mine'||street)?'#fff':'#0c0c0c';
  if(l.c){x.font='600 13px Onest';x.textAlign='center';x.strokeText(l.n,p[0],p[1]);x.fillText(l.n,p[0],p[1])}else{x.beginPath();x.arc(p[0],p[1],l.cap?3.2:2.3,0,7);x.fill();x.font=(l.cap?600:500)+' 12.5px Onest';x.textAlign='left';x.strokeText(l.n,p[0]+7,p[1]);x.fillText(l.n,p[0]+7,p[1])}}}
const imgs={};const img=s=>{if(!imgs[s]){imgs[s]=new Image;imgs[s].onload=draw;imgs[s].src=s}return imgs[s]};
const iconImg=k=>img('data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${ICONS[k]}</svg>`));
function drawPins(){pinsDrawn=[];const g=[],r0=film?1:v.k>70?20:40;for(const p of friend?friend.pl||[]:S.places){if(film&&!film.done.includes(p))continue;const ll=[p.lon,p.lat];if(!shown(ll))continue;const q=proj(ll);if(!q||q[0]<-30||q[0]>W+30||q[1]<-30||q[1]>H+60)continue;const n=g.find(o=>Math.hypot(o.x-q[0],o.y-q[1])<r0);if(n){n.p.push(p)}else g.push({x:q[0],y:q[1],p:[p]})}
 for(const o of g.sort((a,b)=>a.y-b.y)){const lead=o.p.find(p=>p.th)||o.p[0],r=lead.th?20:15,cy=o.y-r-8;pinsDrawn.push({...o,cy,r});
  x.shadowColor='rgba(0,30,40,.4)';x.shadowBlur=9;x.shadowOffsetY=3;x.fillStyle='#fff';x.beginPath();x.moveTo(o.x-6,cy+r-1);x.lineTo(o.x,o.y);x.lineTo(o.x+6,cy+r-1);x.fill();x.beginPath();x.arc(o.x,cy,r+2.5,0,7);x.fill();x.shadowColor='transparent';x.shadowBlur=0;x.shadowOffsetY=0;
  x.save();x.beginPath();x.arc(o.x,cy,r,0,7);x.clip();x.fillStyle=lead.want?'#8a8a8a':'#0c0c0c';x.fillRect(o.x-r,cy-r,2*r,2*r);if(lead.th){const i=img(lead.th);if(i.complete&&i.width)x.drawImage(i,o.x-r,cy-r,2*r,2*r)}else{const i=iconImg(lead.cat);if(i.complete&&i.width)x.drawImage(i,o.x-9,cy-9,18,18)}x.restore();
  if(o.p.length>1){x.fillStyle='#0c0c0c';x.beginPath();x.arc(o.x+r-1,cy-r+3,10,0,7);x.fill();x.fillStyle='#fff';x.font='600 12px Onest';x.textAlign='center';x.textBaseline='middle';x.fillText(o.p.length,o.x+r-1,cy-r+3.5)}}}
let setT;function settle(){clearTimeout(setT);setT=setTimeout(()=>{moving=false;if(v.k>5)Street.load();if(v.k>2)loadHi();if(v.k>3.6&&S.set.roads!==false)loadRoads();layout();draw()},110)}
function touch(){moving=true;draw();settle()}
const script=s=>new Promise((ok,no)=>{const e=document.createElement('script');e.src=s;e.onload=ok;e.onerror=no;document.head.append(e)});
let cityP;const cities=()=>cityP??=script('data/cities.js').then(()=>{layout();draw()});
function loadHi(){if(!hiLoading)hiLoading=script('data/geo_hi.js').then(()=>{hi=prep(GEO_HI);window.GEO_HI=null;tiny=tinyList();layout();draw()}).catch(()=>hiLoading=null);return hiLoading}
const tinyList=()=>{const by={};for(const f of hi||lo)by[f.id]=f;return Object.keys(DB.c).filter(c=>c!=='AQ'&&(!by[c]||by[c].ang<.012)).map(c=>({id:c,ll:by[c]?.lab||[DB.c[c].ll[1],DB.c[c].ll[0]],ang:by[c]?.ang||0}))};
const clampK=k=>Math.max(.85,Math.min(Street.ok&&S.set.street!==false?2e5:260,k)),clampLat=l=>Math.max(-84,Math.min(84,l)),wrap=l=>((l+540)%360)-180;
function at(px,py){setup();const p=proj.invert?.([px,py]);if(!p||isNaN(p[0]))return null;if(!S.set.flat&&!street&&Math.hypot(px-W/2-v.ox,py-H/2+8-v.oy)>R*v.k)return null;return p}
function countryAt(p){if(!p)return null;let best=null;for(const f of hi||lo)if(d3.geoDistance(p,f.c)<=f.r+.002&&d3.geoContains(f.f,p)){best=f.id;break}
 if(!best){let m=1e9;for(const c of tiny){const d=d3.geoDistance(p,c.ll);if(d<m){m=d;best=c.id}}if(m*R*v.k>22&&m>.012)best=null}return best}
// Coastal cities can fall just outside simplified borders, so use the nearest city as a hint.
function whereIs(p){let c=countryAt(p),city=null,m=.02;for(const a of window.CITIES||[]){if(Math.abs(a[3]-p[1])>1.2)continue;const d=d3.geoDistance(p,[a[4],a[3]]);if(d<m){m=d;city=a}}if(!c&&city&&m<.006)c=city[5];return{c,city}}
function zoomAt(k,px,py){const a=at(px,py);v.k=clampK(k);if(a){const b=at(px,py);if(b){v.lon=wrap(v.lon+a[0]-b[0]);v.lat=clampLat(v.lat+a[1]-b[1])}}touch()}
let goal=null; // a jump that had to stop early because the street map was still loading
function fly(lon,lat,k,ms=1100,oy=0,ox=0){goal=k>260&&!Street.ok?{lon,lat,k,oy,ox}:null;cancelAnimationFrame(anim);if(k>K0)Street.load();k=Math.max(.85,Math.min(2e5,k));const a={...v},ip=d3.geoInterpolate([v.lon,v.lat],[lon,lat]),dist=d3.geoDistance([v.lon,v.lat],[lon,lat]),t0=performance.now(),dip=dist>.15||dist*R*Math.min(a.k,k)>W*6?Math.max(0,Math.min(Math.log(Math.max(a.k,k)/1.1),dist>.15?dist*1.6+.3+Math.max(0,Math.log(Math.min(a.k,k)/20)):Math.log(dist*R*Math.min(a.k,k)/W/2))):0;
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)ms=1;
 return new Promise(done=>{const step=n=>{const u=Math.min(1,(n-t0)/ms),e=u<.5?4*u**3:1-((-2*u+2)**3)/2,p=ip(e);v.lon=p[0];v.lat=clampLat(p[1]);v.k=clampK(Math.exp(Math.log(a.k)*(1-e)+Math.log(k)*e-Math.max(0,dip)*Math.sin(Math.PI*e)));v.oy=a.oy+(oy-a.oy)*e;v.ox=a.ox+(ox-a.ox)*e;touch();if(u<1)anim=requestAnimationFrame(step);else done()};anim=requestAnimationFrame(step)})}
const pts=new Map;let last=null,vel=[0,0],start,moved,pressT,lastTap=0,tapT;
const mid=()=>{const a=[...pts.values()];return a.length>1?{x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2,d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)}:{x:a[0].x,y:a[0].y,d:0}};
cv.onpointerdown=e=>{goal=null;cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});cancelAnimationFrame(anim);last=mid();vel=[0,0];if(pts.size===1){moved=0;start={x:e.clientX,y:e.clientY};clearTimeout(pressT);pressT=setTimeout(()=>{if(!moved&&pts.size===1){moved=99;const p=at(start.x,start.y);if(p&&onPress){navigator.vibrate?.(15);onPress(p)}}},520)}else{moved=99;clearTimeout(pressT)}};
cv.onpointermove=e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});const m=mid();if(pts.size===1&&!moved&&Math.hypot(m.x-start.x,m.y-start.y)<7)return;moved=moved||1;clearTimeout(pressT);
 if(m.d&&last.d)zoomAt(v.k*m.d/last.d,m.x,m.y);const dx=m.x-last.x,dy=m.y-last.y,s=degPx();v.lon=wrap(v.lon-dx*s/Math.max(.3,Math.cos(v.lat/57.3)*(S.set.flat?1:1)));v.lat=clampLat(v.lat+dy*s);vel=[vel[0]*.6+dx*.4,vel[1]*.6+dy*.4];last=m;touch()};
const up=e=>{if(!pts.delete(e.pointerId))return;clearTimeout(pressT);if(pts.size){last=mid();return}if(e.type==='pointercancel')return;
 if(!moved){const now=performance.now(),px=e.clientX,py=e.clientY;if(now-lastTap<290){clearTimeout(tapT);lastTap=0;const p=at(px,py);if(p)fly(p[0],p[1],v.k*2.2,420,v.oy,v.ox);return}lastTap=now;tapT=setTimeout(()=>tap(px,py),pick?0:230);return}
 if(moved<99&&Math.hypot(...vel)>2.5){let[a,b]=vel;const go=()=>{a*=.93;b*=.93;const s=degPx();v.lon=wrap(v.lon-a*s/Math.max(.3,Math.cos(v.lat/57.3)));v.lat=clampLat(v.lat+b*s);touch();if(Math.hypot(a,b)>.4)anim=requestAnimationFrame(go)};anim=requestAnimationFrame(go)}};
cv.onpointerup=cv.onpointercancel=up;
cv.addEventListener('wheel',e=>{e.preventDefault();cancelAnimationFrame(anim);zoomAt(v.k*Math.exp(-e.deltaY*.0016),e.clientX,e.clientY)},{passive:false});
cv.onkeydown=e=>{const s=degPx()*60,k=e.key;if(k==='ArrowLeft')v.lon=wrap(v.lon-s);else if(k==='ArrowRight')v.lon=wrap(v.lon+s);else if(k==='ArrowUp')v.lat=clampLat(v.lat+s);else if(k==='ArrowDown')v.lat=clampLat(v.lat-s);else if(k==='+'||k==='=')v.k=clampK(v.k*1.4);else if(k==='-')v.k=clampK(v.k/1.4);else if(k==='Enter'){tap(W/2,H/2-8);return}else return;e.preventDefault();touch()};
let pick=false;
function tap(px,py){if(pick||film)return;const h=[...pinsDrawn].reverse().find(p=>S.set.mode==='mine'&&!(friend&&v.k<8)&&Math.hypot(p.x-px,p.cy-py)<p.r+9);if(h){if(h.p.length>1&&v.k<60&&h.p.some(p=>km(p,h.p[0])>1.5)){const c=d3.geoCentroid({type:'MultiPoint',coordinates:h.p.map(p=>[p.lon,p.lat])}),far=Math.max(...h.p.map(p=>d3.geoDistance(c,[p.lon,p.lat])));fly(c[0],c[1],Math.min(120,Math.max(v.k*1.7,W*.3/(R*far))),800)}else onPins(h.p);return}
 const k=[...marks].reverse().find(m=>Math.abs(m.x-px)<m.size*.42&&py<m.y+8&&py>m.y-m.size*Math.min(1,m.l.h*.95));if(k){onMark(k.l);return}
 if(street&&v.k>300){const p=Street.poi(px,py);if(p?.name)onPoi(p);return}
 const c=countryAt(at(px,py));if(c)onCountry(c)}
const isDark=()=>S.set.theme?S.set.theme==='dark':document.documentElement.dataset.theme?document.documentElement.dataset.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches;
// World map made of dots, for the widget. Two transparent layers: all land, and visited (or wanted) countries.
let dotC;function dots(cols=74){if(dotC)return dotC;const w=cols*8,fc={type:'FeatureCollection',features:lo.filter(f=>f.id!=='AQ').map(f=>f.f)},p=d3.geoNaturalEarth1().rotate([-11,0]).fitWidth(w,fc),b=d3.geoPath(p).bounds(fc),h=Math.ceil(b[1][1]-b[0][1]);p.translate([p.translate()[0]-b[0][0],p.translate()[1]-b[0][1]]);
 const c=document.createElement('canvas');c.width=w;c.height=h;const y=c.getContext('2d',{willReadFrequently:true}),g=d3.geoPath(p,y),ids=lo.filter(f=>f.id!=='AQ');ids.forEach((f,i)=>{y.fillStyle=`rgb(${(i>>4)*16+8},${(i&15)*16+8},255)`;y.beginPath();g(f.f);y.fill()});
 const px=y.getImageData(0,0,w,h).data,out=[],has=new Set;for(let r=0;r*8+4<h;r++)for(let q=0;q<cols;q++){const o=((r*8+4)*w+q*8+4)*4;if(px[o+3]<250||px[o+2]<250||px[o]%16!==8||px[o+1]%16!==8)continue;const f=ids[(px[o]>>4)*16+(px[o+1]>>4)];if(f){out.push([q,r,f.id]);has.add(f.id)}}
 // countries smaller than one dot get the nearest one
 for(const k in DB.c)if(!has.has(k)&&k!=='AQ'){const d=DB.c[k],a=p(ids.find(f=>f.id===k)?.lab||[d.ll[1],d.ll[0]]);if(a)out.push([Math.floor(a[0]/8),Math.floor(a[1]/8),k])}
 return dotC={cols,rows:Math.ceil(h/8),out}}
function mini(w,layer,col){const d=dots(),k=w/d.cols,c=document.createElement('canvas');c.width=w;c.height=Math.ceil(d.rows*k);const y=c.getContext('2d'),s=allStatus(),big={};y.fillStyle=col;for(const[q,r,id]of d.out)if(s[id]==='b')big[q+','+r]=1;
 for(const[q,r,id]of d.out){const on=big[q+','+r];if(layer==='land'?on:!on)continue;y.beginPath();y.arc((q+.5)*k,(r+.5)*k,k*(on?.46:.3),0,7);y.fill()}return c}
// Outline of one country, shown when there is no photo of it
function shape(c,w,h){const f=(hi||lo).find(f=>f.id===c);if(!f)return'';const a=f.lab,p=d3.geoMercator().rotate([-a[0],0]);let best=f.f.geometry.coordinates.filter(pg=>d3.geoDistance(d3.geoCentroid({type:'Polygon',coordinates:pg}),a)<Math.max(.12,f.ang*1.4));if(!best.length)best=f.f.geometry.coordinates;const g={type:'MultiPolygon',coordinates:best};p.fitExtent([[w*.12,h*.1],[w*.84,h*.66]],g);const o=d3.geoPath(p).digits(1)(g)||'';return o.includes('NaN')?'':o}
return{v,draw,get street(){return street},fly,cities,loadHi,loadWater,loadRoads,extras(){LM.load().then(()=>{layout();draw()}).catch(()=>{})},mini,isDark,readCss,countryAt,whereIs,
 init(o){({onCountry,onPins,onPress,onMark,onPoi}=o);Street.onchange=()=>{layout();draw();if(goal&&Street.ok){const g=goal;goal=null;if(d3.geoDistance([v.lon,v.lat],[g.lon,g.lat])<.02)fly(g.lon,g.lat,g.k,900,g.oy,g.ox)}};document.addEventListener('visibilitychange',draw);lo=prep(GEO_LO);tiny=tinyList();addEventListener('resize',size);size();readCss();new MutationObserver(readCss).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});matchMedia('(prefers-color-scheme:dark)').addEventListener('change',readCss);document.fonts?.ready.then(()=>{layout();draw()})},
 refresh(){layout();draw()},set pick(b){pick=b},shape,dots,set friend(f){friend=f;draw()},get friend(){return friend},set film(f){film=f;draw()},get film(){return film},set focus(c){focus=c;draw()},center:()=>at(W/2+v.ox,H/2-8+v.oy)||[v.lon,v.lat],
 country(c,oy,ox){const f=(hi||lo).find(f=>f.id===c),d=DB.c[c];if(!f)return fly(d.ll[1],d.ll[0],26,1100,oy,ox);const r=Math.max(.012,f.ang*.75);return fly(f.lab[0],f.lab[1],Math.min(40,Math.max(1.15,W*.34/(R*r))),1100,oy,ox)},R:()=>R}
})();
const cityName=c=>(lang==='ru'?c[1]:lang==='uk'?c[2]:c[0])||c[0];
