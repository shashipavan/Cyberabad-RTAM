-- ============================================================================
-- RTAM CELL — add the "officer" role (read-only, scoped to one station)
-- Run this once in the Supabase SQL Editor, AFTER 0001_init.sql.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Allow 'officer' as a valid profiles.role value
-- ----------------------------------------------------------------------------
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check check (role in ('admin', 'user', 'officer'));

-- ----------------------------------------------------------------------------
-- 2. Officers can SELECT reports whose "Name of the Police Station" field
--    (data->>'policeStation') matches their own profile.station — in addition
--    to the existing admin (sees everything) and owner (created_by) rules.
--    Officers get no insert/update/delete policy, so they remain fully
--    read-only: those operations are denied by default under RLS.
-- ----------------------------------------------------------------------------
drop policy if exists reports_select on public.reports;
create policy reports_select on public.reports
  for select using (
    public.is_admin()
    or created_by = auth.uid()
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and p.role = 'officer'
        and p.active = true
        and p.station = (reports.data ->> 'policeStation')
    )
  );

-- Helpful for the officer-station lookup above.
create index if not exists profiles_role_station_idx
  on public.profiles (role, station)
  where role = 'officer';
