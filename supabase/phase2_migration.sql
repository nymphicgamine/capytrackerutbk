-- ============================================================================
-- CAPYTRACKER — Phase 2 Migration: Bank Materi, Friend Gifting & CBT Exams
-- Run in Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

-- 1. USER_MATERIALS (Personal progress, notes, bookmarks, saved friend gifts)
create table if not exists public.user_materials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_key text not null,
  subtest text not null,
  title text not null,
  summary text not null default '',
  youtube_url text,
  personal_note text not null default '',
  bookmarked boolean not null default false,
  completed boolean not null default false,
  completed_at timestamptz,
  source_friend_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_materials_unique_topic unique (user_id, topic_key)
);
alter table public.user_materials enable row level security;

create index if not exists idx_user_materials_user_subtest
  on public.user_materials (user_id, subtest);

grant select, insert, update, delete on table public.user_materials to authenticated;

drop policy if exists "Users view own materials" on public.user_materials;
create policy "Users view own materials"
  on public.user_materials for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users insert own materials" on public.user_materials;
create policy "Users insert own materials"
  on public.user_materials for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users update own materials" on public.user_materials;
create policy "Users update own materials"
  on public.user_materials for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete own materials" on public.user_materials;
create policy "Users delete own materials"
  on public.user_materials for delete
  to authenticated
  using ((select auth.uid()) = user_id);

drop trigger if exists trg_user_materials_updated_at on public.user_materials;
create trigger trg_user_materials_updated_at
  before update on public.user_materials
  for each row execute function public.set_updated_at();


-- 2. SHARED_MATERIALS (Friend-to-friend study material gifting)
create table if not exists public.shared_materials (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  sender_name text not null default 'Study Buddy',
  subtest text not null,
  title text not null,
  summary text not null default '',
  youtube_url text,
  sender_note text not null default '',
  is_read boolean not null default false,
  created_at timestamptz not null default now(),
  constraint shared_materials_no_self check (sender_id <> recipient_id)
);
alter table public.shared_materials enable row level security;

create index if not exists idx_shared_materials_recipient
  on public.shared_materials (recipient_id, is_read, created_at desc);
create index if not exists idx_shared_materials_sender
  on public.shared_materials (sender_id, created_at desc);

grant select, insert, update, delete on table public.shared_materials to authenticated;

drop policy if exists "Users view sent or received materials" on public.shared_materials;
create policy "Users view sent or received materials"
  on public.shared_materials for select
  to authenticated
  using ((select auth.uid()) = recipient_id or (select auth.uid()) = sender_id);

drop policy if exists "Users send materials to accepted friends" on public.shared_materials;
create policy "Users send materials to accepted friends"
  on public.shared_materials for insert
  to authenticated
  with check (
    (select auth.uid()) = sender_id
    and exists (
      select 1 from public.friendships f
      where f.user_id = (select auth.uid())
        and f.friend_id = recipient_id
        and f.status = 'accepted'
    )
  );

drop policy if exists "Recipients mark shared materials read" on public.shared_materials;
create policy "Recipients mark shared materials read"
  on public.shared_materials for update
  to authenticated
  using ((select auth.uid()) = recipient_id)
  with check ((select auth.uid()) = recipient_id);

drop policy if exists "Users delete own sent or received materials" on public.shared_materials;
create policy "Users delete own sent or received materials"
  on public.shared_materials for delete
  to authenticated
  using ((select auth.uid()) = recipient_id or (select auth.uid()) = sender_id);


-- 3. EXAM_ATTEMPTS (CBT Exam & Practice attempt history)
create table if not exists public.exam_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mode text not null check (mode in ('practice', 'cbt')),
  subtest text not null,
  total_questions integer not null check (total_questions > 0),
  correct_count integer not null check (correct_count >= 0),
  score integer not null check (score between 0 and 1000),
  duration_secs integer not null default 0 check (duration_secs >= 0),
  xp_earned integer not null default 0 check (xp_earned >= 0),
  coins_earned integer not null default 0 check (coins_earned >= 0),
  created_at timestamptz not null default now()
);
alter table public.exam_attempts enable row level security;

create index if not exists idx_exam_attempts_user_created
  on public.exam_attempts (user_id, created_at desc);

grant select, insert, update, delete on table public.exam_attempts to authenticated;

drop policy if exists "Users view own exam attempts" on public.exam_attempts;
create policy "Users view own exam attempts"
  on public.exam_attempts for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users insert own exam attempts" on public.exam_attempts;
create policy "Users insert own exam attempts"
  on public.exam_attempts for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete own exam attempts" on public.exam_attempts;
create policy "Users delete own exam attempts"
  on public.exam_attempts for delete
  to authenticated
  using ((select auth.uid()) = user_id);

notify pgrst, 'reload schema';
