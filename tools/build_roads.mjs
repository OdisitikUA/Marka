// Roads, lakes and rivers from Natural Earth (public domain) -> www/data/geo_water.js and geo_roads.js
import fs from 'fs';import{createRequire}from'module';const require=createRequire(import.meta.url);const d3=require('d3-geo');
const rd=f=>JSON.parse(fs.readFileSync('tools/cache/'+f+'.json')).features;
// Douglas-Peucker in degrees, longitude shortened by latitude
function simp(p,e){const k=Math.cos(p[0][1]/57.3),keep=new Uint8Array(p.length);keep[0]=keep[p.length-1]=1;const st=[[0,p.length-1]];while(st.length){const[a,b]=st.pop();let m=0,mi=0;const ax=p[a][0]*k,ay=p[a][1],dx=p[b][0]*k-ax,dy=p[b][1]-ay,l=dx*dx+dy*dy;for(let i=a+1;i<b;i++){const x=p[i][0]*k-ax,y=p[i][1]-ay,t=l?Math.max(0,Math.min(1,(x*dx+y*dy)/l)):0,d=Math.hypot(x-t*dx,y-t*dy);if(d>m){m=d;mi=i}}if(m>e){keep[mi]=1;st.push([a,mi],[mi,b])}}return p.filter((_,i)=>keep[i])}
const lines=g=>!g?[]:g.type==='LineString'?[g.coordinates]:g.type==='MultiLineString'?g.coordinates:[];
// join pieces that share an end, so that short segments simplify well
function join(ls){const key=p=>p[0].toFixed(3)+','+p[1].toFixed(3),ends=new Map,used=new Set,out=[];ls.forEach((l,i)=>{for(const e of[l[0],l.at(-1)]){const k=key(e);(ends.get(k)||ends.set(k,[]).get(k)).push(i)}});
 const next=(p,i)=>{const a=ends.get(key(p));return a.length===2?a.find(j=>j!==i&&!used.has(j)):undefined};
 ls.forEach((l,i)=>{if(used.has(i))return;used.add(i);let c=[...l];for(const side of[1,0]){let last=i,n;while(c.length<400&&(n=next(side?c.at(-1):c[0],last))!==undefined){used.add(n);const e=side?c.at(-1):c[0],s=key(ls[n][0])===key(e)?ls[n]:[...ls[n]].reverse();c=side?c.concat(s.slice(1)):[...s].reverse().slice(0,-1).concat(c);last=n}}out.push(c)});return out}
const Q=500,pack=l=>{const o=[];let a=0,b=0;for(const p of l){const x=Math.round(p[0]*Q),y=Math.round(p[1]*Q);if(o.length&&x===a&&y===b)continue;o.push(x-a,y-b);a=x;b=y}return o.length>3?o:null};
const R=rd('ne_10m_roads').filter(f=>!/Ferry/.test(f.properties.type||'')&&f.properties.featurecla!=='Ferry');
const tier=s=>s<=4?0:s<=6?1:s<=8?2:-1,T=[[],[],[]];for(const f of R){const t=tier(f.properties.scalerank);if(t>=0)T[t].push(...lines(f.geometry).filter(l=>l.length>1))}
const out=T.map((ls,i)=>join(ls).map(l=>simp(l,[.02,.014,.012][i])).map(pack).filter(Boolean).filter(l=>i<2||l.length>6));
let s='// Roads: Natural Earth (public domain). Three levels, coordinates are differences in 1/500 of a degree\nwindow.ROADS='+JSON.stringify(out)+';\n';fs.writeFileSync('www/data/geo_roads.js',s);console.log('roads',s.length,out.map(t=>[t.length,t.reduce((a,b)=>a+b.length/2,0)]));
const riv=join(rd('ne_50m_rivers_lake_centerlines').filter(f=>f.properties.scalerank<=6).flatMap(f=>lines(f.geometry))).map(l=>pack(simp(l,.03))).filter(Boolean);
const lakes=rd('ne_50m_lakes').filter(f=>f.geometry&&d3.geoArea(f)*4.06e7>900).map(f=>{const P=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;return P.map(pg=>pg.map(r=>{const c=simp(r.slice(0,-1),.02);return c.length>2?[...c,c[0]].map(p=>[+p[0].toFixed(2),+p[1].toFixed(2)]):null}).filter(Boolean)).filter(p=>p.length)}).flat();
s='// Lakes and rivers: Natural Earth (public domain)\nwindow.WATER='+JSON.stringify({lakes,riv})+';\n';fs.writeFileSync('www/data/geo_water.js',s);console.log('water',s.length,lakes.length,riv.length);
