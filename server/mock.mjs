// Stand-in for the Supabase server, for tests on this computer only: same SQL, minimal sign-in.
import http from'http';import crypto from'crypto';import{database,as}from'./test.mjs';
const db=await database(),tok=new Map,ref=new Map,J=(r,s,o)=>{r.writeHead(s,{'content-type':'application/json','access-control-allow-origin':'*','access-control-allow-headers':'*'});r.end(o===undefined?'':JSON.stringify(o))};
const ses=u=>{const a=crypto.randomUUID(),r=crypto.randomUUID();tok.set(a,u);ref.set(r,u);return{access_token:a,refresh_token:r,expires_in:3600,user:{id:u}}};
http.createServer(async(q,r)=>{if(q.method==='OPTIONS')return J(r,200,{});let s='';for await(const c of q)s+=c;const b=s?JSON.parse(s):{},u=tok.get((q.headers.authorization||'').slice(7)),p=q.url;
 try{if(p==='/kill'){tok.clear();return J(r,200,{})}if(p==='/wipe'){await db.exec('delete from public.vault');return J(r,200,{})}if(p==='/killall'){tok.clear();ref.clear();return J(r,200,{})}
  if(p.startsWith('/auth/v1/signup')){if((await db.query('select 1 from auth.users where email=$1',[b.email])).rows.length)return J(r,422,{error_code:'user_already_exists'});return J(r,200,ses((await db.query('insert into auth.users(email,pass) values($1,$2) returning id',[b.email,b.password])).rows[0].id))}
  if(p.includes('grant_type=password')){const x=(await db.query('select id from auth.users where email=$1 and pass=$2',[b.email,b.password])).rows[0];return x?J(r,200,ses(x.id)):J(r,400,{error_code:'invalid_credentials'})}
  if(p.includes('grant_type=refresh_token')){const x=ref.get(b.refresh_token);ref.delete(b.refresh_token);return x?J(r,200,ses(x)):J(r,400,{error_code:'refresh_token_not_found'})}
  if(p.startsWith('/auth/v1/logout')){tok.delete((q.headers.authorization||'').slice(7));return J(r,204)}
  const f=p.match(/^\/rest\/v1\/rpc\/(\w+)$/);if(f){if(!u)return J(r,401,{code:'PGRST301'});const k=Object.keys(b);
   const v=(await as(db,u,`select public.${f[1]}(${k.map((x,i)=>`${x}=>$${i+1}`)}) r`,k.map(x=>b[x])))[0]?.r;return J(r,200,typeof v==='bigint'?Number(v):v??null)}J(r,404,{})}catch(e){console.log('ERR',p,e.message);J(r,400,{code:e.code,message:e.message})}}).listen(8127);
