// Tests the rules in schema.sql with a real Postgres engine in memory (npm i --no-save @electric-sql/pglite). Also exports it for mock.mjs.
import{PGlite}from'@electric-sql/pglite';import fs from'fs';
export async function database(){const db=new PGlite();await db.exec(`create role anon nologin;create role authenticated nologin;create schema auth;grant usage on schema auth to anon,authenticated;
create table auth.users(id uuid primary key default gen_random_uuid(),email text unique,pass text);
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.uid',true),'')::uuid$$;
alter default privileges in schema public grant all on tables to anon,authenticated;alter default privileges in schema public grant execute on functions to anon,authenticated;`);
 await db.exec(fs.readFileSync(new URL('schema.sql',import.meta.url),'utf8'));return db}
export const as=(db,uid,sql,p=[])=>db.transaction(async x=>{await x.query("select set_config('request.uid',$1,true)",[uid||'']);await x.exec('set local role '+(uid?'authenticated':'anon'));return(await x.query(sql,p)).rows});
if(process.argv[1]===new URL(import.meta.url).pathname){let n=0,bad=0;const ok=(l,v)=>{n++;if(!v){bad++;console.log('FAIL',l)}},fails=f=>f().then(()=>false,()=>true);
 const db=await database(),mk=async e=>(await db.query('insert into auth.users(email) values($1) returning id',[e+'@odisitikua.github.io'])).rows[0].id;
 const a=await mk('anna'),b=await mk('bohdan'),c=await mk('carol'),fr=async u=>(await as(db,u,'select public.friends_get() r'))[0].r,ask=async(u,k)=>(await as(db,u,'select public.friend_ask($1) r',[k]))[0].r;
 ok('foreign email refused',await fails(()=>db.query("insert into auth.users(email) values('x@gmail.com')")));ok('same nick refused',await fails(()=>mk('anna')));ok('bad nick',await fails(()=>mk('A b')));
 for(const t of['profiles','shared','friendships','blocks','vault','asks'])for(const u of[a,null]){ok('no read '+t,await fails(()=>as(db,u,'select * from public.'+t)));ok('no delete '+t,await fails(()=>as(db,u,'delete from public.'+t)))}
 for(const f of['vault_get()','friends_get()','account_delete()',"friend_ask('anna')","vault_put(0,'{}')"])ok('anon '+f,await fails(()=>as(db,null,'select public.'+f)));
 await as(db,a,"select public.share_put('Anna','{UA}','{UA,PL}','{JP}',null)");ok('bad country',await fails(()=>as(db,a,"select public.share_put('A','{}','{xx}','{}',null)")));
 ok('stranger sees nothing',(await fr(b)).friends.length===0);ok('none',await ask(a,'nobody')==='none');ok('self',await ask(a,'anna')==='self');ok('sent',await ask(b,' Anna ')==='sent');ok('twice',await ask(b,'anna')==='sent');
 let x=await fr(b);ok('pending gives no data',x.friends.length===0&&x.out[0].nick==='anna'&&!('been'in x.out[0])&&!('name'in x.out[0]));ok('incoming',(await fr(a)).in[0].nick==='bohdan');
 await as(db,b,'select public.friend_answer($1,true)',[a]);ok('asker cannot accept himself',(await fr(b)).friends.length===0);
 await as(db,c,'select public.friend_answer($1,true)',[b]);ok('third person cannot accept',(await fr(b)).friends.length===0);
 await as(db,a,'select public.friend_answer($1,true)',[b]);x=(await fr(b)).friends[0];ok('friend sees lists',x.been.join()==='UA,PL'&&x.places===null&&x.name==='Anna');ok('third person sees nothing',(await fr(c)).friends.length===0);
 const v=async(u,r,d)=>Number((await as(db,u,'select public.vault_put($1,$2) r',[r,d]))[0].r);ok('put',await v(a,0,'{"k":1}')===1);ok('second device must merge',await v(a,0,'{"k":2}')===0);ok('put 2',await v(a,1,'{"k":3}')===2);ok('old number',await v(a,1,'{"k":4}')===0);
 ok('own data',(await as(db,a,'select public.vault_get() r'))[0].r.data.k===3);ok('others get their own',(await as(db,b,'select public.vault_get() r'))[0].r.data===null);ok('too big',await fails(()=>v(b,0,JSON.stringify({k:'x'.repeat(1600000)}))));
 await as(db,a,'select public.friend_remove($1,true)',[b]);ok('removed',(await fr(b)).friends.length===0);ok('blocked asks, looks normal',await ask(b,'anna')==='sent');ok('blocked request not shown',(await fr(a)).in.length===0);ok('block list',(await fr(a)).blocked[0].nick==='bohdan');
 await as(db,a,'select public.unblock($1)',[b]);await ask(b,'anna');ok('mutual ask makes friends',await ask(a,'bohdan')==='friends');
 for(let i=0;i<45;i++)x=await ask(c,'nobody');ok('limit of requests',x==='many');
 await as(db,a,'select public.account_delete()');for(const t of['profiles','shared','vault'])ok('deleted '+t,(await db.query(`select 1 from public.${t} where id=$1`,[a])).rows.length===0);ok('friendship gone',(await fr(b)).friends.length===0);ok('others stay',(await db.query('select 1 from public.profiles')).rows.length===2);
 console.log(`${n-bad} of ${n} passed`);process.exit(bad?1:0)}
