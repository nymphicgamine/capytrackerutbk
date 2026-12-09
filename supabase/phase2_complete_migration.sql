-- ============================================================================
-- CAPYTRACKER — Phase 2 Complete Migration (Strict RLS + FK Indexes + Grants)
-- Tables: question_sources, generated_questions, user_submateri_progress,
--         study_plans, tryout_logs, cabin_messages, private_messages
-- Run in Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

grant usage on schema public to anon, authenticated;

-- 1. QUESTION_SOURCES (User-uploaded study materials gallery)
create table if not exists public.question_sources (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  subtest text not null,
  source_type text not null check (source_type in ('pdf', 'image', 'text', 'csv_json')),
  file_name text,
  raw_text text not null default '',
  question_count integer not null default 0 check (question_count >= 0),
  best_score integer check (best_score is null or best_score between 0 and 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.question_sources enable row level security;

create index if not exists idx_question_sources_user_created
  on public.question_sources (user_id, created_at desc);

grant select, insert, update, delete on table public.question_sources to authenticated;

drop policy if exists "Users view own question sources" on public.question_sources;
create policy "Users view own question sources"
  on public.question_sources for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users insert own question sources" on public.question_sources;
create policy "Users insert own question sources"
  on public.question_sources for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users update own question sources" on public.question_sources;
create policy "Users update own question sources"
  on public.question_sources for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete own question sources" on public.question_sources;
create policy "Users delete own question sources"
  on public.question_sources for delete to authenticated
  using ((select auth.uid()) = user_id);

drop trigger if exists trg_question_sources_updated_at on public.question_sources;
create trigger trg_question_sources_updated_at
  before update on public.question_sources
  for each row execute function public.set_updated_at();


-- 2. GENERATED_QUESTIONS (Questions grounded in a user's question_source)
create table if not exists public.generated_questions (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.question_sources(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  subtest text not null,
  prompt text not null,
  options jsonb not null,
  correct_index integer not null check (correct_index between 0 and 4),
  explanation text not null default '',
  created_at timestamptz not null default now()
);
alter table public.generated_questions enable row level security;

create index if not exists idx_generated_questions_source_id
  on public.generated_questions (source_id, created_at asc);
create index if not exists idx_generated_questions_user_id
  on public.generated_questions (user_id);

grant select, insert, update, delete on table public.generated_questions to authenticated;

drop policy if exists "Users view own generated questions" on public.generated_questions;
create policy "Users view own generated questions"
  on public.generated_questions for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users insert own generated questions" on public.generated_questions;
create policy "Users insert own generated questions"
  on public.generated_questions for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users update own generated questions" on public.generated_questions;
create policy "Users update own generated questions"
  on public.generated_questions for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete own generated questions" on public.generated_questions;
create policy "Users delete own generated questions"
  on public.generated_questions for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Link optional source_id on exam_attempts if exam_attempts exists
alter table if exists public.exam_attempts
  add column if not exists source_id uuid references public.question_sources(id) on delete set null;
create index if not exists idx_exam_attempts_source_id
  on public.exam_attempts (source_id);


-- 3. USER_SUBMATERI_PROGRESS (153-submateri mastery + 4-step detail modal data)
create table if not exists public.user_submateri_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  submateri_id text not null,
  playlist_id text not null,
  status text not null default 'belum' check (status in ('belum', 'bingung', 'cukup', 'paham')),
  custom_youtube_url text,
  practice_correct integer not null default 0 check (practice_correct >= 0),
  practice_total integer not null default 0 check (practice_total >= 0),
  next_review_date date,
  personal_note text not null default '',
  updated_at timestamptz not null default now(),
  constraint user_submateri_unique unique (user_id, submateri_id)
);
alter table public.user_submateri_progress enable row level security;

create index if not exists idx_user_submateri_user_playlist
  on public.user_submateri_progress (user_id, playlist_id);

grant select, insert, update, delete on table public.user_submateri_progress to authenticated;

drop policy if exists "Users view own submateri progress" on public.user_submateri_progress;
create policy "Users view own submateri progress"
  on public.user_submateri_progress for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users insert own submateri progress" on public.user_submateri_progress;
create policy "Users insert own submateri progress"
  on public.user_submateri_progress for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users update own submateri progress" on public.user_submateri_progress;
create policy "Users update own submateri progress"
  on public.user_submateri_progress for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete own submateri progress" on public.user_submateri_progress;
create policy "Users delete own submateri progress"
  on public.user_submateri_progress for delete to authenticated
  using ((select auth.uid()) = user_id);

drop trigger if exists trg_user_submateri_updated_at on public.user_submateri_progress;
create trigger trg_user_submateri_updated_at
  before update on public.user_submateri_progress
  for each row execute function public.set_updated_at();


-- 4. STUDY_PLANS (7-day auto-generated schedule + light mode + NL feedback)
create table if not exists public.study_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  config jsonb not null default '{}'::jsonb,
  sessions jsonb not null default '[]'::jsonb,
  light_mode_date date,
  updated_at timestamptz not null default now()
);
alter table public.study_plans enable row level security;

grant select, insert, update, delete on table public.study_plans to authenticated;

drop policy if exists "Users view own study plan" on public.study_plans;
create policy "Users view own study plan"
  on public.study_plans for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users insert own study plan" on public.study_plans;
create policy "Users insert own study plan"
  on public.study_plans for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users update own study plan" on public.study_plans;
create policy "Users update own study plan"
  on public.study_plans for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete own study plan" on public.study_plans;
create policy "Users delete own study plan"
  on public.study_plans for delete to authenticated
  using ((select auth.uid()) = user_id);

drop trigger if exists trg_study_plans_updated_at on public.study_plans;
create trigger trg_study_plans_updated_at
  before update on public.study_plans
  for each row execute function public.set_updated_at();


-- 5. TRYOUT_LOGS (7-subtest UTBK score tracking & analytics)
create table if not exists public.tryout_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  taken_date date not null default current_date,
  pu integer not null default 0 check (pu between 0 and 1000),
  ppu integer not null default 0 check (ppu between 0 and 1000),
  pbm integer not null default 0 check (pbm between 0 and 1000),
  pk integer not null default 0 check (pk between 0 and 1000),
  lbi integer not null default 0 check (lbi between 0 and 1000),
  lbe integer not null default 0 check (lbe between 0 and 1000),
  pm integer not null default 0 check (pm between 0 and 1000),
  target_score integer not null default 700 check (target_score between 0 and 1000),
  average_score integer not null default 0 check (average_score between 0 and 1000),
  created_at timestamptz not null default now()
);
alter table public.tryout_logs enable row level security;

create index if not exists idx_tryout_logs_user_date
  on public.tryout_logs (user_id, taken_date asc, created_at asc);

grant select, insert, update, delete on table public.tryout_logs to authenticated;

drop policy if exists "Users view own tryout logs" on public.tryout_logs;
create policy "Users view own tryout logs"
  on public.tryout_logs for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users insert own tryout logs" on public.tryout_logs;
create policy "Users insert own tryout logs"
  on public.tryout_logs for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users update own tryout logs" on public.tryout_logs;
create policy "Users update own tryout logs"
  on public.tryout_logs for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete own tryout logs" on public.tryout_logs;
create policy "Users delete own tryout logs"
  on public.tryout_logs for delete to authenticated
  using ((select auth.uid()) = user_id);


-- 6. CABIN_MESSAGES (Persistent Cabin Chat history — own + accepted friends)
create table if not exists public.cabin_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  sender_name text not null default 'Capy Explorer',
  text text not null default '',
  attachment jsonb,
  created_at timestamptz not null default now()
);
alter table public.cabin_messages enable row level security;

create index if not exists idx_cabin_messages_sender_created
  on public.cabin_messages (sender_id, created_at desc);

grant select, insert, delete on table public.cabin_messages to authenticated;

drop policy if exists "Users view cabin messages from self or accepted friends" on public.cabin_messages;
create policy "Users view cabin messages from self or accepted friends"
  on public.cabin_messages for select to authenticated
  using (
    (select auth.uid()) = sender_id
    or exists (
      select 1 from public.friendships f
      where f.user_id = (select auth.uid())
        and f.friend_id = sender_id
        and f.status = 'accepted'
    )
  );

drop policy if exists "Users insert own cabin messages" on public.cabin_messages;
create policy "Users insert own cabin messages"
  on public.cabin_messages for insert to authenticated
  with check ((select auth.uid()) = sender_id);

drop policy if exists "Users delete own cabin messages" on public.cabin_messages;
create policy "Users delete own cabin messages"
  on public.cabin_messages for delete to authenticated
  using ((select auth.uid()) = sender_id);


-- 7. PRIVATE_MESSAGES (1-on-1 Private DMs with strict RLS + Attach Materi)
create table if not exists public.private_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  sender_name text not null default 'Study Buddy',
  text text not null default '',
  attachment jsonb,
  is_read boolean not null default false,
  created_at timestamptz not null default now(),
  constraint private_messages_no_self check (sender_id <> recipient_id)
);
alter table public.private_messages enable row level security;

create index if not exists idx_private_messages_sender_recipient
  on public.private_messages (sender_id, recipient_id, created_at asc);
create index if not exists idx_private_messages_recipient_sender
  on public.private_messages (recipient_id, sender_id, created_at asc);

grant select, insert, update, delete on table public.private_messages to authenticated;

drop policy if exists "Users view own private DMs" on public.private_messages;
create policy "Users view own private DMs"
  on public.private_messages for select to authenticated
  using ((select auth.uid()) = sender_id or (select auth.uid()) = recipient_id);

drop policy if exists "Users send private DMs to accepted friends" on public.private_messages;
create policy "Users send private DMs to accepted friends"
  on public.private_messages for insert to authenticated
  with check (
    (select auth.uid()) = sender_id
    and exists (
      select 1 from public.friendships f
      where f.user_id = (select auth.uid())
        and f.friend_id = recipient_id
        and f.status = 'accepted'
    )
  );

drop policy if exists "Recipients mark private DMs read" on public.private_messages;
create policy "Recipients mark private DMs read"
  on public.private_messages for update to authenticated
  using ((select auth.uid()) = recipient_id)
  with check ((select auth.uid()) = recipient_id);

drop policy if exists "Users delete own sent private DMs" on public.private_messages;
create policy "Users delete own sent private DMs"
  on public.private_messages for delete to authenticated
  using ((select auth.uid()) = sender_id);

notify pgrst, 'reload schema';
