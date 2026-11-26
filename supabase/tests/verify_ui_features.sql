-- ============================================================================
-- LOOP — UI Features Read-Only Verification Script
-- Migration: 20261126000000_ui_features.sql
--
-- PURPOSE: Non-destructive inspection only. No data is changed.
--          Run this in the Supabase SQL Editor at any time to confirm that
--          the migration was applied correctly.
--
-- HOW TO RUN
--   1. Open Supabase Dashboard → SQL Editor → New query.
--   2. Paste this entire file and click Run.
--   3. Each section returns its own result set in the Results tab.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. New tables — confirm they exist and RLS is enabled
-- ----------------------------------------------------------------------------
select
  c.relname                                      as table_name,
  case when c.relrowsecurity then 'YES' else 'NO' end as rls_enabled,
  case when c.relforcerowsecurity then 'YES' else 'NO' end as rls_forced
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in ('user_yarn', 'user_hooks', 'project_counters', 'project_photos')
  and c.relkind = 'r'
order by c.relname;

-- ----------------------------------------------------------------------------
-- 2. Columns on new tables (names, types, defaults, nullable)
-- ----------------------------------------------------------------------------
select
  table_name,
  column_name,
  data_type,
  column_default,
  is_nullable
from information_schema.columns
where table_schema = 'public'
  and table_name in ('user_yarn', 'user_hooks', 'project_counters', 'project_photos')
order by table_name, ordinal_position;

-- ----------------------------------------------------------------------------
-- 3. profiles.settings column
-- ----------------------------------------------------------------------------
select
  column_name,
  data_type,
  column_default,
  is_nullable
from information_schema.columns
where table_schema = 'public'
  and table_name   = 'profiles'
  and column_name  = 'settings';

-- ----------------------------------------------------------------------------
-- 4. Check constraints on new tables
-- ----------------------------------------------------------------------------
select
  tc.table_name,
  tc.constraint_name,
  cc.check_clause
from information_schema.table_constraints tc
join information_schema.check_constraints cc
  on cc.constraint_name = tc.constraint_name
 and cc.constraint_schema = tc.table_schema
where tc.table_schema = 'public'
  and tc.table_name in ('user_yarn', 'user_hooks', 'project_counters', 'project_photos')
  and tc.constraint_type = 'CHECK'
order by tc.table_name, tc.constraint_name;

-- ----------------------------------------------------------------------------
-- 5. RLS policies on new public tables
-- ----------------------------------------------------------------------------
select
  schemaname,
  tablename,
  policyname,
  cmd        as operation,
  roles,
  qual       as using_expr,
  with_check as with_check_expr
from pg_policies
where schemaname = 'public'
  and tablename in ('user_yarn', 'user_hooks', 'project_counters', 'project_photos')
order by tablename, cmd;

-- ----------------------------------------------------------------------------
-- 6. progress-photos storage bucket settings
-- ----------------------------------------------------------------------------
select
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types,
  created_at
from storage.buckets
where id = 'progress-photos';

-- ----------------------------------------------------------------------------
-- 7. Storage object policies for progress-photos bucket
-- ----------------------------------------------------------------------------
select
  policyname,
  cmd        as operation,
  roles,
  qual       as using_expr,
  with_check as with_check_expr
from pg_policies
where schemaname = 'storage'
  and tablename  = 'objects'
  and policyname like '%progress photos%'
order by cmd;

-- ----------------------------------------------------------------------------
-- 8. Indexes added by the migration
-- ----------------------------------------------------------------------------
select
  indexname,
  tablename,
  indexdef
from pg_indexes
where schemaname = 'public'
  and indexname in (
    'idx_user_yarn_user_id',
    'idx_user_hooks_user_id',
    'idx_project_counters_user_project',
    'idx_project_photos_user_project',
    'idx_user_projects_user_status'
  )
order by tablename, indexname;
