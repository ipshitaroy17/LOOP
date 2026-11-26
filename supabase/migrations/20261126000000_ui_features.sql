-- ============================================================================
-- LOOP — UI Features Schema Migration
-- Milestone: Day 10
-- Entities:
--   profiles.settings          (new column)
--   public.user_yarn           (Stash — yarn inventory)
--   public.user_hooks          (Stash — hook inventory)
--   public.project_counters    (row / stitch / repeat counters)
--   public.project_photos      (progress photo metadata)
--   storage bucket             (progress-photos, private)
--   user_projects index        (library status filter)
--
-- Safety Guarantees:
-- 1. Non-destructive: Does not alter or drop any existing columns/tables.
-- 2. Idempotent: All DDL uses CREATE IF NOT EXISTS / ADD COLUMN IF NOT EXISTS.
-- 3. Reuses the existing public.set_updated_at() trigger function.
-- 4. RLS enabled and policies named in the established project style.
-- 5. Grants match existing authenticated-only pattern for user tables.
--
-- IMPORTANT — progress photo orphan risk:
--   Deleting a project_photos row does NOT remove the stored file in the
--   progress-photos bucket. The application must delete the storage object
--   first (or in the same operation) before removing the metadata row to
--   avoid orphaned files in storage.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 2.1  profiles.settings
--      Holds per-user UI preferences. Covered by existing own-row policies.
--      Keys: stitch_terms ("US"|"UK"), units ("mm"|"inches"),
--            left_handed (boolean), privacy_level ("public"|"followers"|"private"),
--            notifications { email (boolean), push (boolean) },
--            text_size ("sm"|"md"|"lg")
-- ----------------------------------------------------------------------------
alter table public.profiles
  add column if not exists settings jsonb not null default '{}'::jsonb;

comment on column public.profiles.settings is
  'Per-user UI preferences. Expected keys: '
  'stitch_terms ("US"|"UK"), '
  'units ("mm"|"inches"), '
  'left_handed (boolean), '
  'privacy_level ("public"|"followers"|"private"), '
  'notifications {email: boolean, push: boolean}, '
  'text_size ("sm"|"md"|"lg").';

-- ----------------------------------------------------------------------------
-- 2.2  Stash tables
-- ----------------------------------------------------------------------------

-- public.user_yarn — yarn stash inventory
create table if not exists public.user_yarn (
  id         uuid        primary key default gen_random_uuid(),
  user_id    uuid        not null references auth.users(id) on delete cascade,
  name       text        not null,
  color      text,
  weight     text,
  yardage    integer     not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint user_yarn_name_length    check (char_length(name) between 1 and 80),
  constraint user_yarn_color_hex      check (color is null or color ~ '^#[0-9A-Fa-f]{6}$'),
  constraint user_yarn_weight_values  check (weight is null or weight in (
    'lace', 'fingering', 'sport', 'dk', 'worsted', 'aran', 'bulky', 'super_bulky'
  )),
  constraint user_yarn_yardage_nonneg check (yardage >= 0)
);

comment on table public.user_yarn is
  'Yarn stash inventory owned by a user. Each row represents one yarn entry.';
comment on column public.user_yarn.color is
  'Hex colour string in the form #RRGGBB (e.g. #F7C4D0), or null if unset.';
comment on column public.user_yarn.weight is
  'Standard yarn weight category: lace, fingering, sport, dk, worsted, aran, bulky, or super_bulky.';

create index if not exists idx_user_yarn_user_id on public.user_yarn(user_id);

drop trigger if exists set_user_yarn_updated_at on public.user_yarn;
create trigger set_user_yarn_updated_at
  before update on public.user_yarn
  for each row execute function public.set_updated_at();

-- public.user_hooks — hook size inventory
create table if not exists public.user_hooks (
  id         uuid        primary key default gen_random_uuid(),
  user_id    uuid        not null references auth.users(id) on delete cascade,
  size       text        not null,
  created_at timestamptz not null default now(),

  constraint user_hooks_size_length      check (char_length(size) between 1 and 20),
  constraint user_hooks_user_size_unique unique (user_id, size)
);

comment on table public.user_hooks is
  'Crochet hook sizes owned by a user. Uniqueness enforced per user per size label.';

create index if not exists idx_user_hooks_user_id on public.user_hooks(user_id);

-- ----------------------------------------------------------------------------
-- 2.3  Counters
-- ----------------------------------------------------------------------------
create table if not exists public.project_counters (
  id         uuid        primary key default gen_random_uuid(),
  user_id    uuid        not null references auth.users(id) on delete cascade,
  project_id uuid        not null references public.projects(id) on delete cascade,
  name       text        not null,
  value      integer     not null default 0,
  updated_at timestamptz not null default now(),

  constraint project_counters_name_values           check (name in ('rows', 'stitches', 'repeats')),
  constraint project_counters_value_nonneg          check (value >= 0),
  constraint project_counters_user_project_name_unique unique (user_id, project_id, name)
);

comment on table public.project_counters is
  'Row, stitch, and repeat counters for a user''s work on a specific project.';
comment on column public.project_counters.name is
  'Counter type: rows, stitches, or repeats.';

create index if not exists idx_project_counters_user_project
  on public.project_counters(user_id, project_id);

drop trigger if exists set_project_counters_updated_at on public.project_counters;
create trigger set_project_counters_updated_at
  before update on public.project_counters
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2.4  Progress photos
-- ----------------------------------------------------------------------------

-- Storage bucket (private — no public URL access).
-- ON CONFLICT DO NOTHING makes this safe to run more than once.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'progress-photos',
  'progress-photos',
  false,
  5242880,   -- 5 MB in bytes
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

-- Storage object policies (bucket-scoped via bucket_id + foldername check).
-- All four policies are TO authenticated only; anon has no access.

-- Authenticated users can SELECT their own objects (path starts with their uid)
drop policy if exists "Authenticated users can read own progress photos" on storage.objects;
create policy "Authenticated users can read own progress photos"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'progress-photos'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

-- Authenticated users can INSERT their own objects
drop policy if exists "Authenticated users can upload own progress photos" on storage.objects;
create policy "Authenticated users can upload own progress photos"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'progress-photos'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

-- Authenticated users can UPDATE (replace) their own objects
drop policy if exists "Authenticated users can update own progress photos" on storage.objects;
create policy "Authenticated users can update own progress photos"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'progress-photos'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  )
  with check (
    bucket_id = 'progress-photos'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

-- Authenticated users can DELETE their own objects
drop policy if exists "Authenticated users can delete own progress photos" on storage.objects;
create policy "Authenticated users can delete own progress photos"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'progress-photos'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

-- public.project_photos — metadata table mirroring storage objects.
-- WARNING: Deleting a row here does NOT remove the file from storage.
--          The application must delete the storage object separately.
create table if not exists public.project_photos (
  id           uuid        primary key default gen_random_uuid(),
  user_id      uuid        not null references auth.users(id) on delete cascade,
  project_id   uuid        not null references public.projects(id) on delete cascade,
  storage_path text        not null,
  caption      text,
  created_at   timestamptz not null default now(),

  constraint project_photos_path_owns_uid
    check (storage_path like (user_id::text || '/%')),
  constraint project_photos_caption_length
    check (caption is null or char_length(caption) <= 200)
);

comment on table public.project_photos is
  'Metadata for progress photos uploaded to the progress-photos storage bucket. '
  'Deleting a row does NOT remove the stored file; the app must delete both.';
comment on column public.project_photos.storage_path is
  'Object path inside the progress-photos bucket. Must begin with user_id::text || ''/'' '
  'to enforce ownership at both the table and storage layer.';
comment on column public.project_photos.caption is
  'Optional caption for the progress photo. Maximum 200 characters.';

create index if not exists idx_project_photos_user_project
  on public.project_photos(user_id, project_id);

-- ----------------------------------------------------------------------------
-- 2.5  Library index
--      Speeds up "My Library" page filtered by status (saved / in_progress / completed).
-- ----------------------------------------------------------------------------
create index if not exists idx_user_projects_user_status
  on public.user_projects(user_id, status);

-- ----------------------------------------------------------------------------
-- 2.6  Row Level Security for all new tables
-- ----------------------------------------------------------------------------

alter table public.user_yarn        enable row level security;
alter table public.user_hooks       enable row level security;
alter table public.project_counters enable row level security;
alter table public.project_photos   enable row level security;

-- ---- user_yarn ----

drop policy if exists "Users can read own user_yarn" on public.user_yarn;
create policy "Users can read own user_yarn"
  on public.user_yarn
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert own user_yarn" on public.user_yarn;
create policy "Users can insert own user_yarn"
  on public.user_yarn
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update own user_yarn" on public.user_yarn;
create policy "Users can update own user_yarn"
  on public.user_yarn
  for update
  to authenticated
  using  ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete own user_yarn" on public.user_yarn;
create policy "Users can delete own user_yarn"
  on public.user_yarn
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ---- user_hooks ----

drop policy if exists "Users can read own user_hooks" on public.user_hooks;
create policy "Users can read own user_hooks"
  on public.user_hooks
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert own user_hooks" on public.user_hooks;
create policy "Users can insert own user_hooks"
  on public.user_hooks
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update own user_hooks" on public.user_hooks;
create policy "Users can update own user_hooks"
  on public.user_hooks
  for update
  to authenticated
  using  ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete own user_hooks" on public.user_hooks;
create policy "Users can delete own user_hooks"
  on public.user_hooks
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ---- project_counters ----

drop policy if exists "Users can read own project_counters" on public.project_counters;
create policy "Users can read own project_counters"
  on public.project_counters
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert own project_counters" on public.project_counters;
create policy "Users can insert own project_counters"
  on public.project_counters
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update own project_counters" on public.project_counters;
create policy "Users can update own project_counters"
  on public.project_counters
  for update
  to authenticated
  using  ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete own project_counters" on public.project_counters;
create policy "Users can delete own project_counters"
  on public.project_counters
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ---- project_photos ----

drop policy if exists "Users can read own project_photos" on public.project_photos;
create policy "Users can read own project_photos"
  on public.project_photos
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert own project_photos" on public.project_photos;
create policy "Users can insert own project_photos"
  on public.project_photos
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update own project_photos" on public.project_photos;
create policy "Users can update own project_photos"
  on public.project_photos
  for update
  to authenticated
  using  ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete own project_photos" on public.project_photos;
create policy "Users can delete own project_photos"
  on public.project_photos
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ----------------------------------------------------------------------------
-- SQL Permissions & Grants
-- Revoke defaults, then grant authenticated-only access.
-- (Matches the pattern in 20261107000000_initial_schema.sql.)
-- ----------------------------------------------------------------------------
revoke all on public.user_yarn        from public, anon, authenticated;
revoke all on public.user_hooks       from public, anon, authenticated;
revoke all on public.project_counters from public, anon, authenticated;
revoke all on public.project_photos   from public, anon, authenticated;

grant select, insert, update, delete on public.user_yarn        to authenticated;
grant select, insert, update, delete on public.user_hooks       to authenticated;
grant select, insert, update, delete on public.project_counters to authenticated;
grant select, insert, update, delete on public.project_photos   to authenticated;
