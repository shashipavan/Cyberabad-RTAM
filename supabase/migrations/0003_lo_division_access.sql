-- ============================================================================
-- RTAM CELL — switch report access control to Law & Order Division scoping
-- Run this once in the Supabase SQL Editor, AFTER 0001_init.sql and
-- 0002_officer_role.sql.
--
-- What changes:
--   - "Name of the L&O Division" is no longer an auto-filled field derived
--     from Police Station — it's now a first-class dropdown in Section 1
--     (data->>'loDivision'), selected before Police Station.
--   - profiles.station now holds a user's/officer's assigned L&O Division
--     (e.g. "ACP BALANAGAR"), not an individual police station.
--   - Regular "user" accounts can now view AND edit any report in their
--     assigned division (not just reports they personally created).
--   - "officer" accounts remain read-only, now scoped by division instead
--     of by individual police station.
--   - Admins are unaffected: full access to everything, as before.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. SELECT: admin sees everything; anyone sees their own reports (kept as a
--    safety net for legacy reports/edge cases); user/officer additionally see
--    every report filed under their own assigned L&O Division.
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
        and p.station = (reports.data ->> 'loDivision')
    )
  );

-- ----------------------------------------------------------------------------
-- 2. UPDATE: admin can update everything; the report's own creator can update
--    it (kept for continuity); "user" accounts can additionally update any
--    report in their assigned division. "officer" accounts get no update
--    grant here, so they remain strictly read-only.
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
        and p.station = (reports.data ->> 'loDivision')
    )
  );

-- ----------------------------------------------------------------------------
-- Index update: the old partial index only covered role = 'officer'; both
-- 'user' and 'officer' now drive the division lookup above.
-- ----------------------------------------------------------------------------
drop index if exists profiles_role_station_idx;
create index if not exists profiles_role_station_idx
  on public.profiles (role, station)
  where role in ('user', 'officer');

-- ----------------------------------------------------------------------------
-- NOTE — existing accounts created before this migration:
-- Any "officer" (or "user") profile whose `station` currently holds an
-- individual police station name (e.g. "MADHAPUR") from before this change
-- will no longer match anything, since reports now key off
-- data->>'loDivision' (e.g. "ACP MADHAPUR"), not data->>'policeStation'.
-- Re-open each such account in User Management and re-select their
-- Law & Order Division from the (now-updated) dropdown to fix this.
-- ----------------------------------------------------------------------------
