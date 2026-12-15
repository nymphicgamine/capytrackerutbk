-- ============================================================================
-- CAPYTRACKER — Development Phase 3/5 Launch Migration
-- Includes:
--   1. Strict Unique Username (`profiles.username`) + 7-Day Cooldown Trigger
--   2. Admin Allowlist (`admin_emails` + `is_capy_admin()`)
--   3. Issue / Feedback Inbox (`user_feedback`) & Privacy-Safe Telemetry (`app_events`)
-- Run once in Supabase Dashboard -> SQL Editor -> New Query.
-- ============================================================================

-- 1. ADD USERNAME & COOLDOWN COLUMNS TO PROFILES
alter table public.profiles
  add column if not exists username text;

alter table public.profiles
  add column if not exists username_updated_at timestamptz;

-- Backfill existing profiles with collision-safe, valid [a-z0-9_]{3,24} usernames
do $$
declare
  rec record;
  base_slug text;
  candidate text;
  short_id text;
begin
  for rec in
    select id, username, preferred_study_name, display_name
    from public.profiles
    where username is null
       or username !~ '^[a-z0-9_]{3,24}$'
  loop
    short_id := lower(substr(replace(rec.id::text, '-', ''), 1, 5));
    base_slug := lower(
      regexp_replace(
        coalesce(
          nullif(trim(rec.username), ''),
          nullif(trim(rec.preferred_study_name), ''),
          nullif(trim(rec.display_name), ''),
          'capy'
        ),
        '[^a-zA-Z0-9_]+',
        '_',
        'g'
      )
    );
    base_slug := trim(both '_' from base_slug);
    if char_length(base_slug) < 3
       or base_slug in ('admin', 'administrator', 'root', 'system', 'capytracker', 'support', 'moderator', 'null', 'undefined')
    then
      base_slug := 'capy_' || short_id;
    end if;
    candidate := substr(base_slug, 1, 24);

    if exists (
      select 1
      from public.profiles p2
      where p2.id <> rec.id
        and lower(p2.username) = lower(candidate)
    ) then
      candidate := substr(base_slug, 1, 18) || '_' || short_id;
    end if;

    update public.profiles
    set username = candidate,
        display_name = candidate
    where id = rec.id;
  end loop;
end;
$$;

alter table public.profiles
  alter column username set not null;

alter table public.profiles
  drop constraint if exists profiles_username_format_chk;

alter table public.profiles
  add constraint profiles_username_format_chk
  check (username ~ '^[a-z0-9_]{3,24}$');

create unique index if not exists idx_profiles_username_lower
  on public.profiles (lower(username));

-- 2. DATABASE-LEVEL 7-DAY COOLDOWN & ANTI-SPOOFING TRIGGER
create or replace function public.enforce_username_cooldown()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
declare
  short_id text := lower(substr(replace(new.id::text, '-', ''), 1, 6));
begin
  new.username := lower(trim(coalesce(new.username, '')));

  if tg_op = 'INSERT' then
    if new.username = '' or new.username !~ '^[a-z0-9_]{3,24}$' then
      new.username := 'capy_' || short_id;
    end if;
    if exists (select 1 from public.profiles p where lower(p.username) = new.username and p.id <> new.id) then
      new.username := substr(new.username, 1, 17) || '_' || short_id;
    end if;
    new.display_name := new.username;
    return new;
  end if;

  -- UPDATE: enforce 1 change every 7 days and block client timestamp tampering
  if new.username is distinct from old.username then
    if new.username !~ '^[a-z0-9_]{3,24}$' then
      raise exception 'Username wajib 3-24 karakter (huruf kecil a-z, angka 0-9, atau underscore _).';
    end if;
    if new.username in ('admin', 'administrator', 'root', 'system', 'capytracker', 'support', 'moderator', 'null', 'undefined') then
      raise exception 'Username tersebut dicadangkan sistem.';
    end if;
    if old.username_updated_at is not null
       and now() < old.username_updated_at + interval '7 days'
    then
      raise exception 'Cooldown aktif: Username hanya dapat diubah 1 kali setiap 7 hari.';
    end if;

    new.username_updated_at := now();
    new.display_name := new.username;
    new.preferred_study_name := null;
  else
    -- Prevent direct PostgREST tampering with username_updated_at
    new.username_updated_at := old.username_updated_at;
  end if;

  return new;
end;
$$;

grant execute on function public.enforce_username_cooldown() to authenticated;

drop trigger if exists trg_profiles_username_cooldown on public.profiles;
create trigger trg_profiles_username_cooldown
  before insert or update on public.profiles
  for each row execute function public.enforce_username_cooldown();

-- Update handle_new_user() so fresh signups auto-populate unique username (cooldown unlocked for 1st setup)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  raw_seed text;
  clean_slug text;
  short_id text := lower(substr(replace(new.id::text, '-', ''), 1, 6));
begin
  raw_seed := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'username'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    split_part(coalesce(new.email, 'capy'), '@', 1),
    'capy'
  );
  clean_slug := trim(both '_' from lower(regexp_replace(raw_seed, '[^a-zA-Z0-9_]+', '_', 'g')));
  if char_length(clean_slug) < 3
     or clean_slug in ('admin', 'administrator', 'root', 'system', 'capytracker', 'support', 'moderator', 'null', 'undefined')
  then
    clean_slug := 'capy_' || short_id;
  end if;
  clean_slug := substr(clean_slug, 1, 24);

  if exists (select 1 from public.profiles p where lower(p.username) = clean_slug) then
    clean_slug := substr(clean_slug, 1, 17) || '_' || short_id;
  end if;

  insert into public.profiles (
    id,
    username,
    username_updated_at,
    display_name,
    target_exam,
    daily_study_target_mins,
    preferred_subjects,
    onboarding_completed
  )
  values (
    new.id,
    clean_slug,
    null,
    clean_slug,
    'UTBK/SNBT',
    60,
    '{}',
    false
  )
  on conflict (id) do nothing;

  insert into public.user_progression (user_id, level, xp, coins, streak)
  values (new.id, 1, 0, 0, 0)
  on conflict (user_id) do nothing;

  insert into public.capybara_state (user_id, capybara_name, mood, energy, room_theme)
  values (new.id, 'Mochi', 'cozy', 100, 'warm_burrow')
  on conflict (user_id) do nothing;

  return new;
end;
$$;

-- Sync get_accepted_friends() to return single unique username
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
    coalesce(nullif(trim(p.username), ''), p.display_name) as display_name,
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

-- 3. ADMIN ALLOWLIST & RLS GUARD (/admin)
create table if not exists public.admin_emails (
  email text primary key,
  created_at timestamptz not null default now()
);

alter table public.admin_emails enable row level security;

create or replace function public.is_capy_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_emails
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

grant execute on function public.is_capy_admin() to authenticated;

-- 4. ISSUE & FEEDBACK INBOX (user_feedback)
create table if not exists public.user_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in ('bug', 'fitur', 'ui', 'lainnya')),
  message text not null check (char_length(message) between 5 and 1000),
  context_route text,
  context_theme text,
  status text not null default 'open' check (status in ('open', 'reviewed', 'resolved')),
  created_at timestamptz not null default now()
);

create index if not exists idx_user_feedback_user_created
  on public.user_feedback (user_id, created_at desc);
create index if not exists idx_user_feedback_status_created
  on public.user_feedback (status, created_at desc);

alter table public.user_feedback enable row level security;
grant select, insert, update on table public.user_feedback to authenticated;

drop policy if exists "user_feedback_insert_own" on public.user_feedback;
create policy "user_feedback_insert_own"
  on public.user_feedback for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "user_feedback_select_own_or_admin" on public.user_feedback;
create policy "user_feedback_select_own_or_admin"
  on public.user_feedback for select to authenticated
  using (user_id = (select auth.uid()) or public.is_capy_admin());

drop policy if exists "user_feedback_admin_update" on public.user_feedback;
create policy "user_feedback_admin_update"
  on public.user_feedback for update to authenticated
  using (public.is_capy_admin())
  with check (public.is_capy_admin());

-- 5. PRIVACY-SAFE TELEMETRY & ERROR LOGS (app_events)
create table if not exists public.app_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null check (event_type in ('page_view', 'feature_use', 'client_error')),
  route text not null,
  feature_name text,
  detail text,
  created_at timestamptz not null default now()
);

create index if not exists idx_app_events_user_created
  on public.app_events (user_id, created_at desc);
create index if not exists idx_app_events_type_created
  on public.app_events (event_type, created_at desc);
create index if not exists idx_app_events_route
  on public.app_events (route);

alter table public.app_events enable row level security;
grant select, insert, delete on table public.app_events to authenticated;

drop policy if exists "app_events_insert_own" on public.app_events;
create policy "app_events_insert_own"
  on public.app_events for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "app_events_select_own_or_admin" on public.app_events;
create policy "app_events_select_own_or_admin"
  on public.app_events for select to authenticated
  using (user_id = (select auth.uid()) or public.is_capy_admin());

drop policy if exists "app_events_delete_own" on public.app_events;
create policy "app_events_delete_own"
  on public.app_events for delete to authenticated
  using (user_id = (select auth.uid()));

-- 6. CABIN CHAT AUTO-RESET EVERY 2 DAYS (48 HOURS)
-- shortcut: trigger purges old rows on new inserts (plus 48h query filter on read), upgrade to pg_cron if exact background deletion is needed
create or replace function public.purge_old_cabin_messages()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.cabin_messages
  where created_at < now() - interval '2 days';
  return null;
end;
$$;

do $$
begin
  if to_regclass('public.cabin_messages') is not null then
    alter table public.cabin_messages
      add column if not exists reactions jsonb not null default '{}'::jsonb;

    grant delete on table public.cabin_messages to authenticated;

    drop policy if exists "cabin_messages_delete_own_or_admin" on public.cabin_messages;
    create policy "cabin_messages_delete_own_or_admin"
      on public.cabin_messages for delete to authenticated
      using (sender_id = (select auth.uid()) or public.is_capy_admin());

    drop trigger if exists trg_purge_old_cabin_messages on public.cabin_messages;
    create trigger trg_purge_old_cabin_messages
      after insert on public.cabin_messages
      for each statement execute function public.purge_old_cabin_messages();
  end if;

  if to_regclass('public.private_messages') is not null then
    grant delete on table public.private_messages to authenticated;

    drop policy if exists "private_messages_delete_own" on public.private_messages;
    create policy "private_messages_delete_own"
      on public.private_messages for delete to authenticated
      using (sender_id = (select auth.uid()));
  end if;
end;
$$;

-- Safe RPC for WhatsApp-style reactions on Cabin Chat messages (only toggles caller's own uid)
create or replace function public.toggle_cabin_reaction(
  p_message_id uuid,
  p_reaction text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_id text := (select auth.uid())::text;
  cur_reactions jsonb;
  arr jsonb;
  next_arr jsonb;
  next_reactions jsonb;
begin
  if caller_id is null then
    raise exception 'Authentication required';
  end if;
  if p_reaction not in ('gas', 'api', 'suka', 'keren', 'wkwk') then
    raise exception 'Invalid reaction';
  end if;

  select coalesce(reactions, '{}'::jsonb)
    into cur_reactions
  from public.cabin_messages
  where id = p_message_id
  for update;

  if not found then
    return '{}'::jsonb;
  end if;

  arr := coalesce(cur_reactions -> p_reaction, '[]'::jsonb);

  if exists (select 1 from jsonb_array_elements_text(arr) v where v = caller_id) then
    select coalesce(jsonb_agg(v), '[]'::jsonb)
      into next_arr
    from jsonb_array_elements_text(arr) v
    where v <> caller_id;
  else
    next_arr := arr || to_jsonb(caller_id);
  end if;

  if jsonb_array_length(next_arr) = 0 then
    next_reactions := cur_reactions - p_reaction;
  else
    next_reactions := jsonb_set(cur_reactions, array[p_reaction], next_arr, true);
  end if;

  update public.cabin_messages
  set reactions = next_reactions
  where id = p_message_id;

  return next_reactions;
end;
$$;

revoke all on function public.toggle_cabin_reaction(uuid, text) from public, anon;
grant execute on function public.toggle_cabin_reaction(uuid, text) to authenticated;

-- Refresh PostgREST schema cache
notify pgrst, 'reload schema';
