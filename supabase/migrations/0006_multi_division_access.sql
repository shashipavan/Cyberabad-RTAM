-- ============================================================================
-- RTAM CELL — multi-division user access
-- Run this once in the Supabase SQL Editor, AFTER 0001-0005.
--
-- What changes:
--   - profiles gains a `divisions text[]` column — a user/officer can now be
--     assigned ANY NUMBER of Law & Order Divisions (one, two, three, all of
--     them), not just a single one.
--   - Existing single-division assignments (profiles.station) are migrated
--     into `divisions` automatically by this script.
--   - Report access (view + edit) now checks array membership: a report is
--     visible/editable if its `data->>'loDivision'` is ANY of the user's
--     assigned divisions.
--   - `profiles.station` is left in place (harmless, unused by access
--     control from this point on) rather than dropped, so nothing else that
--     might reference it breaks.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Add the divisions column and backfill from the old single-division field
-- ----------------------------------------------------------------------------
alter table public.profiles
  add column if not exists divisions text[] not null default '{}';

update public.profiles
set divisions = array[station]
where (divisions = '{}' or divisions is null)
  and station is not null
  and station <> '';

-- ----------------------------------------------------------------------------
-- 2. auth signup trigger: read a JSON array of divisions out of the new
--    user's metadata (sent by the admin-manage-user edge function) instead
--    of a single station string.
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, name, role, station, divisions, active)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'name', new.email),
    coalesce(new.raw_user_meta_data ->> 'role', 'user'),
    new.raw_user_meta_data ->> 'station',
    coalesce(
      (select array_agg(value) from jsonb_array_elements_text(
        coalesce(new.raw_user_meta_data -> 'divisions', '[]'::jsonb)
      )),
      '{}'
    ),
    true
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 3. Only admins may change a user's assigned divisions (same rule as
--    role/active).
-- ----------------------------------------------------------------------------
create or replace function public.prevent_privilege_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    if new.role <> old.role
      or new.active <> old.active
      or new.divisions is distinct from old.divisions
    then
      raise exception 'Only admins can change role, active status, or assigned divisions';
    end if;
  end if;
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 4. SELECT: admin sees everything; anyone sees their own reports (kept as a
--    safety net); user/officer additionally see every report filed under ANY
--    of their assigned divisions.
-- ----------------------------------------------------------------------------
drop policy if exists reports_select on public.reports;
create policy reports_select on public.reports
  for select using (
    public.is_admin()
    or created_by = auth.uid()
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and p.role in ('user', 'officer')
        and p.active = true
        and (reports.data ->> 'loDivision') = any (p.divisions)
    )
  );

-- ----------------------------------------------------------------------------
-- 5. UPDATE: admin can update everything; the report's own creator can
--    update it (kept for continuity); "user" accounts can additionally
--    update any report in ANY of their assigned divisions. "officer"
--    accounts get no update grant here, so they remain strictly read-only.
-- ----------------------------------------------------------------------------
drop policy if exists reports_update on public.reports;
create policy reports_update on public.reports
  for update using (
    public.is_admin()
    or created_by = auth.uid()
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and p.role = 'user'
        and p.active = true
        and (reports.data ->> 'loDivision') = any (p.divisions)
    )
  );

-- ----------------------------------------------------------------------------
-- Index: GIN index for the array-membership checks above.
-- ----------------------------------------------------------------------------
drop index if exists profiles_role_station_idx;
create index if not exists profiles_divisions_idx
  on public.profiles using gin (divisions)
  where role in ('user', 'officer');

-- ----------------------------------------------------------------------------
-- NOTE: after running this, open each existing User/Officer account in User
-- Management and confirm their assigned division(s) via the new multi-select
-- — this migration auto-migrates their single prior division into the new
-- array field, but doesn't add any additional ones.
-- ----------------------------------------------------------------------------
