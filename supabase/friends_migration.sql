-- ============================================================================
-- CAPYTRACKER — Friends & Online Presence Migration (Run in Supabase SQL Editor)
-- Adds profiles.friend_code, public.friendships (strict RLS + FK indexes),
-- public.add_friend_by_code RPC, and public.get_accepted_friends RPC.
-- ============================================================================

-- 1. ADD FRIEND_CODE TO PROFILES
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


-- 2. FRIENDSHIPS TABLE (Strict RLS with (select auth.uid()) + FK indexes)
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


-- 3. ADD_FRIEND_BY_CODE RPC (Validates auth.uid() inside SECURITY DEFINER)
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


-- 4. GET_ACCEPTED_FRIENDS RPC (Minimal friend info without loosening profiles RLS)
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

notify pgrst, 'reload schema';
