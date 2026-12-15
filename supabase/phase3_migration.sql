-- ============================================================================
-- CAPYTRACKER — Phase 3 Migration (Habits, Vocabulary, Capybara Shop, Garden, Feynman)
-- Strict RLS + FK Indexes + Grants + PostgREST Schema Reload
-- Run in Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

grant usage on schema public to anon, authenticated;

-- 1. DAILY_HABIT_LOGS (Obat Fokus, English Breakfast, Balon Helium, Anak Tangga, Heatmap)
create table if not exists public.daily_habit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null default current_date,
  study_minutes integer not null default 0 check (study_minutes >= 0),
  obat_fokus_done boolean not null default false,
  english_breakfast_done boolean not null default false,
  balon_helium_done boolean not null default false,
  anak_tangga_stage integer not null default 0 check (anak_tangga_stage between 0 and 3),
  anak_tangga_done boolean not null default false,
  updated_at timestamptz not null default now(),
  constraint daily_habit_logs_user_date_unique unique (user_id, log_date)
);
alter table public.daily_habit_logs enable row level security;

create index if not exists idx_daily_habit_logs_user_date
  on public.daily_habit_logs (user_id, log_date desc);

grant select, insert, update, delete on table public.daily_habit_logs to authenticated;

drop policy if exists "Users view own habit logs" on public.daily_habit_logs;
create policy "Users view own habit logs"
  on public.daily_habit_logs for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users insert own habit logs" on public.daily_habit_logs;
create policy "Users insert own habit logs"
  on public.daily_habit_logs for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users update own habit logs" on public.daily_habit_logs;
create policy "Users update own habit logs"
  on public.daily_habit_logs for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete own habit logs" on public.daily_habit_logs;
create policy "Users delete own habit logs"
  on public.daily_habit_logs for delete to authenticated
  using ((select auth.uid()) = user_id);

drop trigger if exists trg_daily_habit_logs_updated_at on public.daily_habit_logs;
create trigger trg_daily_habit_logs_updated_at
  before update on public.daily_habit_logs
  for each row execute function public.set_updated_at();


-- 2. USER_VOCABULARY (English Breakfast personal LBE vocabulary bank)
create table if not exists public.user_vocabulary (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  word text not null,
  meaning text not null,
  example_note text not null default '',
  mastered boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.user_vocabulary enable row level security;

create index if not exists idx_user_vocabulary_user_created
  on public.user_vocabulary (user_id, created_at desc);

grant select, insert, update, delete on table public.user_vocabulary to authenticated;

drop policy if exists "Users view own vocabulary" on public.user_vocabulary;
create policy "Users view own vocabulary"
  on public.user_vocabulary for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users insert own vocabulary" on public.user_vocabulary;
create policy "Users insert own vocabulary"
  on public.user_vocabulary for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users update own vocabulary" on public.user_vocabulary;
create policy "Users update own vocabulary"
  on public.user_vocabulary for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete own vocabulary" on public.user_vocabulary;
create policy "Users delete own vocabulary"
  on public.user_vocabulary for delete to authenticated
  using ((select auth.uid()) = user_id);

drop trigger if exists trg_user_vocabulary_updated_at on public.user_vocabulary;
create trigger trg_user_vocabulary_updated_at
  before update on public.user_vocabulary
  for each row execute function public.set_updated_at();


-- 3. CAPYBARA_STATE EXTENSIONS (Fur Colors, Outfits, Unlocked Items, Growth Garden)
alter table public.capybara_state
  add column if not exists equipped_fur text not null default 'classic_chestnut';

alter table public.capybara_state
  add column if not exists equipped_outfit text;

alter table public.capybara_state
  add column if not exists unlocked_items text[] not null default array['fur:classic_chestnut', 'acc:yuzu'];

alter table public.capybara_state
  add column if not exists garden_plants jsonb not null default '[]'::jsonb;


-- 4. FEYNMAN_SESSIONS (Prof. Capy Socratic Feynman AI Tutor history & 1-5 stars)
create table if not exists public.feynman_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subtest text not null,
  topic text not null,
  messages jsonb not null default '[]'::jsonb,
  stars integer check (stars is null or stars between 1 and 5),
  summary_feedback text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.feynman_sessions enable row level security;

create index if not exists idx_feynman_sessions_user_updated
  on public.feynman_sessions (user_id, updated_at desc);

grant select, insert, update, delete on table public.feynman_sessions to authenticated;

drop policy if exists "Users view own feynman sessions" on public.feynman_sessions;
create policy "Users view own feynman sessions"
  on public.feynman_sessions for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users insert own feynman sessions" on public.feynman_sessions;
create policy "Users insert own feynman sessions"
  on public.feynman_sessions for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users update own feynman sessions" on public.feynman_sessions;
create policy "Users update own feynman sessions"
  on public.feynman_sessions for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete own feynman sessions" on public.feynman_sessions;
create policy "Users delete own feynman sessions"
  on public.feynman_sessions for delete to authenticated
  using ((select auth.uid()) = user_id);

drop trigger if exists trg_feynman_sessions_updated_at on public.feynman_sessions;
create trigger trg_feynman_sessions_updated_at
  before update on public.feynman_sessions
  for each row execute function public.set_updated_at();

notify pgrst, 'reload schema';
