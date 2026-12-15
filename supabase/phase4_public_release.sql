-- ============================================================================
-- CAPYTRACKER Development Phase 3/5: Public Launch Pillars (Feedback, Telemetry, Admin)
-- Superset migration with unique username + 7d cooldown: supabase/phase3_5_launch_migration.sql
-- ============================================================================

-- 1. Admin allowlist table (managed via SQL Editor; no client write access)
create table if not exists public.admin_emails (
  email text primary key,
  created_at timestamptz not null default now()
);

alter table public.admin_emails enable row level security;

-- Helper function checking authenticated JWT email against admin_emails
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

-- 2. Box Kritik & Saran (user_feedback)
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

-- 3. Privacy-safe Dual Analytics Events (app_events — no PII)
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

-- Refresh PostgREST schema cache
notify pgrst, 'reload schema';
