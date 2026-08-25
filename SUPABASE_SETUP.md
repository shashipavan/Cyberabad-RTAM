# Connecting RTAM CELL to Supabase

This app now uses **Supabase** (Postgres + Auth) instead of browser
`localStorage`. Reports and officer accounts are stored in the cloud, with
row-level security enforcing who can see and edit what.

## 1. Create a Supabase project

1. Go to https://supabase.com/dashboard and create a new project (free tier is fine).
2. Wait for it to finish provisioning, then open **Project Settings → API**.
3. Copy the **Project URL** and the **anon public** key.

## 2. Configure the app

```bash
cp .env.example .env
```

Edit `.env` and paste in your values:

```
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

Then install the new dependency:

```bash
npm install
```

## 3. Create the database schema

Open **SQL Editor** in the Supabase dashboard, paste the contents of
`supabase/migrations/0001_init.sql`, and run it. This creates:

- `profiles` — one row per officer (name, role, station, active)
- `reports` — the accident reports (jsonb `data` column holds all form fields)
- a `next_report_id()` function that generates `RTAM-YYYY-NNNN` IDs
- a trigger that auto-creates a `profiles` row whenever a new Supabase Auth
  user is created
- Row Level Security policies: officers only see their own reports, admins
  see everything, only admins can delete reports or promote/deactivate users

Then run `supabase/migrations/0002_officer_role.sql` (paste + run, same as
above). This adds the read-only **Officer** role — an account scoped to one
police station that can view (but never create/edit/delete) every report
filed for that station. **If you already ran `0001_init.sql` on a live
project before this role existed, you still need to run `0002` once** to pick
up the change — it's an incremental migration, not a replacement for `0001`.

Then run `supabase/migrations/0003_lo_division_access.sql` (paste + run,
same as above). This switches report access control from individual-station
scoping to **Law & Order Division** scoping: "User" accounts can now view and
edit any report filed under their own assigned division (not just their own
creations), and "Officer" accounts become read-only within their division
instead of a single station. **Run this once even if you already ran `0001`
and `0002`** — it's incremental, not a replacement. After running it, any
existing User/Officer profile whose assigned station is an individual police
station name (from before this change) needs to be re-opened in User
Management and have its Law & Order Division re-selected from the updated
dropdown, since access is now matched against division, not station.

Then run `supabase/migrations/0004_last_updated_by.sql` (paste + run, same
as above). This adds `updated_by`/`updated_by_name` columns to `reports`, so
"Last Updated By" can be shown on the report details page, and backfills
existing reports with their original filer as a sensible starting value.

Then run `supabase/migrations/0005_recycle_bin.sql` (paste + run, same as
above). This adds the Recycle Bin: `deleted_at`/`deleted_by`/`deleted_by_name`
columns on `reports`, plus admin-only `soft_delete_report` / `restore_report`
/ `purge_expired_reports` functions. Deleting a report now moves it to the
Recycle Bin (under User Management → Recycle Bin) instead of removing it
immediately; it's kept there for 10 days — restorable by an admin at any
point — before being permanently purged. The migration also tries to
schedule `purge_expired_reports()` to run daily via `pg_cron`; if that
extension isn't enabled on your project the block is skipped safely (you'll
see a notice, not an error) — purging still happens automatically since the
app also calls it on every load as a fallback.

Then run `supabase/migrations/0006_multi_division_access.sql` (paste + run,
same as above). This lets a User/Officer account be assigned **multiple**
Law & Order Divisions instead of just one — access (view for officers,
view+edit for users) now covers every division assigned to them. It adds a
`profiles.divisions text[]` column and auto-migrates each existing account's
single prior division into it, but **after running it, open every existing
User/Officer account in User Management and confirm their assigned
division(s)** via the new multi-select checkbox dropdown — the migration
only carries over what was already assigned, it doesn't add anyone new.

Then run `supabase/migrations/0007_harden_division_check.sql` (paste + run,
same as above). This adds a database-level `check` constraint guaranteeing a
report's `loDivision` value is always one of the real division names (or
empty) — closing off a gap where a manually-typed value (or a direct
API/database write bypassing the UI) could otherwise silently orphan a
report from the whole division-based access model, since access control
depends entirely on that value matching a real division string exactly.

## 4. Deploy the admin edge function

Creating new officer accounts and resetting passwords requires Supabase's
service-role key, which must **never** be shipped to the browser. That's
handled by a small Edge Function instead.

Install the Supabase CLI if you don't have it, then from the project root:

```bash
supabase login
supabase link --project-ref your-project-ref
supabase functions deploy admin-manage-user
```

No extra secrets to set — Supabase automatically provides
`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to edge functions at runtime.

## 5. Create your first admin account

Since the app itself can only create users once an admin is already signed
in, create the very first admin manually:

1. In the Supabase dashboard, go to **Authentication → Users → Add user**.
2. Enter an email and password, and check "Auto Confirm User".
3. Go to the **Table Editor → profiles** table, find the row that was
   auto-created for that user, and change its `role` column to `admin`.

Now sign in to the app with that email/password — you're an admin, and can
use **User Management** in the app to invite the rest of your officers (this
uses the edge function from step 4, so make sure that's deployed first).

## 6. Run it

```bash
npm run dev
```

## Notes

- **Login** uses email + password now (Supabase Auth), not the old
  username-based demo login.
- **"Clear All Reports"** on the Users page deletes report rows only — it
  does not touch officer accounts (those live in Supabase Auth and are
  managed from the dashboard or the Users page).
- Deactivating a user (toggling "Active" off) blocks their login on next
  sign-in but doesn't delete their Supabase Auth account.
- To change a user's email, do it from the Supabase dashboard
  (**Authentication → Users**) — the in-app form only edits name/role/station
  and resets passwords.
