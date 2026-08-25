-- ============================================================================
-- RTAM CELL — Recycle Bin for deleted reports
-- Run after 0001-0004. Adds soft-delete columns to `reports` plus
-- admin-gated functions to delete/restore/purge, so "Delete" no longer
-- destroys a report immediately — it moves to the Recycle Bin for 10 days.
-- ============================================================================

alter table public.reports
  add column if not exists deleted_at timestamptz,
  add column if not exists deleted_by uuid references auth.users (id),
  add column if not exists deleted_by_name text;

create index if not exists reports_deleted_at_idx on public.reports (deleted_at);

-- ----------------------------------------------------------------------------
-- Move a report to the Recycle Bin. Admin-only (checked inside the function,
-- independent of RLS, so this can't be triggered by a report's own creator
-- unless they're also an admin).
-- ----------------------------------------------------------------------------
create or replace function public.soft_delete_report(p_id text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can delete reports';
  end if;

  update public.reports
  set
    deleted_at = now(),
    deleted_by = auth.uid(),
    deleted_by_name = (select name from public.profiles where id = auth.uid())
  where id = p_id and deleted_at is null;
end;
$$;

-- ----------------------------------------------------------------------------
-- Restore a report out of the Recycle Bin. Admin-only. All original report
-- data (including Filed By / Last Updated By) is untouched — restoring only
-- clears the deleted_* columns.
-- ----------------------------------------------------------------------------
create or replace function public.restore_report(p_id text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can restore reports';
  end if;

  update public.reports
  set deleted_at = null, deleted_by = null, deleted_by_name = null
  where id = p_id and deleted_at is not null;
end;
$$;

-- ----------------------------------------------------------------------------
-- Permanently delete anything that's been in the Recycle Bin for 10+ days.
-- Runs as a security-definer function (bypasses RLS by design — it needs to
-- delete rows regardless of who's calling it) so it's safe to invoke from
-- the client on every app load as a fallback, in addition to the scheduled
-- job below.
-- ----------------------------------------------------------------------------
create or replace function public.purge_expired_reports()
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.reports
  where deleted_at is not null and deleted_at < now() - interval '10 days';
$$;

grant execute on function public.soft_delete_report(text) to authenticated;
grant execute on function public.restore_report(text) to authenticated;
grant execute on function public.purge_expired_reports() to authenticated;

-- ----------------------------------------------------------------------------
-- Belt-and-braces server-side schedule via pg_cron, so purging happens even
-- if nobody opens the app for a while. This requires the pg_cron extension,
-- which is available on Supabase but may need enabling once from
-- Dashboard → Database → Extensions if this block errors out — the app
-- still works without it, since purge_expired_reports() is also called from
-- the client on every load (see src/lib/storage.ts).
-- ----------------------------------------------------------------------------
do $$
begin
  create extension if not exists pg_cron with schema extensions;

  perform cron.unschedule(jobid)
  from cron.job
  where jobname = 'rtam-purge-expired-reports';

  perform cron.schedule(
    'rtam-purge-expired-reports',
    '0 3 * * *', -- daily at 03:00 UTC
    $cron$select public.purge_expired_reports();$cron$
  );
exception when others then
  raise notice 'pg_cron scheduling skipped (%). purge_expired_reports() will still run client-side.', sqlerrm;
end;
$$;
