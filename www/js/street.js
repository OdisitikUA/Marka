// Streets, houses and small towns: OpenFreeMap vector tiles, drawn by MapLibre under the globe canvas.
// map.js moves it. Without internet (or in a preview that blocks it) the app keeps its own simple map.
const Street=(()=>{
const box=document.getElementById('street');let map=null,state='',ready=false,drawn=false,ctl=null,onChange=()=>{},last='';
const allowed=()=>!window.claude&&/^https?:$/.test(location.protocol)&&!/claude(usercontent)?\./.test(location.hostname);
const css=(f,m)=>new Promise((ok,no)=>{const e=document.createElement(m==='css'?'link':'script');if(m==='css'){e.rel='stylesheet';e.href=f}else e.src=f;e.onload=ok;e.onerror=no;document.head.append(e)});
// Colours of the street map for each map palette
function cols(){const d=M.isDark();if(mono())return d?{land:'#1c1c1c',town:'#232323',green:'#272b28',sand:'#2a2926',water:'#0c1114',river:'#0c1114',build:'#303030',bline:'#444',road:'#5a5a5a',big:'#8c8c8c',top:'#b8b8b8',edge:'#0f0f0f',rail:'#6b6b6b',path:'#4b4b4b',text:'#fff',halo:'#111',soft:'#b4b4b4',wt:'#8fa3ad',edge2:'#fff'}:{land:'#f8f8f8',town:'#efefef',green:'#e2e7e2',sand:'#efece5',water:'#cbd2d6',river:'#cbd2d6',build:'#dedede',bline:'#c6c6c6',road:'#ffffff',big:'#ffffff',top:'#5a5a5a',edge:'#b9b9b9',rail:'#a0a0a0',path:'#c2c2c2',text:'#0c0c0c',halo:'#fff',soft:'#565656',wt:'#5a6b75',edge2:'#0c0c0c'};
 const sea=pcol('sea'),land=pcol('land'),k=S.set.map;
 return d?{land,town:mix(land,'#000000',.12),green:mix(land,'#3f8a4c',.35),sand:mix(land,'#b08a4a',.25),water:sea,river:sea,build:mix(land,'#ffffff',.12),bline:mix(land,'#ffffff',.24),road:mix(land,'#ffffff',.36),big:mix(land,'#ffffff',.55),top:pcol('want'),edge:mix(land,'#000000',.45),rail:mix(land,'#ffffff',.4),path:mix(land,'#ffffff',.25),text:'#fff',halo:mix(land,'#000000',.6),soft:'#d5dcde',wt:'#b9d6e2',edge2:'#fff'}
 :{land,town:mix(land,'#8a8a8a',.09),green:k==='forest'?'#cfe6cd':'#d3e8c6',sand:'#f4e8c8',water:sea,river:sea,build:mix(land,'#7a6a58',.18),bline:mix(land,'#7a6a58',.36),road:'#ffffff',big:'#ffe9a6',top:'#f6b04a',edge:mix(land,'#6a5a48',.34),rail:'#a39a94',path:'#c9ae8c',text:'#1c1c1c',halo:'#fff',soft:'#565656',wt:'#1f5f80',edge2:'#2b2b2b'}}
function mix(a,b,k){const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),x=p(a),y=p(b);return'#'+x.map((v,i)=>Math.round(v+(y[i]-v)*k).toString(16).padStart(2,'0')).join('')}
const zw=(...a)=>['interpolate',['exponential',1.5],['zoom'],...a];
function style(){const c=cols(),n=['coalesce',['get','name:'+lang.split('-')[0]],...(lang==='uk'||lang==='ru'?[]:[['get','name:latin']]),['get','name']],R=['Noto Sans Regular'],B=['Noto Sans Bold'],
 ln=(id,cl,z,col,w,o={})=>({id,type:'line',source:'o','source-layer':'transportation',minzoom:z,filter:['all',['match',['get','class'],cl,true,false],['!=',['get','brunnel'],'tunnel'],...(o.f||[])],layout:{'line-cap':o.cap||'round','line-join':'round'},paint:{'line-color':col,'line-width':w,...(o.p||{})}}),
 road=(id,cl,z,col,w,ex)=>[ln(id+'0',cl,z,c.edge,zw(...w.map((v,i)=>i%2?v+ex:v))),ln(id+'1',cl,z,col,zw(...w))],
 tx=(id,sl,z,f,l,p,o={})=>({id,type:'symbol',source:'o','source-layer':sl,minzoom:z,...(o.max?{maxzoom:o.max}:{}),...(f?{filter:f}:{}),layout:{'text-field':n,'text-font':R,'text-size':12,'text-max-width':8,...l},paint:{'text-color':c.text,'text-halo-color':c.halo,'text-halo-width':1.5,...p}});
 const r1=[['minor',['minor'],12,c.road,[12,.6,14,2.4,16,8,18,22],1.4],['ter',['tertiary'],10,c.road,[10,.6,13,2.4,16,11,18,28],1.6],['sec',['secondary'],8,c.big,[8,.6,12,2.2,16,13,18,32],1.8],['pri',['primary'],7,c.big,[7,.7,12,2.8,16,15,18,36],2],['trunk',['trunk'],5,c.top,[5,.8,9,1.8,13,4.5,16,16,18,38],2],['mot',['motorway'],4,c.top,[4,.8,8,1.9,13,5.5,16,18,18,40],2]].map(a=>road(...a));
 return{version:8,glyphs:'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',sources:{o:{type:'vector',url:'https://tiles.openfreemap.org/planet'}},layers:[
 {id:'bg',type:'background',paint:{'background-color':c.land}},
 {id:'cover',type:'fill',source:'o','source-layer':'landcover',filter:['match',['get','class'],['wood','grass','farmland','wetland'],true,false],paint:{'fill-color':c.green,'fill-opacity':['match',['get','class'],'wood',.9,'grass',.7,'wetland',.5,.18],'fill-antialias':false}},
 {id:'ice',type:'fill',source:'o','source-layer':'landcover',filter:['match',['get','class'],['ice','sand','rock'],true,false],paint:{'fill-color':['match',['get','class'],'ice',M.isDark()?'#4a5257':'#ffffff',c.sand]}},
 {id:'town',type:'fill',source:'o','source-layer':'landuse',filter:['match',['get','class'],['residential','suburb','neighbourhood','commercial','industrial','retail'],true,false],paint:{'fill-color':c.town}},
 {id:'use',type:'fill',source:'o','source-layer':'landuse',minzoom:10,filter:['match',['get','class'],['cemetery','stadium','pitch','playground','zoo','theme_park'],true,false],paint:{'fill-color':c.green}},
 {id:'park',type:'fill',source:'o','source-layer':'park',minzoom:7,paint:{'fill-color':c.green,'fill-opacity':.55}},
 {id:'river',type:'line',source:'o','source-layer':'waterway',layout:{'line-cap':'round'},paint:{'line-color':c.river,'line-width':zw(5,.6,10,1.4,14,3,18,12)}},
 {id:'water',type:'fill',source:'o','source-layer':'water',filter:['!=',['get','brunnel'],'tunnel'],paint:{'fill-color':c.water}},
 {id:'aero',type:'line',source:'o','source-layer':'aeroway',minzoom:10,filter:['match',['get','class'],['runway','taxiway'],true,false],paint:{'line-color':c.build,'line-width':['interpolate',['exponential',1.5],['zoom'],10,['match',['get','class'],'runway',2,.6],16,['match',['get','class'],'runway',50,14]]}},
 {id:'house',type:'fill',source:'o','source-layer':'building',minzoom:13,paint:{'fill-color':c.build,'fill-outline-color':c.bline,'fill-opacity':['interpolate',['linear'],['zoom'],13,.3,14.5,1]}},
 ln('tun',['motorway','trunk','primary','secondary','tertiary','minor'],12,c.edge,zw(12,1,16,8,18,20),{cap:'butt'}),
 ln('path',['path','track'],14,c.path,zw(14,.8,18,3),{p:{'line-dasharray':[2,1.4]}}),ln('serv0',['service'],14,c.edge,zw(14,1.4,16,4.6,18,12)),ln('serv1',['service'],14,c.road,zw(14,.8,16,3.4,18,10)),
 ...r1.map(a=>a[0]),...r1.map(a=>a[1]),
 ln('rail',['rail','transit'],9,c.rail,zw(9,.6,14,1.6,18,4),{cap:'butt'}),ln('rail2',['rail','transit'],13,c.land,zw(13,.6,18,2.4),{cap:'butt',p:{'line-dasharray':[3,3]}}),
 {id:'region',type:'line',source:'o','source-layer':'boundary',minzoom:4,filter:['all',['==',['get','admin_level'],4],['!=',['get','maritime'],1]],paint:{'line-color':c.soft,'line-opacity':.6,'line-width':zw(4,.6,12,1.6),'line-dasharray':[3,2]}},
 {id:'land0',type:'line',source:'o','source-layer':'boundary',filter:['all',['==',['get','admin_level'],2],['!=',['get','maritime'],1],['!=',['get','disputed'],1]],layout:{'line-join':'round'},paint:{'line-color':c.halo,'line-width':zw(4,3.4,12,7)}},
 {id:'land1',type:'line',source:'o','source-layer':'boundary',filter:['all',['==',['get','admin_level'],2],['!=',['get','maritime'],1],['!=',['get','disputed'],1]],layout:{'line-join':'round'},paint:{'line-color':c.edge2,'line-width':zw(4,1.4,12,3)}},
 tx('wname','water_name',5,null,{'text-font':['Noto Sans Italic'],'text-size':12},{'text-color':c.wt,'text-halo-width':0}),
 {...tx('rivn','waterway',12,null,{'symbol-placement':'line','text-font':['Noto Sans Italic'],'text-size':11},{'text-color':c.wt})},
 tx('street','transportation_name',13,null,{'symbol-placement':'line','text-size':zw(13,10.5,18,14)},{'text-color':c.soft}),
 tx('num','housenumber',17.5,null,{'text-field':['get','housenumber'],'text-size':10},{'text-color':c.soft,'text-halo-width':1}),
 {id:'poid',type:'circle',source:'o','source-layer':'poi',minzoom:14.5,filter:['<=',['get','rank'],['step',['zoom'],6,15.5,14,16.5,40,17.5,999]],paint:{'circle-radius':3.4,'circle-color':c.text,'circle-stroke-color':c.halo,'circle-stroke-width':1.5}},
 tx('poi','poi',14.5,['<=',['get','rank'],['step',['zoom'],6,15.5,14,16.5,40,17.5,999]],{'text-size':11,'text-anchor':'top','text-offset':[0,.5],'text-optional':true},{}),
 tx('hood','place',11.5,['match',['get','class'],['suburb','quarter','neighbourhood','hamlet','isolated_dwelling'],true,false],{'text-size':11.5,'text-letter-spacing':.06},{'text-color':c.soft}),
 tx('vill','place',10,['==',['get','class'],'village'],{'text-size':zw(10,11,15,16)},{},{max:16}),
 tx('townn','place',7,['==',['get','class'],'town'],{'text-size':zw(7,11,14,19)},{},{max:16}),
 tx('city','place',3,['==',['get','class'],'city'],{'text-font':B,'text-size':zw(4,12,8,16,13,24)},{},{max:15})]}}
return{get ok(){return ready},get drawn(){return drawn},allowed,
 set onchange(f){onChange=f},
 load(){if(state||!allowed()||navigator.onLine===false)return;state='wait';ctl=setTimeout(()=>{},0);
  css('vendor/maplibre-gl.css','css').then(()=>css('vendor/maplibre-gl.js')).then(()=>{try{maplibregl.setRTLTextPlugin(new URL('vendor/rtl-text.js',location.href).href,true).catch(()=>{})}catch{}
   map=new maplibregl.Map({container:box,style:style(),interactive:false,attributionControl:false,fadeDuration:160,maxZoom:20,pixelRatio:Math.min(devicePixelRatio||1,2.5),center:[0,0],zoom:2,maxTileCacheSize:120});
   map.on('error',e=>{if(!ready&&!map.isSourceLoaded?.('o')){const s=e?.error?.status;if(s||/fetch|load|network/i.test(e?.error?.message||'')){state='';ready=false;try{map.remove()}catch{}map=null;box.innerHTML='';onChange()}}});
   map.on('sourcedata',e=>{if(!ready&&e.sourceId==='o'&&e.isSourceLoaded){ready=true;onChange()}});map.on('idle',()=>{if(ready&&!drawn&&box.dataset.on){drawn=true;onChange()}});
  }).catch(e=>{console.warn('street map',e);state='';map=null})},
 // called on every frame while streets are visible
 sync(c,z,now){if(!map)return;const k=c[0].toFixed(7)+c[1].toFixed(7)+z.toFixed(4)+now;if(k===last)return;last=k;map.jumpTo({center:c,zoom:z});if(now&&drawn)try{map.redraw()}catch{}},
 show(b){if(b)box.dataset.on=1;else{delete box.dataset.on;drawn=false}},opacity(o){box.style.opacity=o;box.style.visibility=o?'visible':'hidden'},
 restyle(){if(map)map.setStyle(style(),{diff:true})},resize(){last='';map?.resize()},
 // a named place under the finger
 poi(x,y){if(!map||!ready||map.getZoom()<14.5)return null;try{const f=map.queryRenderedFeatures([[x-16,y-12],[x+16,y+20]],{layers:['poid','poi']})[0];if(!f)return null;const p=f.properties;return{name:p['name:'+lang]||p['name:latin']||p.name||'',cl:p.class,ll:f.geometry.coordinates}}catch{return null}}}
})();
addEventListener('online',()=>Street.load());
