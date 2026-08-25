# RTAM CELL — Road Traffic Accident Monitoring Cell

A production-ready, fully responsive web application for police and accident
investigation officers to **record, manage, search, analyse and export** road
traffic accident investigation reports.

Built with **React + TypeScript + Vite + TailwindCSS + Recharts + SheetJS (xlsx)**,
backed by **Supabase** (Postgres + Auth + Edge Functions).

> A complete deep-dive (architecture, hosting, testing, security) lives in
> **[`DOCUMENTATION.md`](./DOCUMENTATION.md)**. First-time Supabase setup lives
> in **[`SUPABASE_SETUP.md`](./SUPABASE_SETUP.md)**.

---

## Quick start

```bash
# 1. Configure Supabase (one-time — see SUPABASE_SETUP.md)
cp .env.example .env
# fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY

# 2. Install dependencies
npm install

# 3. Start the dev server (http://localhost:5173)
npm run dev

# 4. Production build  ->  dist/
npm run build
npm run preview        # serve the build locally

# Type-check only
npm run lint
```

The app **will not start** without a valid `.env` — it needs a live Supabase
project (database + auth) to run at all. See `SUPABASE_SETUP.md` for the full
walkthrough, including deploying the `admin-manage-user` edge function and
creating your first admin account.

## Logging in

Login uses **email + password** via Supabase Auth — there's no bundled demo
account. Create your first admin from the Supabase dashboard
(**Authentication → Users → Add user**, then set that user's `role` to
`admin` in the `profiles` table). From there, admins can add the rest of the
officers from the in-app **User Management** page.

## Key features

- **Roles & auth** — Supabase Auth (email + password) with Admin / User roles,
  route guards, account activation, and hashed credentials (never stored or
  seen in plaintext).
- **Dashboard** — 8 live stat cards (total/fatal/non-fatal/injured/deaths/black
  spot/hit & run), trend + distribution + station + cause charts, date filtering.
- **Investigation form** — 80 fields across 8 collapsible sections covering all
  input types (text, number, dropdown, date, time, checkbox, radio, multi-select,
  textarea), mandatory-field validation, save-draft / submit, auto report ID,
  created/updated timestamps, and field auto-fill — including full
  Police Station → Traffic PS / L&O Zone / Division / Traffic Zone / **District**
  mapping (sourced from `Traffic_PS_Mapping.xlsx`).
- **Report management** — create, view, edit, delete (admin), search, sortable +
  paginated table, advanced filters (station, road type, accident type, officer,
  crime number, date range).
- **Excel export** — single report, filtered set, or all reports, downloaded
  directly as a formatted `.xlsx`.
- **Responsive** — phone, tablet, laptop and desktop layouts with a collapsible
  sidebar and government-style UI.

## Data persistence

Reports and officer profiles live in **Supabase Postgres**, with Row Level
Security enforcing that officers only see their own reports while admins see
everything. Authentication is handled entirely by **Supabase Auth** — no
passwords ever touch `localStorage` or the app's own database tables. See
`SUPABASE_SETUP.md` for schema + deployment, and `DOCUMENTATION.md` §4–5 for
how the data layer is structured.

## License

Internal / departmental use.
