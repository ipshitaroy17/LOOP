-- ============================================================================
-- LOOP — UI Features RLS & Constraint Verification
-- Milestone: Day 10  |  34 checks
--
-- Group U1  (8): user_yarn  — isolation, inserts, invalid values
-- Group U2  (5): user_hooks — isolation, inserts, duplicate key
-- Group U3  (7): project_counters — isolation, inserts, invalid values
-- Group U4  (9): project_photos — isolation, inserts, bad storage_path, caption
-- Group U5  (5): profiles.settings column, user_projects library index
--
-- HOW TO RUN
--   1. Open Supabase Dashboard → SQL Editor → New query.
--   2. Paste this entire file and click Run.
--   3. Results tab shows one row per check plus a SUMMARY row.
--
-- SUCCESS looks like:
--   check_id | description                                      | status
--   ---------|--------------------------------------------------|------------------
--   U1.1     | User A can insert own yarn                       | PASS
--   ...
--   SUMMARY  | All 34 checks passed                             | 34 / 34 PASSED
--
-- ON FAILURE:
--   The script raises an exception listing every failing check id and reason.
--   The SELECT below runs only when every check passes.
--
-- SAFETY & ISOLATION:
--   Every INSERT/UPDATE/DELETE runs inside one transaction that ends in ROLLBACK.
--   No test data is ever committed.
--
-- STORAGE POLICY TESTS:
--   The storage.objects policies created in 20261126000000_ui_features.sql
--   cannot be exercised from the SQL Editor because Supabase storage uses a
--   separate GoTrue/Storage API layer; storage.objects rows are not directly
--   insertable from SQL in the hosted environment. The storage policies are
--   therefore NOT tested here. Review them by reading the migration directly,
--   or via supabase/tests/verify_ui_features.sql (read-only inspection).
--   To test them in a local Docker setup, use the Supabase Storage client in
--   an integration test.
-- ============================================================================

create temp table if not exists rls_ui_results (
  check_id    text primary key,
  description text not null,
  status      text not null
);
truncate rls_ui_results;

-- ============================================================================
-- Everything from here to ROLLBACK is one atomic transaction.
-- ============================================================================
begin;

-- ---- Fixtures (session user bypasses RLS; all rolled back at end) -----------

insert into auth.users (id, email, raw_user_meta_data, role, aud)
values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid,
   'ui_user_a@loop.test', '{"display_name":"UI User A"}'::jsonb,
   'authenticated', 'authenticated'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid,
   'ui_user_b@loop.test', '{"display_name":"UI User B"}'::jsonb,
   'authenticated', 'authenticated')
on conflict (id) do nothing;

insert into public.profiles (id, display_name)
values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid, 'UI User A'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid, 'UI User B')
on conflict (id) do update set display_name = excluded.display_name;

insert into public.projects (id, slug, title, category, difficulty, published)
values
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid,
   'ui-test-project', 'UI Test Project', 'accessories', 'beginner', true)
on conflict (id) do nothing;

-- Seed User B's yarn and hooks so isolation checks have rows to probe
insert into public.user_yarn (id, user_id, name, weight, yardage)
values ('dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid,
        'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid,
        'User B Yarn', 'worsted', 200)
on conflict (id) do nothing;

insert into public.user_hooks (id, user_id, size)
values ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'::uuid,
        'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid,
        '5.0mm')
on conflict (id) do nothing;

insert into public.project_counters (id, user_id, project_id, name, value)
values ('ffffffff-ffff-4fff-8fff-ffffffffffff'::uuid,
        'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid,
        'cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid,
        'rows', 10)
on conflict (id) do nothing;

insert into public.project_photos (id, user_id, project_id, storage_path, caption)
values ('11111111-aaaa-4111-8aaa-111111111111'::uuid,
        'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid,
        'cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid,
        'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb/progress-1.jpg',
        'User B progress photo')
on conflict (id) do nothing;

-- ============================================================================
-- DO block: 34 checks accumulated in arrays, inserted after RESET ROLE.
--
-- Design rules (same as rls_verification.sql):
--   • Negative DML tests catch only insufficient_privilege / check_violation.
--     Our own RAISE EXCEPTION (sqlstate P0001) is never swallowed.
--   • Positive DML tests use WHEN OTHERS to record failure without aborting.
--   • If any checks fail, details go into one final RAISE EXCEPTION.
-- ============================================================================
do $$
declare
  user_a   uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  user_b   uuid := 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  proj_id  uuid := 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

  v_count   integer;
  v_rows    integer;
  v_caught  boolean;
  v_pass    boolean;
  v_detail  text;
  v_fails   text[]  := array[]::text[];

  r_ids     text[]  := array[]::text[];
  r_descs   text[]  := array[]::text[];
  r_stats   text[]  := array[]::text[];

  i         integer;

  procedure rec(id text, desc text, pass boolean, detail text) as $$
  begin
    r_ids   := array_append(r_ids,   id);
    r_descs := array_append(r_descs, desc);
    r_stats := array_append(r_stats, case when pass then 'PASS' else 'FAIL: ' || detail end);
    if not pass then
      v_fails := array_append(v_fails, (id || ': ' || detail)::text);
    end if;
  end;
  $$ language plpgsql;

begin

  -- ==========================================================================
  -- GROUP U1 — user_yarn (8 checks)
  -- ==========================================================================
  set local role authenticated;
  set local "request.jwt.claim.role" = 'authenticated';
  set local "request.jwt.claim.sub"  = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

  -- U1.1  User A can insert own yarn (valid row, new weight value)
  v_pass := false; v_detail := '';
  begin
    insert into public.user_yarn (user_id, name, color, weight, yardage)
    values (user_a, 'Sage Cotton', '#BDDBB6', 'fingering', 150);
    v_pass := true;
  exception when others then
    v_detail := sqlerrm;
  end;
  call rec('U1.1', 'User A can insert own yarn (fingering weight)', v_pass, v_detail);

  -- U1.2  User A can read own yarn
  v_pass := false; v_detail := '';
  select count(*) into v_count from public.user_yarn where user_id = user_a;
  if v_count >= 1 then v_pass := true;
  else v_detail := 'expected >= 1 row, got ' || v_count; end if;
  call rec('U1.2', 'User A can read own yarn', v_pass, v_detail);

  -- U1.3  User A cannot read User B yarn
  v_pass := false; v_detail := '';
  select count(*) into v_count from public.user_yarn where user_id = user_b;
  if v_count = 0 then v_pass := true;
  else v_detail := 'read ' || v_count || ' row(s) for User B'; end if;
  call rec('U1.3', 'User A cannot read User B yarn', v_pass, v_detail);

  -- U1.4  User A cannot update User B yarn
  v_pass := false; v_detail := '';
  update public.user_yarn set yardage = 999 where user_id = user_b;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then v_pass := true;
  else v_detail := 'updated ' || v_rows || ' row(s) for User B'; end if;
  call rec('U1.4', 'User A cannot update User B yarn', v_pass, v_detail);

  -- U1.5  User A cannot delete User B yarn
  v_pass := false; v_detail := '';
  delete from public.user_yarn where user_id = user_b;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then v_pass := true;
  else v_detail := 'deleted ' || v_rows || ' row(s) for User B'; end if;
  call rec('U1.5', 'User A cannot delete User B yarn', v_pass, v_detail);

  -- U1.6  Negative yardage rejected
  v_pass := false; v_detail := 'insert succeeded'; v_caught := false;
  begin
    insert into public.user_yarn (user_id, name, yardage) values (user_a, 'Bad Yarn', -1);
  exception
    when check_violation        then v_caught := true;
    when insufficient_privilege then v_caught := true;
  end;
  if v_caught then v_pass := true; v_detail := ''; end if;
  call rec('U1.6', 'Negative yardage rejected by check constraint', v_pass, v_detail);

  -- U1.7  Bad hex color rejected
  v_pass := false; v_detail := 'insert succeeded'; v_caught := false;
  begin
    insert into public.user_yarn (user_id, name, color, yardage)
    values (user_a, 'Bad Color', 'notahex', 50);
  exception
    when check_violation        then v_caught := true;
    when insufficient_privilege then v_caught := true;
  end;
  if v_caught then v_pass := true; v_detail := ''; end if;
  call rec('U1.7', 'Invalid hex color rejected by check constraint', v_pass, v_detail);

  -- U1.8  Anonymous gets nothing from user_yarn
  reset role;
  set local role anon;
  set local "request.jwt.claim.role" = 'anon';
  set local "request.jwt.claim.sub"  = '';
  v_pass := false; v_detail := ''; v_count := -1;
  begin
    select count(*) into v_count from public.user_yarn;
  exception when insufficient_privilege then v_count := 0;
  end;
  if v_count = 0 then v_pass := true;
  else v_detail := 'anon read ' || v_count || ' row(s)'; end if;
  call rec('U1.8', 'Anonymous cannot read user_yarn', v_pass, v_detail);

  -- ==========================================================================
  -- GROUP U2 — user_hooks (5 checks)
  -- ==========================================================================
  reset role;
  set local role authenticated;
  set local "request.jwt.claim.role" = 'authenticated';
  set local "request.jwt.claim.sub"  = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

  -- U2.1  User A can insert own hook
  v_pass := false; v_detail := '';
  begin
    insert into public.user_hooks (user_id, size) values (user_a, '4.5mm');
    v_pass := true;
  exception when others then v_detail := sqlerrm;
  end;
  call rec('U2.1', 'User A can insert own hook', v_pass, v_detail);

  -- U2.2  Duplicate hook size for same user is rejected
  v_pass := false; v_detail := 'insert succeeded'; v_caught := false;
  begin
    insert into public.user_hooks (user_id, size) values (user_a, '4.5mm');
  exception
    when unique_violation       then v_caught := true;
    when insufficient_privilege then v_caught := true;
  end;
  if v_caught then v_pass := true; v_detail := ''; end if;
  call rec('U2.2', 'Duplicate hook size for same user rejected', v_pass, v_detail);

  -- U2.3  User A cannot read User B hooks
  v_pass := false; v_detail := '';
  select count(*) into v_count from public.user_hooks where user_id = user_b;
  if v_count = 0 then v_pass := true;
  else v_detail := 'read ' || v_count || ' row(s) for User B'; end if;
  call rec('U2.3', 'User A cannot read User B hooks', v_pass, v_detail);

  -- U2.4  User A cannot delete User B hooks
  v_pass := false; v_detail := '';
  delete from public.user_hooks where user_id = user_b;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then v_pass := true;
  else v_detail := 'deleted ' || v_rows || ' row(s) for User B'; end if;
  call rec('U2.4', 'User A cannot delete User B hooks', v_pass, v_detail);

  -- U2.5  Anonymous cannot read user_hooks
  reset role;
  set local role anon;
  set local "request.jwt.claim.role" = 'anon';
  set local "request.jwt.claim.sub"  = '';
  v_pass := false; v_detail := ''; v_count := -1;
  begin
    select count(*) into v_count from public.user_hooks;
  exception when insufficient_privilege then v_count := 0;
  end;
  if v_count = 0 then v_pass := true;
  else v_detail := 'anon read ' || v_count || ' row(s)'; end if;
  call rec('U2.5', 'Anonymous cannot read user_hooks', v_pass, v_detail);

  -- ==========================================================================
  -- GROUP U3 — project_counters (7 checks)
  -- ==========================================================================
  reset role;
  set local role authenticated;
  set local "request.jwt.claim.role" = 'authenticated';
  set local "request.jwt.claim.sub"  = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

  -- U3.1  User A can insert own counter
  v_pass := false; v_detail := '';
  begin
    insert into public.project_counters (user_id, project_id, name, value)
    values (user_a, proj_id, 'rows', 5);
    v_pass := true;
  exception when others then v_detail := sqlerrm;
  end;
  call rec('U3.1', 'User A can insert own counter', v_pass, v_detail);

  -- U3.2  User A can update own counter
  v_pass := false; v_detail := '';
  begin
    update public.project_counters set value = 10
    where user_id = user_a and project_id = proj_id and name = 'rows';
    get diagnostics v_rows = row_count;
    if v_rows = 1 then v_pass := true;
    else v_detail := 'updated ' || v_rows || ' rows (expected 1)'; end if;
  exception when others then v_detail := sqlerrm;
  end;
  call rec('U3.2', 'User A can update own counter value', v_pass, v_detail);

  -- U3.3  User A cannot read User B counters
  v_pass := false; v_detail := '';
  select count(*) into v_count from public.project_counters where user_id = user_b;
  if v_count = 0 then v_pass := true;
  else v_detail := 'read ' || v_count || ' row(s) for User B'; end if;
  call rec('U3.3', 'User A cannot read User B counters', v_pass, v_detail);

  -- U3.4  User A cannot update User B counters
  v_pass := false; v_detail := '';
  update public.project_counters set value = 999 where user_id = user_b;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then v_pass := true;
  else v_detail := 'updated ' || v_rows || ' row(s) for User B'; end if;
  call rec('U3.4', 'User A cannot update User B counters', v_pass, v_detail);

  -- U3.5  User A cannot delete User B counters
  v_pass := false; v_detail := '';
  delete from public.project_counters where user_id = user_b;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then v_pass := true;
  else v_detail := 'deleted ' || v_rows || ' row(s) for User B'; end if;
  call rec('U3.5', 'User A cannot delete User B counters', v_pass, v_detail);

  -- U3.6  Invalid counter name rejected
  v_pass := false; v_detail := 'insert succeeded'; v_caught := false;
  begin
    insert into public.project_counters (user_id, project_id, name, value)
    values (user_a, proj_id, 'invalid_name', 0);
  exception
    when check_violation        then v_caught := true;
    when insufficient_privilege then v_caught := true;
  end;
  if v_caught then v_pass := true; v_detail := ''; end if;
  call rec('U3.6', 'Invalid counter name rejected by check constraint', v_pass, v_detail);

  -- U3.7  Anonymous cannot read project_counters
  reset role;
  set local role anon;
  set local "request.jwt.claim.role" = 'anon';
  set local "request.jwt.claim.sub"  = '';
  v_pass := false; v_detail := ''; v_count := -1;
  begin
    select count(*) into v_count from public.project_counters;
  exception when insufficient_privilege then v_count := 0;
  end;
  if v_count = 0 then v_pass := true;
  else v_detail := 'anon read ' || v_count || ' row(s)'; end if;
  call rec('U3.7', 'Anonymous cannot read project_counters', v_pass, v_detail);

  -- ==========================================================================
  -- GROUP U4 — project_photos (9 checks)
  -- ==========================================================================
  reset role;
  set local role authenticated;
  set local "request.jwt.claim.role" = 'authenticated';
  set local "request.jwt.claim.sub"  = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

  -- U4.1  User A can insert own photo with correct storage_path and caption
  v_pass := false; v_detail := '';
  begin
    insert into public.project_photos (user_id, project_id, storage_path, caption)
    values (user_a, proj_id,
            'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/my-photo.jpg',
            'First row done!');
    v_pass := true;
  exception when others then v_detail := sqlerrm;
  end;
  call rec('U4.1', 'User A can insert own project photo with caption', v_pass, v_detail);

  -- U4.2  storage_path with another user uid prefix is rejected
  v_pass := false; v_detail := 'insert succeeded'; v_caught := false;
  begin
    insert into public.project_photos (user_id, project_id, storage_path)
    values (user_a, proj_id,
            'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb/stolen-photo.jpg');
  exception
    when check_violation        then v_caught := true;
    when insufficient_privilege then v_caught := true;
  end;
  if v_caught then v_pass := true; v_detail := ''; end if;
  call rec('U4.2', 'storage_path with another user uid prefix rejected', v_pass, v_detail);

  -- U4.3  storage_path with no uid prefix is rejected
  v_pass := false; v_detail := 'insert succeeded'; v_caught := false;
  begin
    insert into public.project_photos (user_id, project_id, storage_path)
    values (user_a, proj_id, 'no-uid-prefix.jpg');
  exception
    when check_violation        then v_caught := true;
    when insufficient_privilege then v_caught := true;
  end;
  if v_caught then v_pass := true; v_detail := ''; end if;
  call rec('U4.3', 'storage_path without uid prefix rejected', v_pass, v_detail);

  -- U4.4  Caption over 200 chars is rejected
  v_pass := false; v_detail := 'insert succeeded'; v_caught := false;
  begin
    insert into public.project_photos (user_id, project_id, storage_path, caption)
    values (user_a, proj_id,
            'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/long-caption.jpg',
            repeat('x', 201));
  exception
    when check_violation        then v_caught := true;
    when insufficient_privilege then v_caught := true;
  end;
  if v_caught then v_pass := true; v_detail := ''; end if;
  call rec('U4.4', 'Caption over 200 chars rejected by check constraint', v_pass, v_detail);

  -- U4.5  Caption of exactly 200 chars is accepted
  v_pass := false; v_detail := '';
  begin
    insert into public.project_photos (user_id, project_id, storage_path, caption)
    values (user_a, proj_id,
            'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/exact-caption.jpg',
            repeat('a', 200));
    v_pass := true;
  exception when others then v_detail := sqlerrm;
  end;
  call rec('U4.5', 'Caption of exactly 200 chars accepted', v_pass, v_detail);

  -- U4.6  User A can read own photos
  v_pass := false; v_detail := '';
  select count(*) into v_count from public.project_photos where user_id = user_a;
  if v_count >= 1 then v_pass := true;
  else v_detail := 'expected >= 1 row, got ' || v_count; end if;
  call rec('U4.6', 'User A can read own project photos', v_pass, v_detail);

  -- U4.7  User A cannot read User B photos
  v_pass := false; v_detail := '';
  select count(*) into v_count from public.project_photos where user_id = user_b;
  if v_count = 0 then v_pass := true;
  else v_detail := 'read ' || v_count || ' row(s) for User B'; end if;
  call rec('U4.7', 'User A cannot read User B photos', v_pass, v_detail);

  -- U4.8  User A cannot delete User B photos
  v_pass := false; v_detail := '';
  delete from public.project_photos where user_id = user_b;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then v_pass := true;
  else v_detail := 'deleted ' || v_rows || ' row(s) for User B'; end if;
  call rec('U4.8', 'User A cannot delete User B photos', v_pass, v_detail);

  -- U4.9  Anonymous cannot read project_photos
  reset role;
  set local role anon;
  set local "request.jwt.claim.role" = 'anon';
  set local "request.jwt.claim.sub"  = '';
  v_pass := false; v_detail := ''; v_count := -1;
  begin
    select count(*) into v_count from public.project_photos;
  exception when insufficient_privilege then v_count := 0;
  end;
  if v_count = 0 then v_pass := true;
  else v_detail := 'anon read ' || v_count || ' row(s)'; end if;
  call rec('U4.9', 'Anonymous cannot read project_photos', v_pass, v_detail);

  -- ==========================================================================
  -- GROUP U5 — profiles.settings column + library index (5 checks)
  -- ==========================================================================
  reset role;
  set local role authenticated;
  set local "request.jwt.claim.role" = 'authenticated';
  set local "request.jwt.claim.sub"  = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

  -- U5.1  settings column exists and defaults to empty jsonb
  v_pass := false; v_detail := '';
  begin
    select count(*) into v_count
    from public.profiles
    where id = user_a and settings = '{}'::jsonb;
    if v_count = 1 then v_pass := true;
    else v_detail := 'settings not empty-jsonb default or column missing'; end if;
  exception when others then v_detail := sqlerrm;
  end;
  call rec('U5.1', 'profiles.settings column exists with empty-jsonb default', v_pass, v_detail);

  -- U5.2  User A can write stitch_terms to own settings
  v_pass := false; v_detail := '';
  begin
    update public.profiles
    set settings = '{"stitch_terms": "UK", "text_size": "lg"}'::jsonb
    where id = user_a;
    get diagnostics v_rows = row_count;
    if v_rows = 1 then v_pass := true;
    else v_detail := 'updated ' || v_rows || ' rows (expected 1)'; end if;
  exception when others then v_detail := sqlerrm;
  end;
  call rec('U5.2', 'User A can update own profile settings jsonb', v_pass, v_detail);

  -- U5.3  User A cannot read settings of User B (existing own-row RLS)
  v_pass := false; v_detail := '';
  select count(*) into v_count from public.profiles where id = user_b;
  if v_count = 0 then v_pass := true;
  else v_detail := 'read ' || v_count || ' row(s) for User B'; end if;
  call rec('U5.3', 'User A cannot read User B profile (settings included)', v_pass, v_detail);

  -- U5.4  user_projects library index exists (verify via pg_indexes)
  reset role;
  v_pass := false; v_detail := '';
  select count(*) into v_count
  from pg_indexes
  where schemaname = 'public'
    and tablename   = 'user_projects'
    and indexname   = 'idx_user_projects_user_status';
  if v_count = 1 then v_pass := true;
  else v_detail := 'index idx_user_projects_user_status not found'; end if;
  call rec('U5.4', 'idx_user_projects_user_status index exists', v_pass, v_detail);

  -- U5.5  All new tables have RLS enabled (verify via pg_class)
  v_pass := false; v_detail := '';
  select count(*) into v_count
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relname in ('user_yarn', 'user_hooks', 'project_counters', 'project_photos')
    and c.relrowsecurity = true;
  if v_count = 4 then v_pass := true;
  else v_detail := 'expected 4 tables with RLS, found ' || v_count; end if;
  call rec('U5.5', 'All 4 new tables have RLS enabled', v_pass, v_detail);

  -- ==========================================================================
  -- Back to session user before writing any results
  -- ==========================================================================
  reset role;

  -- Insert all 34 check results as the original session user
  for i in 1..34 loop
    insert into rls_ui_results (check_id, description, status)
    values (r_ids[i], r_descs[i], r_stats[i]);
  end loop;

  -- Summary row and failure gate
  if array_length(v_fails, 1) is null then
    insert into rls_ui_results values ('SUMMARY', 'All 34 checks passed', '34 / 34 PASSED');
  else
    insert into rls_ui_results values (
      'SUMMARY',
      array_length(v_fails, 1)::text || ' check(s) failed',
      array_length(v_fails, 1)::text || ' / 34 FAILED'
    );
    raise exception
      'UI FEATURES VERIFICATION FAILED — % of 34 check(s) did not pass. Details: %',
      array_length(v_fails, 1),
      array_to_string(v_fails, ' | ');
  end if;

end;
$$;

-- ============================================================================
-- Return visible results (runs only when all 34 checks passed).
-- The ROLLBACK that follows removes all fixtures + result rows atomically.
-- ============================================================================
select check_id, description, status
from   rls_ui_results
order  by check_id;

rollback;
