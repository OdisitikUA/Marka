// Maptale online: account, friends and the same data on every device. The app works without it; everything is kept on the device first.
// Server: Supabase, its rules are in server/schema.sql. The key below is the public one, it is meant to be in the app.
const ONLINE={url:'https://phfyrbhktlywnezadfwm.supabase.co',key:'sb_publishable_9NtoUvSlzVBV-hA2Gr7_nQ_cx4M9-ma'};
const Online=(()=>{
const DOM='@odisitikua.github.io'; // makes an address out of a nickname; nothing is ever mailed there
let o=null,box={in:[],out:[],blocked:[]},busy=null,again=false,timer=0,mute=false,err='',refreshing=null;
const avail=()=>!!ONLINE.url&&!window.claude,keep=()=>Store.put('online',o?JSON.parse(JSON.stringify(o)):null);
const fail=(c,s)=>Object.assign(new Error(c),{c,s});
async function http(path,body,tok){let r;const ac=new AbortController,tm=setTimeout(()=>ac.abort(),20000);try{r=await fetch(ONLINE.url+path,{method:'POST',signal:ac.signal,headers:{apikey:ONLINE.key,'content-type':'application/json',...(tok?{authorization:'Bearer '+tok}:{})},body:JSON.stringify(body)})}catch{throw fail('o_net')}finally{clearTimeout(tm)}
 const j=await r.json().catch(()=>null);if(r.ok)return j;const c=j?.error_code||j?.code||'';throw fail(r.status===429?'o_many':/already_exists|email_exists/.test(c)?'o_taken':/invalid_credentials/.test(c)?'o_bad':r.status===401||/refresh_token|session_not_found|user_not_found/.test(c)?'auth':'o_net',r.status)}
const take=(j,nick)=>{if(!j?.access_token)throw fail('o_net');o={...(o||{}),at:j.access_token,rt:j.refresh_token,exp:Date.now()+(j.expires_in||3600)*1000-60000,uid:j.user?.id||o?.uid,nick:nick||o?.nick}};
const renew=()=>refreshing??=http('/auth/v1/token?grant_type=refresh_token',{refresh_token:o.rt}).then(j=>{if(!o)throw fail('auth');take(j);return keep()}).finally(()=>refreshing=null);
async function rpc(f,a={}){if(!o)throw fail('auth');try{if(Date.now()>o.exp)await renew();try{return await http('/rest/v1/rpc/'+f,a,o.at)}catch(e){if(e.c!=='auth')throw e;await renew();return await http('/rest/v1/rpc/'+f,a,o.at)}}
 catch(e){if(e.c==='auth'&&o){o.lost=true;err='o_again';keep()}throw e}}
// --- three-way merge: what changed here since the last sync wins, everything else comes from the server
const slim=p=>{const q=cleanPlace(p);delete q.th;delete q.photos;return JSON.stringify(q)};
const snap=()=>({p:Object.fromEntries(S.places.filter(p=>!p.demo).map(p=>[p.id,slim(p)])),s:{...S.status},g:{name:S.set.name,homes:[...S.set.homes]}});
function three(L,B,R,both){const out={};for(const k of new Set([...Object.keys(L),...Object.keys(R)])){const l=L[k],b=B[k],r=R[k];const v=l===r?l:l===b?r:r===b?l:both&&b===undefined?both(l,r):l;if(v!==undefined)out[k]=v}return out}
const safe=d=>({p:Object.fromEntries(Object.entries(d?.p&&typeof d.p==='object'?d.p:{}).map(([,v])=>{try{const q=cleanPlace(JSON.parse(v));return isFinite(q.lat)&&isFinite(q.lon)?[q.id,slim(q)]:null}catch{return null}}).filter(Boolean)),s:Object.fromEntries(Object.entries(d?.s||{}).filter(([c,v])=>DB.c[c]&&(v==='b'||v==='w'))),g:{name:String(d?.g?.name||'').slice(0,40),homes:(Array.isArray(d?.g?.homes)?d.g.homes:[]).filter(c=>DB.pass.includes(c)).slice(0,3)}});
async function mix(remote){const L=snap(),first=!o.base,B=o.base||{p:{},s:{},g:{}},p=three(L.p,B.p,remote.p),s=three(L.s,B.s,remote.s,(a,b)=>a==='b'||b==='b'?'b':a),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),g={};
 for(const k of['name','homes'])g[k]=first?(L.g[k].length?L.g[k]:remote.g[k]):same(L.g[k],B.g[k])?remote.g[k]:L.g[k];
 const now={p,s,g};if(same(sortd(L),sortd(now)))return now;
 const old=new Map(S.places.map(q=>[q.id,q]));for(const q of S.places)if(!q.demo&&!(q.id in p))for(const f of q.photos||[])Store.delPhoto(f.id);
 S.places=[...S.places.filter(q=>q.demo),...Object.entries(p).map(([id,j])=>{const q=old.get(id);return q&&slim(q)===j?q:{...JSON.parse(j),photos:q?.photos||[],th:q?.th||''}})];
 S.status={...s};S.set.name=g.name;setHomes(g.homes);mute=true;try{await Store.save('places','status','set')}finally{mute=false}soft();return now}
const sortd=d=>({p:Object.entries(d.p).sort(),s:Object.entries(d.s).sort(),g:d.g});
// Redraws the screen unless the person is typing in it
const soft=()=>{const a=document.activeElement;if(stack.length||/INPUT|TEXTAREA|SELECT/.test(a?.tagName||'')){M.refresh();Native.sync()}else refresh()};
async function vault(){for(let i=0;i<4;i++){const r=await rpc('vault_get'),rem=safe(r.data);if(!o)return;if(!r.data)delete o.base; // no copy on the server: upload ours, never delete
 const now=await mix(rem);if(r.data&&JSON.stringify(sortd(now))===JSON.stringify(sortd(rem))){o.base=now;return}const n=+await rpc('vault_put',{p_rev:r.rev,p_data:now});if(!o)return;if(n){o.base=now;return}}}
function mine(){const st={...S.status},P=S.places.filter(p=>!p.demo);for(const p of P)if(p.c)st[p.c]=p.want?(st[p.c]||'w'):'b';const l=k=>Object.keys(st).filter(c=>DB.c[c]&&st[c]===k).sort();
 return{p_name:S.set.name.trim(),p_homes:S.set.homes,p_been:l('b'),p_want:l('w'),p_places:S.set.sharePl?P.slice(-1500).map(p=>({n:p.name.slice(0,120),a:+p.lat.toFixed(5),o:+p.lon.toFixed(5),k:p.cat,c:p.c,w:p.want?1:0})):null}}
const lists=l=>(Array.isArray(l)?l:[]).filter(c=>DB.c[c]);
async function people(){const r=await rpc('friends_get');if(!o)return;const was=JSON.stringify([S.friends,box]);box={in:r.in,out:r.out,blocked:r.blocked};
 const L=r.friends.map(f=>({id:'o'+f.id.replace(/-/g,''),u:f.id,on:1,nick:f.nick,n:f.name||f.nick,h:lists(f.homes).slice(0,3),b:lists(f.been),w:lists(f.want),at:+new Date(f.at),pl:Array.isArray(f.places)?f.places.filter(p=>isFinite(p.a)&&isFinite(p.o)).map((p,i)=>({id:'f'+i,name:String(p.n).slice(0,120),lat:+p.a,lon:+p.o,cat:CATS[p.k]?p.k:'city',c:DB.c[p.c]?p.c:'',want:!!p.w})):null}));
 S.friends=[...S.friends.filter(f=>!f.on),...L];if(JSON.stringify([S.friends,box])!==was){await Store.save('friends');if(M.friend?.on)M.friend=S.friends.find(f=>f.id===M.friend.id)||null;if(tab==='friends')soft()}}
async function run(){try{if(S.set.sync!==false)await vault();if(!o)return;const m=mine(),j=JSON.stringify(m);if(j!==o.share){await rpc('share_put',m);if(o)o.share=j}await people();if(!o)return;o.last=Date.now();err='';await keep()}catch(e){if(!e.c)console.error('online',e);if(err!=='o_again')err=e.c==='auth'?'o_again':e.c||'o_net'}finally{const s=$('#ostate');if(s)s.innerHTML=state()}}
function sync(){if(!avail()||!o||o.lost)return Promise.resolve();if(busy){again=true;return busy}return busy=run().finally(()=>{busy=null;if(again){again=false;later(500)}})}
const later=(ms=2500)=>{clearTimeout(timer);timer=setTimeout(sync,ms)};
const nickOf=s=>s.trim().toLowerCase().replace(/^@/,'');
async function enter(kind,nick,pass){nick=nickOf(nick);if(!/^[a-z0-9_]{3,20}$/.test(nick))throw fail(kind==='new'?'o_nickh':'o_bad');if(kind==='new'&&pass.length<8)throw fail('o_passh');
 const j=await http(kind==='new'?'/auth/v1/signup':'/auth/v1/token?grant_type=password',{email:nick+DOM,password:pass}),prev=o;if(prev&&prev.nick!==nick)o=null;take(j,nick);delete o.lost;err='';await keep();await sync()}
async function leave(){const tok=o?.at;o=null;box={in:[],out:[],blocked:[]};err='';S.friends=S.friends.filter(f=>!f.on);if(M.friend?.on)M.friend=null;await Store.save('friends');await keep();if(tok)http('/auth/v1/logout?scope=local',{},tok).catch(()=>{})}
// --- screens
const state=()=>err?`<span style="color:var(--bad)">${t(err)}</span>`:o?.last?t('o_last',{t:new Date(o.last).toLocaleTimeString(loc(),{hour:'2-digit',minute:'2-digit'})}):'…';
const note=()=>`<p class="note" style="margin:10px 2px 0">${t('o_what')}</p>`;
const card=()=>!avail()?'':!o||o.lost?`<section class="card on1"><h3>${ic('globe')}${t('o_title')}</h3><p style="margin:8px 0 14px">${t(o?'o_again':'o_intro')}</p><div class="two">${o?'':`<button class="btn" data-a="oform:new">${t('o_new')}</button>`}<button class="btn ${o?'':'soft'}" data-a="oform:in">${t('o_in')}</button></div></section>`
 :`<section class="card on1"><div class="row"><div class="grow"><h3>${esc(t('o_ok',{n:o.nick}))}</h3><p class="small mute" id="ostate" style="margin-top:4px">${state()}</p></div><button class="icon" data-a="osync" aria-label="${t('o_last',{t:''}).trim()}">${ic('refresh')}</button></div>
 <form class="row" data-f="ask" style="margin-top:12px;gap:8px"><input id="oask" class="grow" maxlength="21" placeholder="${t('o_ask')}" aria-label="${t('o_ask')}" autocomplete="off" autocapitalize="none" spellcheck="false"><button class="btn">${t('o_send')}</button></form>
 ${box.in.length?`<h3 class="lab" style="margin-top:16px">${t('o_inq')}</h3>${box.in.map(f=>`<div class="li"><span class="grow"><b>${esc(f.name||f.nick)}</b><span class="small mute">${esc(f.nick)}</span></span><button class="btn soft" data-a="oans:${f.id}:0">${t('o_no')}</button><button class="btn" data-a="oans:${f.id}:1">${t('o_yes')}</button></div>`).join('')}`:''}
 ${box.out.length?`<h3 class="lab" style="margin-top:16px">${t('o_wait')}</h3>${box.out.map(f=>`<div class="li"><b class="grow">${esc(f.nick)}</b><button class="mark" data-a="orm:${f.id}:0" aria-label="${t('cancel')}">${ic('x')}</button></div>`).join('')}`:''}</section>`;
const sw1=(k,on,l,h)=>`<div class="li" style="border:0"><span class="grow"><b>${t(l)}</b><span class="small mute">${t(h)}</span></span><button class="sw" role="switch" aria-checked="${on}" aria-label="${t(l)}" data-a="oset:${k}:${on?0:1}"><i></i></button></div>`;
const settings=()=>!avail()?'':`<h2 class="sec">${t('o_title')}</h2>${!o||o.lost?card():`<section class="card"><p><b>${esc(t('o_ok',{n:o.nick}))}</b></p>${sw1('sync',S.set.sync!==false,'o_sync','o_syncoff')}${sw1('sharePl',!!S.set.sharePl,'o_share','o_shareh')}${note()}
 ${box.blocked.length?`<h3 class="lab" style="margin-top:16px">${t('o_blocked')}</h3>${box.blocked.map(f=>`<div class="li"><b class="grow">${esc(f.nick)}</b><button class="btn soft" data-a="ounblock:${f.id}">${t('o_unblock')}</button></div>`).join('')}`:''}
 <div class="two" style="margin-top:14px"><button class="btn soft" data-a="oout">${t('o_out')}</button><button class="btn soft" data-a="odel">${t('o_del')}</button></div><p class="small" style="margin:14px 2px 0"><a href="${PRIV}" target="_blank" rel="noopener">${t('o_rules')}</a></p></section>`}`;
const PRIV='https://odisitikua.github.io/Marka/privacy.html';
function form(kind){const nw=kind==='new';sheet(()=>`<div class="shead"><h2>${t(nw?'o_new':'o_in')}</h2>${xbtn()}</div><form data-f="${kind}"><label class="f">${t('o_nick')}<input id="onick" name="username" maxlength="21" autocomplete="username" autocapitalize="none" spellcheck="false" value="${esc(o?.nick||'')}"></label>${nw?`<p class="note" style="margin:-6px 2px 14px">${t('o_nickh')}</p>`:''}<label class="f">${t('o_pass')}<input id="opass" name="password" type="password" maxlength="72" autocomplete="${nw?'new':'current'}-password"></label>${nw?`<p class="note" style="margin:-6px 2px 14px">${t('o_passh')}</p>`:''}<p id="oerr" role="alert" style="color:var(--bad);font-weight:600;margin:0 2px 10px"></p><button class="btn wide">${t(nw?'o_new':'o_in')}</button></form>${note()}${nw?`<p class="note" style="margin:10px 2px 0">${t('o_agree')} <a href="${PRIV}" target="_blank" rel="noopener">${t('o_rules')}</a></p>`:''}`,{after(){$('#onick').focus()}})}
document.addEventListener('submit',async e=>{const k=e.target.dataset.f;if(!k)return;e.preventDefault();const b=e.target.querySelector('button.btn');if(b.disabled)return;b.disabled=true;
 try{if(k==='ask'){const v=nickOf($('#oask').value);if(!v)return;const r=await rpc('friend_ask',{p_nick:v});toast(t({sent:'o_sent',friends:'f_ok',self:'o_self',none:'o_none',many:'o_many'}[r]||'o_net'));if(r==='sent'||r==='friends')$('#oask').value='';document.activeElement?.blur?.();await sync();soft()}
  else{await enter(k,$('#onick').value,$('#opass').value);closeSheet(true);refresh();toast(t('o_ok',{n:o.nick}))}}
 catch(x){const m=t(x.c==='auth'?'o_again':x.c||'o_net'),r=$('#oerr');if(!x.c)console.error(x);if(r&&k!=='ask')r.textContent=m;else toast(m)}finally{b.disabled=false}});
const act=(f,a)=>rpc(f,a).then(()=>sync()).then(()=>{refresh()}).catch(e=>toast(t(e.c==='auth'?'o_again':e.c||'o_net')));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)later(300)});addEventListener('online',()=>later(500));setInterval(()=>{if(!document.hidden&&tab==='friends')sync()},45000);
return{avail,card,settings,sync,later,get on(){return!!o&&!o.lost},
 async load(){if(!avail())return;o=await Store.get('online').catch(()=>null)||null;if(o)later(800)},
 changed(ks){if(o&&!mute&&ks.some(k=>k!=='friends'))later()},
 acts:{oform:form,osync:()=>sync(),oans:(id,y)=>act('friend_answer',{p_who:id,p_yes:y==='1'}),orm(id,b){closeSheet(true);act('friend_remove',{p_who:id,p_block:b==='1'})},ounblock:id=>act('unblock',{p_who:id}),
  async oset(k,v){S.set[k]=v==='1';await Store.save('set');if(k==='sync'&&o)delete o.base;refresh();sync()},
  oout(){leave().then(refresh)},odel(){sheet(()=>`<div class="shead"><h2>${t('o_del')}</h2>${xbtn()}</div><p style="margin:0 2px 16px">${t('o_delask')}</p><div class="two"><button class="btn soft" data-a="close">${t('cancel')}</button><button class="btn" data-a="odelok" style="background:#c0301b;color:#fff">${t('o_del')}</button></div>`)},
  odelok(){rpc('account_delete').then(leave).then(()=>{closeSheet(true);refresh();toast(t('deleted'))}).catch(e=>toast(t(e.c==='auth'?'o_again':e.c||'o_net')))}}}
})();
