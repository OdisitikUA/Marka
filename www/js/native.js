// Bridge to the Android part (MarkaPlugin.java). On the web every call is a no-op.
// The app opened as its own website (GitHub Pages), for example from the iPhone home screen
const WEB=!(window.Capacitor&&window.Capacitor.isNativePlatform?.())&&!window.claude&&/\.github\.io$|^localhost$|^127\./.test(location.hostname);
if(WEB&&'serviceWorker'in navigator)addEventListener('load',()=>{const sw=navigator.serviceWorker,old=!!sw.controller;let fresh=false;
 // A new version is ready: show it at once, or when the app is put away if something is open or being typed
 const show=()=>{if(fresh&&(document.hidden||!stack.length&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||''))){fresh=false;X.flush().finally(()=>location.reload())}};
 if(old)sw.addEventListener('controllerchange',()=>{fresh=true;show()});document.addEventListener('visibilitychange',show);
 sw.register('sw.js').then(r=>document.addEventListener('visibilitychange',()=>{if(!document.hidden)r.update().catch(()=>{})})).catch(()=>{})});
// Share dialog where there is one (iPhone), otherwise an ordinary download
async function webSave(name,data){const f=new File([data],name,{type:'application/json'});if(navigator.canShare?.({files:[f]}))try{await navigator.share({files:[f]});return}catch(e){if(e.name==='AbortError')throw e}
 const a=document.createElement('a'),u=URL.createObjectURL(f);a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)}
const Native=(()=>{const C=window.Capacitor,on=!!(C&&C.isNativePlatform&&C.isNativePlatform()),android=on&&C.getPlatform()==='android';
const call=(m,o={})=>C.nativePromise('Marka',m,o);let timer;
const text=(c)=>{const d=DB.c[c],v=visa(c),r={c,n:cname(c),f:String.fromCodePoint(...[...c].map(l=>127397+l.charCodeAt())),s:allStatus()[c]||''};
 r.v=v?t('v_'+v.q)+(v.days?', '+t('upto',{n:cnt('n_day',v.days)}):''):'';
 const cu=d.cu[0],rate=cu&&conv(1,S.set.cur,cu);r.m=cu?(cu===S.set.cur||!rate?dn('currency',cu):money(1,S.set.cur)+' ≈ '+money(rate>20?Math.round(rate):rate,cu)):'';r.e=d.sim?t('sim')+': '+money(conv(d.sim,'USD'),S.set.cur):'';return r};
return{on,android,country:text,
 // Everything the widgets show, prepared in the chosen language.
 sync(){if(!android)return;clearTimeout(timer);timer=setTimeout(async()=>{try{const s=stats(),names=Object.keys(DB.c).filter(c=>DB.c[c].v).map(text).sort((a,b)=>a.n.localeCompare(b.n,loc()));
  const ph=[];for(const p of S.places.filter(p=>p.photos?.length&&!p.demo).slice(-12)){const b=await Store.photo(p.photos[0].id);if(!b)continue;const im=await createImageBitmap(b),k=Math.min(1,640/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*k;c.height=im.height*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);ph.push({id:p.id,t:p.name,s:[p.c?cname(p.c):'',p.date?fdate(p.date,{month:'long',year:'numeric'}):''].filter(Boolean).join(', '),d:c.toDataURL('image/jpeg',.8).split(',')[1]})}
  await call('sync',{data:JSON.stringify({countries:names,stats:{n:String(s.n),l:pl('n_country',s.n),p:s.pct+'% '+t('world'),pct:s.pct},ui:{find:t('find'),empty:t('w_nophoto')}}),map:M.mini(888,'land','#9b9b9b').toDataURL('image/png').split(',')[1],been:M.mini(888,'been','#000').toDataURL('image/png').split(',')[1],photos:JSON.stringify(ph)})}catch(e){console.error('widget sync',e)}},900)},
 pin:(kind,code='')=>call('pin',{kind,code}),share:(name,data)=>call('share',{name,data}),trackStart:(title,text,stop)=>call('trackStart',{title,text,stop}),trackStop:()=>call('trackStop'),trackPull:()=>call('trackPull'),shareText:text=>call('shareText',{text}),launch:()=>android?call('launch').catch(()=>({})):Promise.resolve({})}})();
