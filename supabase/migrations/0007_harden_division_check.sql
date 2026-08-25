-- ============================================================================
-- RTAM CELL — harden Law & Order Division-based report access
-- Run this once in the Supabase SQL Editor, AFTER 0001-0006.
--
-- Why: report access control (0003, 0006) hinges entirely on exact string
-- equality between reports.data->>'loDivision' and each profile's assigned
-- divisions array. The report form's "Law & Order Division" field went
-- through the same generic "+ Enter manually" escape hatch as every other
-- dropdown (added for general data-entry flexibility) — meaning a value
-- typed instead of selected wouldn't match anyone's assigned divisions,
-- silently orphaning that report from the whole division-access model. The
-- frontend now excludes this specific field from manual entry
-- (`strictOptions: true` in formSchema.ts), but that's a client-side
-- safeguard only; this migration adds the same guarantee at the database
-- level so it holds even against a direct API/database write that skips
-- the UI entirely.
-- ============================================================================

alter table public.reports drop constraint if exists reports_lo_division_check;
alter table public.reports
  add constraint reports_lo_division_check check (
    (data ->> 'loDivision') is null
    or (data ->> 'loDivision') = ''
    or (data ->> 'loDivision') in (
      'ACP RC PURAM',
      'ACP NARSINGI',
      'ACP KPHB',
      'ACP BALANAGAR',
      'ACP MADHAPUR',
      'ACP MEDCHAL',
      'ACP QUTHBULLAPUR'
    )
  );

-- ----------------------------------------------------------------------------
-- NOTE: if you add or rename a Law & Order Division in the app
-- (LO_DIVISIONS in src/lib/formSchema.ts), update the list in this
-- constraint to match — run `alter table public.reports drop constraint
-- reports_lo_division_check;` then re-run the `alter table ... add
-- constraint ...` above with the updated list.
-- ----------------------------------------------------------------------------
