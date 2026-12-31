-- Maptale online: accounts, friends, and one private copy of the data per person.
-- Run once in the SQL editor of a Supabase project (or let Claude apply it).
-- Nobody can read or write the tables directly. The app calls the functions below, and each one checks who is asking.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nick text not null unique check (nick ~ '^[a-z0-9_]{3,20}$'),
  name text not null default '' check (char_length(name) <= 40),
  created_at timestamptz not null default now()
);
-- What accepted friends may see. "places" is filled only while its owner has switched that on.
create table public.shared (
  id uuid primary key references public.profiles (id) on delete cascade,
  homes text[] not null default '{}' check (cardinality(homes) <= 3),
  been text[] not null default '{}' check (cardinality(been) <= 260),
  want text[] not null default '{}' check (cardinality(want) <= 260),
  places jsonb check (places is null or (jsonb_typeof(places) = 'array' and octet_length(places::text) <= 400000)),
  updated_at timestamptz not null default now()
);
create table public.friendships (
  a uuid not null references public.profiles (id) on delete cascade, -- asked
  b uuid not null references public.profiles (id) on delete cascade, -- was asked
  ok boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (a, b),
  check (a <> b)
);
create unique index friendships_pair on public.friendships (least(a, b), greatest(a, b));
create index friendships_b on public.friendships (b);
create table public.blocks (
  who uuid not null references public.profiles (id) on delete cascade,
  blocked uuid not null references public.profiles (id) on delete cascade,
  primary key (who, blocked)
);
create index blocks_blocked on public.blocks (blocked);
-- The private copy for the person's own devices
create table public.vault (
  id uuid primary key references public.profiles (id) on delete cascade,
  rev bigint not null default 1,
  data jsonb not null check (octet_length(data::text) <= 1500000),
  updated_at timestamptz not null default now()
);
-- Requests sent, to stop spam
create table public.asks (who uuid not null references public.profiles (id) on delete cascade, at timestamptz not null default now());
create index asks_who on public.asks (who, at);

alter table public.profiles enable row level security;
alter table public.shared enable row level security;
alter table public.friendships enable row level security;
alter table public.blocks enable row level security;
alter table public.vault enable row level security;
alter table public.asks enable row level security;
revoke all on public.profiles, public.shared, public.friendships, public.blocks, public.vault, public.asks from public, anon, authenticated;

-- Sign-in uses a nickname. Supabase needs an email, so the app sends nickname@odisitikua.github.io, which is never mailed.
create function public.new_account() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.email is null or new.email !~ '^[a-z0-9_]{3,20}@odisitikua\.github\.io$' then
    raise exception 'bad nickname';
  end if;
  insert into public.profiles (id, nick) values (new.id, split_part(new.email, '@', 1));
  insert into public.shared (id) values (new.id);
  return new;
end $$;
create trigger new_account after insert on auth.users for each row execute function public.new_account();

create function public.uid() returns uuid language plpgsql stable set search_path = '' as $$
declare u uuid := auth.uid();
begin
  if u is null then raise exception 'not signed in' using errcode = '42501'; end if;
  return u;
end $$;

create function public.vault_get() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce((select jsonb_build_object('rev', rev, 'data', data) from public.vault where id = public.uid()), jsonb_build_object('rev', 0, 'data', null))
$$;
-- Saves only if nobody saved in between: returns the new number, or 0 when the app must merge first.
create function public.vault_put(p_rev bigint, p_data jsonb) returns bigint language plpgsql security definer set search_path = '' as $$
declare u uuid := public.uid(); r bigint;
begin
  if p_rev = 0 then
    insert into public.vault (id, data) values (u, p_data) on conflict (id) do nothing returning rev into r;
  else
    update public.vault set data = p_data, rev = rev + 1, updated_at = now() where id = u and rev = p_rev returning rev into r;
  end if;
  return coalesce(r, 0);
end $$;

create function public.share_put(p_name text, p_homes text[], p_been text[], p_want text[], p_places jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := public.uid();
begin
  if exists (select 1 from unnest(p_homes || p_been || p_want) x where x is null or x !~ '^[A-Z]{2}$') then raise exception 'bad country'; end if;
  update public.profiles set name = left(btrim(coalesce(p_name, '')), 40) where id = u;
  update public.shared set homes = p_homes, been = p_been, want = p_want, places = p_places, updated_at = now() where id = u;
end $$;

create function public.friends_get() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := public.uid();
begin
  return jsonb_build_object(
    'friends', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'nick', p.nick, 'name', p.name, 'homes', s.homes, 'been', s.been, 'want', s.want, 'places', s.places, 'at', s.updated_at)), '[]'::jsonb)
      from public.friendships f join public.profiles p on p.id = case when f.a = u then f.b else f.a end join public.shared s on s.id = p.id where f.ok and u in (f.a, f.b)),
    'in', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'nick', p.nick, 'name', p.name) order by f.created_at desc), '[]'::jsonb)
      from public.friendships f join public.profiles p on p.id = f.a where f.b = u and not f.ok),
    'out', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'nick', p.nick) order by f.created_at desc), '[]'::jsonb)
      from public.friendships f join public.profiles p on p.id = f.b where f.a = u and not f.ok),
    'blocked', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'nick', p.nick)), '[]'::jsonb)
      from public.blocks b join public.profiles p on p.id = b.blocked where b.who = u));
end $$;

-- Answers: sent, friends, self, none, many
create function public.friend_ask(p_nick text) returns text language plpgsql security definer set search_path = '' as $$
declare u uuid := public.uid(); o uuid; f public.friendships;
begin
  perform pg_advisory_xact_lock(hashtextextended(u::text, 7));
  delete from public.asks where who = u and at < now() - interval '1 day';
  if (select count(*) from public.asks where who = u) >= 40 then return 'many'; end if;
  insert into public.asks (who) values (u);
  select id into o from public.profiles where nick = lower(btrim(p_nick));
  if o is null then return 'none'; end if;
  if o = u then return 'self'; end if;
  -- Someone who was blocked is told nothing about it
  if exists (select 1 from public.blocks where who = o and blocked = u) then return 'sent'; end if;
  delete from public.blocks where who = u and blocked = o;
  if (select count(*) from public.friendships where u in (a, b)) >= 500 then return 'many'; end if;
  select * into f from public.friendships where (a = u and b = o) or (a = o and b = u);
  if found then
    if f.ok then return 'friends'; end if;
    if f.a = u then return 'sent'; end if;
    update public.friendships set ok = true where a = o and b = u; -- both asked each other
    return 'friends';
  end if;
  insert into public.friendships (a, b) values (u, o) on conflict do nothing;
  return 'sent';
end $$;
create function public.friend_answer(p_who uuid, p_yes boolean) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := public.uid();
begin
  if p_yes then update public.friendships set ok = true where a = p_who and b = u;
  else delete from public.friendships where a = p_who and b = u and not ok; end if;
end $$;
create function public.friend_remove(p_who uuid, p_block boolean) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := public.uid();
begin
  delete from public.friendships where (a = u and b = p_who) or (a = p_who and b = u);
  if p_block and p_who <> u then insert into public.blocks (who, blocked) values (u, p_who) on conflict do nothing; end if;
end $$;
create function public.unblock(p_who uuid) returns void language sql security definer set search_path = '' as $$
  delete from public.blocks where who = public.uid() and blocked = p_who
$$;
-- Removes the account and, through "on delete cascade", everything that belongs to it
create function public.account_delete() returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from auth.users where id = public.uid();
end $$;

revoke execute on all functions in schema public from public, anon;
revoke execute on function public.new_account() from authenticated;
grant execute on function public.uid(), public.vault_get(), public.vault_put(bigint, jsonb), public.share_put(text, text[], text[], text[], jsonb), public.friends_get(), public.friend_ask(text), public.friend_answer(uuid, boolean), public.friend_remove(uuid, boolean), public.unblock(uuid), public.account_delete() to authenticated;
