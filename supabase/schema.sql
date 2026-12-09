-- ============================================================================
-- CAPYTRACKER — Phase 1 Complete Schema, Grants & Strict Row Level Security
-- Paste & Run this entire script in: Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

-- 0. SCHEMA USAGE PRIVILEGE
grant usage on schema public to anon, authenticated;

-- 1. PROFILES TABLE (Creates table or safely adds missing columns if profiles pre-existed)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Capy Explorer',
  preferred_study_name text,
  target_exam text not null default 'UTBK/SNBT',
  target_date date,
  daily_study_target_mins integer not null default 60 check (daily_study_target_mins between 5 and 720),
  preferred_subjects text[] not null default '{}',
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

alter table public.profiles add column if not exists display_name text not null default 'Capy Explorer';
alter table public.profiles add column if not exists preferred_study_name text;
alter table public.profiles add column if not exists target_exam text not null default 'UTBK/SNBT';
alter table public.profiles add column if not exists target_date date;
alter table public.profiles add column if not exists daily_study_target_mins integer not null default 60;
alter table public.profiles add column if not exists preferred_subjects text[] not null default '{}';
alter table public.profiles add column if not exists onboarding_completed boolean not null default false;
alter table public.profiles add column if not exists created_at timestamptz not null default now();
alter table public.profiles add column if not exists updated_at timestamptz not null default now();

grant select, insert, update, delete on table public.profiles to authenticated;

drop policy if exists "Users view own profile" on public.profiles;
create policy "Users view own profile"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Users insert own profile" on public.profiles;
create policy "Users insert own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "Users delete own profile" on public.profiles;
create policy "Users delete own profile"
  on public.profiles for delete
  to authenticated
  using (auth.uid() = id);


-- 2. USER_PROGRESSION TABLE (Clean personal stats: Level 1, 0 XP, 0 Coins, 0 Streak)
create table if not exists public.user_progression (
  user_id uuid primary key references auth.users(id) on delete cascade,
  level integer not null default 1 check (level >= 1),
  xp integer not null default 0 check (xp >= 0),
  coins integer not null default 0 check (coins >= 0),
  streak integer not null default 0 check (streak >= 0),
  last_study_date date,
  updated_at timestamptz not null default now()
);
alter table public.user_progression enable row level security;
grant select, insert, update, delete on table public.user_progression to authenticated;

drop policy if exists "Users view own progression" on public.user_progression;
create policy "Users view own progression"
  on public.user_progression for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users insert own progression" on public.user_progression;
create policy "Users insert own progression"
  on public.user_progression for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users update own progression" on public.user_progression;
create policy "Users update own progression"
  on public.user_progression for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users delete own progression" on public.user_progression;
create policy "Users delete own progression"
  on public.user_progression for delete
  to authenticated
  using (auth.uid() = user_id);


-- 3. CAPYBARA_STATE TABLE (Personal companion & burrow state)
create table if not exists public.capybara_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  capybara_name text not null default 'Mochi',
  mood text not null default 'cozy',
  energy integer not null default 100 check (energy between 0 and 100),
  equipped_accessory text,
  room_theme text not null default 'warm_burrow',
  updated_at timestamptz not null default now()
);
alter table public.capybara_state enable row level security;
grant select, insert, update, delete on table public.capybara_state to authenticated;

drop policy if exists "Users view own capybara state" on public.capybara_state;
create policy "Users view own capybara state"
  on public.capybara_state for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users insert own capybara state" on public.capybara_state;
create policy "Users insert own capybara state"
  on public.capybara_state for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users update own capybara state" on public.capybara_state;
create policy "Users update own capybara state"
  on public.capybara_state for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users delete own capybara state" on public.capybara_state;
create policy "Users delete own capybara state"
  on public.capybara_state for delete
  to authenticated
  using (auth.uid() = user_id);


-- 4. UPDATED_AT TIMESTAMP HELPER (Security Invoker)
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

grant execute on function public.set_updated_at() to authenticated;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_user_progression_updated_at on public.user_progression;
create trigger trg_user_progression_updated_at
  before update on public.user_progression
  for each row execute function public.set_updated_at();

drop trigger if exists trg_capybara_state_updated_at on public.capybara_state;
create trigger trg_capybara_state_updated_at
  before update on public.capybara_state
  for each row execute function public.set_updated_at();


-- 5. CLEAN FIRST-TIME REGISTRATION TRIGGER
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  initial_name text;
begin
  initial_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    split_part(coalesce(new.email, 'Capy Explorer'), '@', 1),
    'Capy Explorer'
  );

  insert into public.profiles (
    id,
    display_name,
    target_exam,
    daily_study_target_mins,
    preferred_subjects,
    onboarding_completed
  )
  values (
    new.id,
    initial_name,
    'UTBK/SNBT',
    60,
    '{}',
    false
  )
  on conflict (id) do nothing;

  insert into public.user_progression (
    user_id,
    level,
    xp,
    coins,
    streak
  )
  values (
    new.id,
    1,
    0,
    0,
    0
  )
  on conflict (user_id) do nothing;

  insert into public.capybara_state (
    user_id,
    capybara_name,
    mood,
    energy,
    room_theme
  )
  values (
    new.id,
    'Mochi',
    'cozy',
    100,
    'warm_burrow'
  )
  on conflict (user_id) do nothing;

  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'supabase_auth_admin') then
    grant execute on function public.handle_new_user() to supabase_auth_admin;
  end if;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 6. FRIENDS & ONLINE PRESENCE (friend_code, friendships, add_friend_by_code, get_accepted_friends)
create or replace function public.generate_friend_code()
returns text
language sql
volatile
security invoker
set search_path = ''
as $$
  select 'CAPY-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
$$;
grant execute on function public.generate_friend_code() to authenticated;

alter table public.profiles
  add column if not exists friend_code text default public.generate_friend_code();

alter table public.profiles
  add column if not exists is_invisible boolean not null default false;

update public.profiles
set friend_code = public.generate_friend_code()
where friend_code is null or trim(friend_code) = '';

alter table public.profiles
  alter column friend_code set not null;

create unique index if not exists idx_profiles_friend_code
  on public.profiles (friend_code);

create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  friend_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'accepted' check (status in ('pending', 'accepted', 'blocked')),
  created_at timestamptz not null default now(),
  constraint friendships_no_self check (user_id <> friend_id),
  constraint friendships_unique_pair unique (user_id, friend_id)
);
alter table public.friendships enable row level security;

create index if not exists idx_friendships_user_id
  on public.friendships (user_id, status);
create index if not exists idx_friendships_friend_id
  on public.friendships (friend_id, status);

grant select, insert, update, delete on table public.friendships to authenticated;

drop policy if exists "Users view own friendships" on public.friendships;
create policy "Users view own friendships"
  on public.friendships for select
  to authenticated
  using ((select auth.uid()) = user_id or (select auth.uid()) = friend_id);

drop policy if exists "Users insert own friendships" on public.friendships;
create policy "Users insert own friendships"
  on public.friendships for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users update own friendships" on public.friendships;
create policy "Users update own friendships"
  on public.friendships for update
  to authenticated
  using ((select auth.uid()) = user_id or (select auth.uid()) = friend_id)
  with check ((select auth.uid()) = user_id or (select auth.uid()) = friend_id);

drop policy if exists "Users delete own friendships" on public.friendships;
create policy "Users delete own friendships"
  on public.friendships for delete
  to authenticated
  using ((select auth.uid()) = user_id or (select auth.uid()) = friend_id);

create or replace function public.add_friend_by_code(target_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_id uuid := (select auth.uid());
  clean_code text := upper(trim(coalesce(target_code, '')));
  target_profile record;
  target_capy text;
  existing_count integer;
begin
  if caller_id is null then
    raise exception 'Authentication required';
  end if;

  if clean_code = '' then
    raise exception 'Enter a valid friend code';
  end if;

  select p.id, p.display_name, p.preferred_study_name
    into target_profile
  from public.profiles p
  where upper(p.friend_code) = clean_code
  limit 1;

  if target_profile.id is null then
    raise exception 'Friend code not found';
  end if;

  if target_profile.id = caller_id then
    raise exception 'You cannot add your own friend code';
  end if;

  select count(*)
    into existing_count
  from public.friendships f
  where f.user_id = caller_id
    and f.friend_id = target_profile.id
    and f.status = 'accepted';

  insert into public.friendships (user_id, friend_id, status)
  values
    (caller_id, target_profile.id, 'accepted'),
    (target_profile.id, caller_id, 'accepted')
  on conflict (user_id, friend_id)
  do update set status = 'accepted';

  select c.capybara_name
    into target_capy
  from public.capybara_state c
  where c.user_id = target_profile.id;

  return jsonb_build_object(
    'friend_id', target_profile.id,
    'display_name', coalesce(nullif(trim(target_profile.preferred_study_name), ''), target_profile.display_name),
    'capybara_name', coalesce(target_capy, 'Mochi'),
    'already_friends', existing_count > 0
  );
end;
$$;

revoke all on function public.add_friend_by_code(text) from public, anon;
grant execute on function public.add_friend_by_code(text) to authenticated;

create or replace function public.get_accepted_friends()
returns table (
  friend_id uuid,
  display_name text,
  capybara_name text,
  equipped_accessory text
)
language sql
security definer
set search_path = ''
as $$
  select
    f.friend_id,
    coalesce(nullif(trim(p.preferred_study_name), ''), p.display_name) as display_name,
    coalesce(c.capybara_name, 'Mochi') as capybara_name,
    c.equipped_accessory
  from public.friendships f
  join public.profiles p on p.id = f.friend_id
  left join public.capybara_state c on c.user_id = f.friend_id
  where f.user_id = (select auth.uid())
    and f.status = 'accepted'
  order by f.created_at desc;
$$;

revoke all on function public.get_accepted_friends() from public, anon;
grant execute on function public.get_accepted_friends() to authenticated;

-- 7. RELOAD POSTGREST SCHEMA CACHE IMMEDIATELY
notify pgrst, 'reload schema';
