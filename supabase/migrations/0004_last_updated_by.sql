-- ============================================================================
-- RTAM CELL — track who last updated each report ("Last Updated By")
-- Run this once in the Supabase SQL Editor, AFTER 0001-0003.
-- ============================================================================

alter table public.reports
  add column if not exists updated_by uuid references auth.users (id),
  add column if not exists updated_by_name text;

-- Backfill existing rows so "Last Updated By" has a sensible value (the
-- original filer) instead of blank, for reports saved before this column
-- existed.
update public.reports
set updated_by = created_by,
    updated_by_name = created_by_name
where updated_by is null;
