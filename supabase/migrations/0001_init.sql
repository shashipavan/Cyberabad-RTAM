-- ============================================================================
-- RTAM CELL — initial Supabase schema
-- Run this once in the Supabase SQL Editor (or via `supabase db push`).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- profiles: one row per auth.users row, holds app-level info (role, station...)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  name text not null,
  role text not null default 'user' check (role in ('admin', 'user')),
  station text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- reports: the accident investigation reports
-- ----------------------------------------------------------------------------
create table if not exists public.reports (
  id text primary key, -- e.g. RTAM-2026-0001
  status text not null default 'draft' check (status in ('draft', 'submitted')),
  created_by uuid not null references auth.users (id),
  created_by_name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  edit_count int not null default 0,
  data jsonb not null default '{}'::jsonb
);

create index if not exists reports_created_by_idx on public.reports (created_by);
create index if not exists reports_status_idx on public.reports (status);

-- ----------------------------------------------------------------------------
-- Sequential, year-prefixed report ID generator (RTAM-YYYY-NNNN)
-- ----------------------------------------------------------------------------
create table if not exists public.report_seq (
  year int primary key,
  seq int not null default 0
);

create or replace function public.next_report_id()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  y int := extract(year from now());
  n int;
begin
  insert into public.report_seq (year, seq) values (y, 1)
  on conflict (year) do update set seq = report_seq.seq + 1
  returning seq into n;
  return 'RTAM-' || y || '-' || lpad(n::text, 4, '0');
end;
$$;

-- ----------------------------------------------------------------------------
-- Auto-create a profile row whenever a new auth user is created
-- (used by the admin-manage-user edge function, and by self-signup if enabled)
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, name, role, station, active)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'name', new.email),
    coalesce(new.raw_user_meta_data ->> 'role', 'user'),
    new.raw_user_meta_data ->> 'station',
    true
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ----------------------------------------------------------------------------
-- Helper: is the calling user an active admin?
-- ----------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and active = true
  );
$$;

-- Prevent a non-admin from promoting themselves or reactivating their own account
create or replace function public.prevent_privilege_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    if new.role <> old.role or new.active <> old.active then
      raise exception 'Only admins can change role or active status';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_privilege_escalation on public.profiles;
create trigger trg_prevent_privilege_escalation
  before update on public.profiles
  for each row execute procedure public.prevent_privilege_escalation();

-- ----------------------------------------------------------------------------
-- Row Level Security
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.reports enable row level security;

-- Any signed-in user can see the officer directory (needed for the Users page,
-- and to attribute reports to names)
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select using (auth.role() = 'authenticated');

-- Users can update their own profile (name/station); admins can update anyone.
-- The trigger above blocks non-admins from changing role/active.
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles
  for update using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

-- Only admins insert profile rows directly (normal flow is via the edge
-- function / auth trigger above, this covers manual admin fixes)
drop policy if exists profiles_insert on public.profiles;
create policy profiles_insert on public.profiles
  for insert with check (public.is_admin());

-- Admins see every report; regular officers only see their own
drop policy if exists reports_select on public.reports;
create policy reports_select on public.reports
  for select using (public.is_admin() or created_by = auth.uid());

drop policy if exists reports_insert on public.reports;
create policy reports_insert on public.reports
  for insert with check (auth.uid() = created_by);

drop policy if exists reports_update on public.reports;
create policy reports_update on public.reports
  for update using (public.is_admin() or created_by = auth.uid());

-- Only admins can delete reports
drop policy if exists reports_delete on public.reports;
create policy reports_delete on public.reports
  for delete using (public.is_admin());
