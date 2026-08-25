# RTAM CELL — Complete Documentation

**Road Traffic Accident Monitoring Cell** — accident investigation & reporting
system for police / investigation officers.

This document explains **everything**: the code, the architecture, how to run and
test it, how to host it, how to customise it, and how the Supabase backend fits
together.

---

## Table of contents

1. [What this app is](#1-what-this-app-is)
2. [Tech stack & why](#2-tech-stack--why)
3. [Project structure](#3-project-structure)
4. [Architecture & data flow](#4-architecture--data-flow)
5. [Data model](#5-data-model)
6. [The accident investigation form (schema-driven)](#6-the-accident-investigation-form-schema-driven)
7. [Authentication & roles](#7-authentication--roles)
8. [Dashboard & analytics](#8-dashboard--analytics)
9. [Search, filter, sort & pagination](#9-search-filter-sort--pagination)
10. [Excel export](#10-excel-export)
11. [Responsive design](#11-responsive-design)
12. [Running the project](#12-running-the-project)
13. [Testing](#13-testing)
14. [Hosting & deployment](#14-hosting--deployment)
15. [The Supabase backend, in depth](#15-the-supabase-backend-in-depth)
16. [Security notes](#16-security-notes)
17. [Customisation guide](#17-customisation-guide)
18. [Troubleshooting / FAQ](#18-troubleshooting--faq)

---

## 1. What this app is

A single-page web application (SPA) that lets three kinds of users work with
road traffic accident reports:

- **Admin** — sees every report from every officer, can create/edit/delete
  reports, manage user accounts (create, edit, activate/deactivate, reset
  passwords), view organisation-wide analytics and export to Excel.
- **User (investigating officer)** — creates and manages **their own**
  reports, searches and edits them, sees analytics for their own data, and
  exports to Excel.
- **Officer (read-only, station-scoped)** — a view-only account tied to a
  single police station. They can see every report filed for **that
  station** (regardless of who created it), search/export/view individual
  reports, but cannot create, edit, or delete anything. Their station is set
  by an admin when the account is created, from the same list of stations
  used on the report form.

Reports and officer profiles are stored in **Supabase Postgres**, and login is
handled by **Supabase Auth** (email + password, hashed server-side). Row Level
Security policies enforce the admin/user/officer visibility rules at the
database level — not just in the UI — so the rules hold even if someone calls
the API directly. See `SUPABASE_SETUP.md` for first-time setup and §15 below for how
the backend pieces fit together.

---

## 2. Tech stack & why

| Concern        | Choice                              | Why |
| -------------- | ------------------------------------ | --- |
| Language       | **TypeScript**                       | Type safety across 80 form fields and domain models. |
| UI library     | **React 18**                         | Component model, huge ecosystem. |
| Build tool     | **Vite 5**                           | Instant dev server, fast optimized builds. |
| Styling        | **TailwindCSS 3**                    | Utility-first, consistent responsive design, tiny CSS. |
| Icons          | **lucide-react**                     | Clean, modern, tree-shakeable icon set. |
| Charts         | **Recharts**                         | Declarative, responsive SVG charts. |
| Excel export   | **SheetJS (`xlsx`)**                 | De-facto standard for generating real `.xlsx` files in the browser. |
| Routing        | **react-router-dom 6**               | Nested routes, route guards. |
| Backend        | **Supabase** (Postgres + Auth + Edge Functions) | Managed Postgres with Row Level Security, hosted auth, and a place to run privileged server-side code — without standing up a custom API server. |

---

## 3. Project structure

```
rtam-cell/
├── index.html                  # App HTML shell (favicon, meta, root div)
├── package.json                # Dependencies & scripts
├── vite.config.ts              # Vite config (alias @ -> src, vendor chunking)
├── tsconfig.json               # TS config for app code (src)
├── tsconfig.node.json          # TS config for vite.config.ts
├── tailwind.config.js          # Theme: gov + saffron palettes, shadows, anims
├── postcss.config.js           # Tailwind + autoprefixer
├── netlify.toml                # Netlify build + SPA redirect
├── .env.example                # Supabase URL / anon key template
├── SUPABASE_SETUP.md           # Step-by-step first-time Supabase setup
├── public/
│   └── favicon.svg
├── supabase/
│   ├── migrations/
│   │   └── 0001_init.sql       # profiles + reports tables, RLS, triggers, report-ID function
│   └── functions/
│       └── admin-manage-user/  # Edge function: create users / reset passwords (service-role only)
│           └── index.ts
└── src/
    ├── main.tsx                # React entry point
    ├── App.tsx                 # Providers + router + route table
    ├── index.css                # Tailwind layers + component classes
    ├── lib/
    │   ├── types.ts             # User, AccidentReport, FieldDef, DashboardStats…
    │   ├── formSchema.ts        # 8 sections, 80 fields, all dropdown options + PS mapping
    │   ├── supabaseClient.ts    # Supabase browser client (reads VITE_SUPABASE_* env vars)
    │   ├── storage.ts           # All Supabase queries: reports & profiles CRUD, report-ID RPC
    │   ├── analytics.ts         # computeStats, date filter, chart groupings
    │   ├── excel.ts             # .xlsx export (lazy-loads xlsx)
    │   └── utils.ts             # cn(), date formatters, helpers
    ├── context/
    │   ├── AuthContext.tsx      # Supabase session, current profile, login/logout, role
    │   └── DataContext.tsx      # Reports & users state + CRUD (talks to storage.ts)
    ├── components/
    │   ├── Layout.tsx           # Responsive sidebar + topbar + <Outlet/>
    │   ├── ProtectedRoute.tsx   # Auth + admin route guard
    │   ├── StatCard.tsx         # Dashboard summary card
    │   ├── FormField.tsx        # Renders ANY field type from the schema
    │   └── ui/                  # Primitives: button, card, input, label,
    │                            #   textarea, select, multiselect, badge
    └── pages/
        ├── Login.tsx            # Email + password (Supabase Auth)
        ├── Dashboard.tsx
        ├── ReportForm.tsx       # Create + edit (schema-driven)
        ├── ReportsList.tsx      # Search/filter/sort/paginate/export
        ├── ReportView.tsx       # Read-only + print + export + edit/delete
        └── Users.tsx            # Admin user management (create/edit/reset password)
```

---

## 4. Architecture & data flow

```
                 ┌───────────────────────────────────────────────────┐
                 │                    React App                       │
                 │                                                     │
                 │   AuthProvider ── Supabase session, profile, role   │
                 │        │                                            │
   Supabase      │        ▼                                            │
   ┌──────────┐  │   DataProvider ── reports/profiles state + CRUD     │
   │ profiles │◄─┼────────┴──────────────┬──────────────┬──────────    │
   │ reports  │  │                       ▼              ▼              │
   │ auth     │  │        Pages (Dashboard / Form / List / View …)     │
   └────┬─────┘  │           │              │              │           │
        │        │      analytics.ts   formSchema.ts    excel.ts       │
        │        └───────────────────────────────────────────────────┘
        │
        │ (service-role key only)
        ▼
  admin-manage-user Edge Function
  (create officer accounts, reset passwords)
```

- **`supabaseClient.ts`** is the single place the anon key is used to create the
  browser Supabase client.
- **`storage.ts`** is the only module that issues Supabase queries. It exposes
  `getUsers`, `getReports`, `insertReport`, `updateReportRemote`,
  `deleteReportRemote`, `nextReportId` (calls the `next_report_id()` Postgres
  function), `createUserRemote` / `resetUserPasswordRemote` (call the edge
  function), and `updateUserProfile`.
- **`AuthContext`** subscribes to Supabase's `onAuthStateChange`, loads the
  signed-in user's `profiles` row (name/role/station/active), and exposes
  `user`, `isAdmin`, `login()`, `logout()`.
- **`DataContext`** loads `reports` + `users` from Supabase whenever the signed-in
  user changes, keeps them in React state, and exposes CRUD methods that call
  `storage.ts` then update local state optimistically.
- **Pages** consume these contexts via the `useAuth()` and `useData()` hooks.
- **Provider order** (in `App.tsx`): `AuthProvider → DataProvider → Router`.
- **Privileged operations** (creating a new auth user, resetting someone else's
  password) never happen in the browser — they're proxied through the
  `admin-manage-user` Edge Function, which is the only place the Supabase
  **service-role key** is used. The function itself re-checks that the caller
  is a signed-in, active admin before doing anything.

---

## 5. Data model

Defined in `src/lib/types.ts`, backed by the tables in
`supabase/migrations/0001_init.sql`.

```ts
interface User {
  id: string;           // Supabase auth.users id (uuid)
  email: string;
  name: string;
  role: "admin" | "user";
  station?: string;
  active: boolean;
  createdAt: string;    // ISO
  updatedAt: string;    // ISO
}

interface AccidentReport {
  id: string;                 // Auto: RTAM-YYYY-NNNN
  status: "draft" | "submitted";
  createdBy: string;          // Supabase auth user id
  createdByName: string;
  createdAt: string;          // ISO
  updatedAt: string;          // ISO
  updatedBy: string;          // who most recently modified it (initially = createdBy)
  updatedByName: string;
  editCount: number;
  data: Record<string, any>;  // every form field, keyed by field name
}
```

Corresponding Postgres tables:

- **`profiles`** — one row per `auth.users` row (auto-created by a trigger on
  signup), holding `email`, `name`, `role`, `station`, `active`.
- **`reports`** — `id` (text PK, `RTAM-YYYY-NNNN`), `status`, `created_by`
  (uuid → `auth.users`), `created_by_name`, `updated_by`, `updated_by_name`
  (added in `0004_last_updated_by.sql`), `edit_count`, and a `data jsonb`
  column holding **every form field** keyed by field name (e.g.
  `data->>'policeStation'`, `data->>'totalDeaths'`).

`updated_by`/`updated_by_name` are set on every save — including autosave
(`autosaveReportData` in `storage.ts`), so "Last Updated By" (shown on
`ReportView.tsx` next to "Filed by") always reflects who most recently
touched the report, even if it was via a background autosave rather than an
explicit Save/Submit click.

Keeping form fields in one `jsonb` bag means **adding a form field requires no
schema migration** — just add it to `formSchema.ts` (§6, §17). Only add a real
migration when a field needs to be queried/filtered at the database level.

**Report ID** is generated by the Postgres function `next_report_id()`
(`supabase/migrations/0001_init.sql`), called via `supabase.rpc("next_report_id")`
from `storage.ts`. It keeps a per-year counter in the `report_seq` table and
formats IDs as `RTAM-<year>-<4-digit sequence>` — generated server-side so two
officers saving at the same moment can never collide.

---

## 6. The accident investigation form (schema-driven)

The form is **data-driven**, not hand-coded field-by-field. Everything lives in
`src/lib/formSchema.ts` as an array of sections:

```ts
FORM_SECTIONS = [
  {
    id: "case",
    title: "Section 1: Case Identification",
    accent: "gov",
    fields: [
      { name: "investigatingOfficer", label: "Name of the I.O", type: "text", required: true },
      { name: "policeStation", label: "Name of the Police Station", type: "select", options: POLICE_STATIONS, required: true },
      { name: "psDistrict", label: "Name of the District", type: "text", readOnly: true },
      { name: "sectionAltered", label: "Section Altered", type: "text" },
      { name: "accidentType", label: "Accident Type", type: "radio", options: ACCIDENT_TYPES, required: true },
      { name: "dateOfOccurrence", label: "Date of Occurrence", type: "date", required: true },
      { name: "timeOfOccurrence", label: "Time of Occurrence", type: "time" },
      // …
    ],
  },
  // 7 more sections …
]
```

### Field types supported (`FormField.tsx` renders each)

| `type`        | Control rendered                          |
| ------------- | ------------------------------------------ |
| `text`        | text input                                 |
| `number`      | number input (with `min`/`step`)           |
| `select`      | styled native dropdown                     |
| `multiselect` | custom checkbox dropdown (array value)     |
| `date`        | native date picker                         |
| `time`        | custom 24-hour-only Hour/Minute dropdown pair (never a native browser time picker, which can render 12-hour AM/PM depending on OS locale) |
| `datetime`    | native datetime-local                      |
| `textarea`    | multi-line textarea                        |
| `checkbox`    | boolean checkbox (inline label)            |
| `radio`       | button-style radio group                   |

### Unfilled-field highlighting

Every text/number/select/date/time/datetime/textarea/radio field gets a
soft pink background (`#f7dcde` / `rgb(247, 220, 222)`, `.gov-input-empty`
in `index.css`) whenever it's empty — **regardless of whether it's
required** — so a long, multi-section form makes it immediately obvious
what's still blank. `isFieldFilled()`/`fieldStateClass()` in `FormField.tsx`
compute this per-field on every render; the tint disappears the instant a
field has a value, and reappears if it's cleared back to empty. Checkboxes
and radio-button groups have their own clear selected/unselected look and
are handled slightly differently (radios tint the whole button-group
wrapper, not individual buttons, while nothing is selected); checkboxes are
left alone entirely.

### Sections (8) and field count

1. **Case Identification** (21) — **Law & Order Division (selected first —
   filters the Police Station list below)**, I.O, contact, division staff,
   police station, auto-mapped Traffic PS / L&O zone / Traffic division &
   zone / District (from `Traffic_PS_Mapping.xlsx`), crime no., **section of
   law (free text — auto-fills Head of Crime when it matches a known BNS
   section)**, **head of crime (dropdown, still auto-filled from Section of
   Law but editable)**, **Section Altered From**, accident type, date of
   occurrence, **day of the occurrence (auto-derived, read-only)**, **month
   of report (auto-derived from Date of Occurrence, read-only, sits beside
   Day of the Occurrence)**, time of occurrence, **time group (auto-derived
   from Time of Occurrence)**, date/time of report, place, facts of the
   case. *("District / Commissionerate" — the free-text/preset
   Cyberabad-Rachakonda-Hyderabad-Other picker — has been removed entirely;
   the auto-mapped "Name of the District" derived from Police Station is
   unaffected and still present.)*
2. **Accident Location & Nature** (15) — lat/long (read-only for regular
   users — only set via the "Get Coordinates" GPS button; **admins can
   additionally type/edit these fields manually**, per a role-based
   override in `ReportForm.tsx`'s field-render loop), location type, road stretch, road type, department, road features, junction type,
   condition, weather, light, vehicles count, nature, primary/secondary
   cause.
3. **Casualty Summary** (7) — deaths, injured, grievous, minor, pedestrians,
   **Type of Injured Person** and **Type of Deceased Person** (both fixed
   six-value dropdowns — Driver / Rider / Pillion / Inmate / Pedestrian /
   Passenger — with `strictOptions: true`, so no free-text entry). These two
   only count toward the Pending/Completed check when there's actually an
   injury (`totalInjured > 0`) or death (`totalDeaths > 0`) to classify —
   see §17 completeness rules below.
4. **Accused Details** (21) — **Accused Details: Known / Unknown** (new,
   first field in the section — see conditional logic below), name, vehicle,
   number, year of manufacture, age of vehicle (auto-derived, read-only),
   loaded, persons, DD Reading / Viscera / Blood Sample, helmet/seatbelt, DL,
   DL submitted Y/N, insurance, occupation, age(s), gender, is a minor Y/N,
   mirrors, delivery rider, IT employee, is a police personnel.
5. **Victim Details** (19) — mirror of accused (minus DL-submitted) + year
   of manufacture + age of vehicle (auto-derived) + age(s) + is a minor Y/N
   + CCTV footage + IT employee + is a police personnel.
6. **Black Spot** (2) — black spot Y/N, range, scoped to the selected Police
   Station.
7. **Investigation & Legal** (5) — hit & run, arrest, charge sheet, case
   status, witnesses.
8. **Facts & Others** (7) — police present, GHMC limits, water tanker,
   school bus involved, college bus involved, government vehicle involved,
   remarks.

> **Total: 95 fields.**

### Conditional field disabling (`disabledWhen`)

`FieldDef.disabledWhen?: (data) => boolean` (`types.ts`) lets a field become
non-interactive based on other answers in the same report. `ReportForm.tsx`
evaluates it against the live `formData` on every render and passes the
result to `FormField` as a `disabled` prop, which is threaded down into
every control type (including the custom Section-of-Law/DD-Reading/
manual-entry pickers) — disabled fields show a muted "(not applicable)"
label, can't be typed into/selected, don't get the pink "empty" highlight,
and are excluded from both required-field validation (`ReportForm.tsx`'s
`validate()`) and the Pending/Completed completeness check
(`completionFieldsForSection` in `formSchema.ts`). Two rules currently use
this:

- **Section 4 (Accused Details)** — when **Accused Details = Unknown**,
  every accused field is disabled *except* **Accused Vehicle** itself (the
  one thing that might be known even when the accused person isn't, e.g.
  hit-and-run cases identified only by vehicle). Switching back to
  **Known** re-enables everything; nothing already entered is cleared.
- **Section 5 (Victim Details)** — when **Type of Injured Person** (Section
  3) is **Pedestrian**, the victim's vehicle-related fields are disabled
  (Victim Vehicle, Vehicle Number, Year of Manufacture, Age of Vehicle,
  Persons Count, DL Details, Insurance, Helmet/Seat Belt, Rear View
  Mirrors) since a pedestrian doesn't have a vehicle in this incident.
  Non-vehicle victim fields (name, occupation, age, gender, minor, CCTV,
  delivery rider/IT employee/police personnel, DD Reading) stay enabled.
  Switching away from Pedestrian re-enables the vehicle fields.

### Manual entry on every dropdown, and the two special-case pickers

Every `select` field is rendered through `SelectWithManualEntry`
(`FormField.tsx`), which appends a **"+ Enter manually"** option to the end
of the list — picking it swaps the dropdown for a free-text input (with a
"Choose from list" link to switch back), so an officer is never blocked by a
preset list that doesn't cover their case. It also auto-detects manual mode
on load if a saved value doesn't match any preset option (e.g. a report
someone else typed a custom value into). **Head of Crime** uses this same
mechanism, still auto-filling from Section of Law when it matches a known
BNS section, but editable afterward.

**DD Reading / Viscera / Blood Sample** (Accused & Victim sections) is a
dedicated `DDReadingField` component: **Conducted** / **Not Conducted** /
**mg/100ml** (which then prompts for a number and stores/displays it as e.g.
`120mg/100ml`), plus the same "+ Enter manually" escape hatch as every other
dropdown.

### Filled-field highlighting

Once a field has a value, `FormField.tsx` applies a soft blue tint
(`.gov-input-filled` in `index.css`) to its input/select/textarea — makes it
easy to scan a long, multi-section form and see at a glance what's still
blank. Checkboxes and radio buttons already have their own clear
selected/unselected look, so they're left alone.

### Law & Order Division → Police Station → Traffic PS / Zone / District mapping

Section 1 now works top-down: **Law & Order Division** is picked first (a
fixed list of 7 ACP divisions — `LO_DIVISIONS` in `formSchema.ts`), which
filters **Name of the Police Station** down to only the stations under that
division (`STATIONS_BY_LO_DIVISION`, reverse-derived from
`TRAFFIC_PS_MAPPING`). Selecting a station then auto-fills `trafficPS`,
`loZone`, `trafficDivision`, `trafficZone`, and `psDistrict` exactly as
before. `TRAFFIC_PS_MAPPING` in `formSchema.ts` is keyed by **Name of the
Police Station** and holds `trafficPS`, `loZone`, `loDivision`,
`trafficDivision`, `trafficZone`, and `district` — sourced directly from
`Traffic_PS_Mapping.xlsx` (23 stations across Cyberabad Commissionerate,
spanning Medchal-Malkajgiri, Rangareddy and Sangareddy districts). Changing
the Law & Order Division clears the previously-selected station and
everything derived from it, since it may no longer belong to the new
division (`ReportForm.tsx`'s `handleChange`). To add or update a station or
division, edit `TRAFFIC_PS_MAPPING` — see §17.

**This L&O Division selection is also what drives report access control** —
see §7.

### Behaviours

- **Mandatory validation** — fields flagged `required: true` are validated on
  **Submit**. Missing fields show inline errors and their section auto-expands.
  **Save Draft** bypasses validation.
- **Auto-fill** — selecting a `sectionOfLaw` auto-populates **Head of Crime** and
  derives **Accident Type** (e.g. `106(1)` → *Fatal Road Accident* → *Fatal*).
  See `SECTION_LAW_TO_HEAD` / `SECTION_LAW_TO_ACCIDENT_TYPE`. Selecting a
  **Police Station** auto-populates Traffic PS, L&O Zone/Division, Traffic
  Division/Zone, and District (see above).
- **Auto report ID + timestamps** — the report ID is generated server-side on
  first save (§5); `createdAt` set once, `updatedAt` and `editCount` bump on
  every save.
- **Draft vs Submit** — both persist; status badge reflects state everywhere.
- **Completion status (Pending / Completed)** — a second, fully automatic
  status shown alongside Draft/Submitted on both the Reports list and the
  report details page. `computeReportCompletion()` in `analytics.ts` checks
  every field marked `required: true` within **Sections 1 (Case
  Identification), 2 (Accident Location & Nature), 3 (Casualty Summary), and
  6 (Black Spot)** — a report is **Completed** once all of those have a
  value, and **Pending** otherwise. It's computed live from the report's
  current data and the live form schema every time it's displayed, not
  stored as a column, so it's always accurate immediately after any edit —
  no separate update step needed. (Casualty Summary and Black Spot currently
  have no fields marked `required`, so in practice completion today hinges
  on Case Identification and the Road Type field in Section 2 — add
  `required: true` to more fields in those sections, per §17, to tighten
  what counts as "complete.")
- **Autosave (every 7 seconds)** — while the form is open, any changed field
  is silently persisted in the background, so an accidental refresh or closed
  tab never loses in-progress work. On a brand-new report, the first autosave
  creates it as a draft and silently updates the URL to point at that draft
  (so a refresh reloads the same in-progress report instead of a blank form).
  Autosave never runs validation, never navigates the user away, and never
  changes a report's status or bumps its edit-count — it only patches the
  underlying data, via a dedicated `autosaveReportData` write in `storage.ts`
  that's separate from the "real" (edit-counted) save used by the Save
  Draft/Submit buttons. A small, unobtrusive indicator near the report ID
  shows "Saving draft…" / "Autosaved at HH:MM:SS" / a retry notice on failure.

---

## 7. Authentication & roles

- Login is handled entirely by **Supabase Auth** — `AuthContext.login(email,
  password)` calls `supabase.auth.signInWithPassword`, then loads the matching
  `profiles` row. A **deactivated** profile (`active = false`) is signed back
  out immediately with an error message.
- Session state is managed by Supabase's client SDK (`persistSession: true`)
  and kept in sync via `supabase.auth.onAuthStateChange`.
- **12-hour absolute session timeout** (`src/lib/session.ts`) — Supabase's
  refresh tokens would otherwise keep a signed-in user logged in
  indefinitely (silently renewing in the background). To cap that, the app
  stamps its own `rtam_session_started_at` timestamp in `localStorage` the
  moment `login()` succeeds, and `AuthContext` checks it both on load and
  every 60 seconds while the app stays open; once 12 hours have elapsed it
  force-signs-out (`supabase.auth.signOut()`), clears the timestamp, and
  sets a one-shot `rtam_session_expired` flag that `Login.tsx` reads to show
  a "your session expired" notice. A session that existed before this
  feature shipped (no stored timestamp) gets a fresh 12-hour clock starting
  from the first load after the update, rather than being logged out
  instantly. This is an **application-level** cap independent of Supabase's
  own JWT/refresh-token expiry settings — for defense in depth, consider
  also tightening those in the Supabase dashboard (Authentication →
  Sessions), since a sufficiently technical user could in principle clear
  `localStorage` to reset the local clock (they still can't forge a valid
  Supabase session, just avoid this specific 12-hour nudge).
- `ProtectedRoute` redirects unauthenticated users to `/login`; with
  `requireAdmin` it blocks non-admins with an "Access Restricted" screen.
- The router (`App.tsx`) wraps all app pages in `ProtectedRoute → Layout`, and
  wraps `/users` in an additional admin-only guard.
- **Access control is scoped by Law & Order Division(s)**, stored as an
  array in `profiles.divisions` (e.g. `["ACP RC PURAM", "ACP NARSINGI",
  "ACP MADHAPUR"]` — a user/officer can be assigned any number of divisions,
  from one up to all of them) and matched against each report's
  `data->>'loDivision'` value — the division selected in Section 1 when the
  report was filed:
  - **Admin** — unrestricted: every report, every user.
  - **User** (investigating officer) — can view **and edit** any report
    filed under **any** of their assigned divisions, not only reports they
    personally created. Cannot delete.
  - **Officer** — strictly read-only, scoped to **any** of their assigned
    divisions: can view but never create, edit, or delete.
  - As a safety net, `created_by = auth.uid()` is always additionally
    honoured for select/update, so a user never loses access to a report
    they personally created even in edge cases (e.g. their divisions were
    reassigned afterward).
  - `profiles.station` (a single legacy value) still exists in the schema
    and type for backward-compat reads, but access control no longer uses
    it — `divisions` is the source of truth from `0006_multi_division_access.sql`
    onward.
- **This is enforced twice**: in the UI (pages trust whatever Supabase
  returns as already correctly scoped, and additionally gate Edit/Delete
  buttons per the same rule, checking `user.divisions.includes(...)`) **and**
  at the database level via Postgres Row Level Security policies
  (`supabase/migrations/0001_init.sql`, `0002_officer_role.sql`,
  `0003_lo_division_access.sql`, `0006_multi_division_access.sql`,
  using Postgres array-membership: `data->>'loDivision' = any(profiles.divisions)`)
  — so the rule holds even against direct API calls, not just this UI.
- **Creating accounts / resetting passwords** requires the Supabase
  service-role key, which never reaches the browser. Those actions are proxied
  through the `admin-manage-user` Edge Function (§15).

---

## 8. Dashboard & analytics

`src/lib/analytics.ts` derives everything from the report list:

- `computeStats()` → total cases, fatal, non-fatal, property damage, total
  injured, total deaths, black-spot cases, hit-and-run cases.
- `filterByDateRange()` → inclusive filter on `dateOfOccurrence`.
- `groupByMonth()` → monthly trend split by severity (line chart).
- `groupByField()` → top-N grouping sorted by frequency (e.g. by police
  station, by primary cause).
- `groupByOrderedField()` → groups by a fixed, chronological/logical sequence
  instead of by frequency — used for Time Group and Day of Week, where
  sorting by count would obscure the actual pattern (e.g. a rush-hour spike
  reads as a spike only if the x-axis stays in time order).
- `groupBySeverity()` → category × Fatal/Non-Fatal/Property Damage/Non-Injury
  breakdown, sorted by total volume — used for the road-type chart, so it
  shows which categories skew dangerous, not just which are busiest.

`Dashboard.tsx` shows **9 stat cards** + **7 charts** — monthly trend (line),
accident type (pie), cases by police station (bar), top causes (horizontal
bar), **accidents by time of day**, **accidents by day of week**, and
**severity by road type** (stacked bar) — plus a **date-range filter** and an
**Export** button. All values recompute reactively (`useMemo`) when data or
filters change.

**Admins additionally see a table** below the charts: **Completed vs Pending
Cases by Law & Order Division** — every division's report count split by
`computeReportCompletion()` (§7/§8 completion status), with per-division and
overall completion percentages, so an admin can spot which divisions have a
backlog of incomplete reports at a glance. Not shown for User/Officer
accounts, since their view is already scoped to a single division (see §7)
and the table would just show one populated row.

---

## 9. Search, filter, sort & pagination

`ReportsList.tsx` provides:

- **Free-text search** across Report ID, crime number, police station, officer,
  and place of accident.
- **Advanced filters**: police station, road type, accident type, investigating
  officer, crime number, a from/to **date range**, **Black Spot**, **Primary
  Cause of Accident**, **Time Group**, **Vehicle Type** (matches either
  the accused's or the victim's vehicle), **Division** (Law & Order
  Division), and **Case Status**. All filters combine (AND'd
  together) and update the list reactively as they're changed.
- **Sortable columns**: Report ID, date, station, type, deaths, status (click a
  header to toggle asc/desc).
- **Pagination**: 10 / 25 / 50 rows per page with prev/next controls; resets to
  page 1 when filters change.
- **Row actions**: View, Edit (own report or same-division report; see §7),
  Export single, Delete (admin only).
- The table is horizontally scrollable on small screens.

---

## 10. Excel export

`src/lib/excel.ts` uses SheetJS to build a real `.xlsx`:

- **One row per report**, with meta columns (Report ID, Status, Created By,
  Created/Updated) followed by a **labelled column for every form field**.
- Multi-select values are joined with `; `.
- Column widths are auto-sized (capped) and the header row/first column frozen.
- `XLSX.writeFile(...)` triggers a **direct browser download**.

Three entry points:

- **Single report** — `exportSingleReport(report)` → `RTAM-2026-0001.xlsx`
  (Report List row action & Report View page).
- **Filtered set** — Dashboard "Export" and Reports List "Export Filtered".
- **All reports** — Reports List "Export All".

`xlsx` is **dynamically imported**, so its ~430 kB only loads the first time a
user exports — keeping the initial page load small.

---

## 11. Responsive design

- **Mobile (`< 1024px`)**: top bar with a hamburger that opens a slide-over
  sidebar; single-column forms and stat grids; horizontally scrollable tables.
- **Tablet**: 2-column form grids, 2-column stat grids.
- **Desktop (`≥ 1024px`)**: fixed left sidebar, up to 4 stat columns, multi-column
  chart grid.
- Built entirely with Tailwind responsive prefixes (`sm:`, `md:`, `lg:`). Native
  date/time pickers give the best UX on mobile.

---

## 12. Running the project

Prerequisites: **Node.js 18+**, npm, and a configured Supabase project (see
`SUPABASE_SETUP.md` — the app needs `VITE_SUPABASE_URL` and
`VITE_SUPABASE_ANON_KEY` in `.env` to start at all).

```bash
npm install        # install dependencies
npm run dev        # dev server at http://localhost:5173
npm run build      # production build into dist/
npm run preview    # preview the production build locally
npm run lint       # TypeScript type-check (tsc --noEmit)
```

There's no bundled seed data — the app starts empty until your first admin
account (created manually in the Supabase dashboard, per `SUPABASE_SETUP.md`)
signs in and starts adding officers and reports.

---

## 13. Testing

### 13.1 Manual test checklist

**Auth**
- [ ] Login fails with a wrong password; succeeds with a valid Supabase Auth account.
- [ ] Deactivate a user (admin) → that user can no longer log in.
- [ ] Logout returns to `/login`; visiting `/dashboard` while logged out redirects.

**Form**
- [ ] Create a report; clicking **Submit** with empty `Name of the I.O`,
      `Police Station`, `Crime Number`, `Accident Type`, `Date of Occurrence`,
      `Place`, `Road Type` shows inline errors and expands the section.
- [ ] **Save Draft** works with empty required fields.
- [ ] Selecting a **Police Station** auto-fills Traffic PS, L&O Zone/Division,
      Traffic Division/Zone, and **District**.
- [ ] Selecting Section of Law `106(1)` auto-fills Head of Crime + Accident Type.
- [ ] Each input type works: dropdown, date, time, number, checkbox, radio,
      multi-select (Contributing Factors), textarea.
- [ ] A report ID `RTAM-YYYY-NNNN` is generated and timestamps appear.

**Management**
- [ ] Search by report ID / crime number / station / officer narrows the table.
- [ ] Each advanced filter narrows results; sorting toggles order; pagination works.
- [ ] User sees only their own reports; admin sees all.
- [ ] Admin can delete; a normal user has no delete button.
- [ ] Admin can create a new user (via the `admin-manage-user` edge function) and
      reset an existing user's password.

**Export**
- [ ] Export single / filtered / all each downloads a `.xlsx` that opens in Excel
      with correct headers and one row per report.

**Dashboard**
- [ ] Stat cards and charts reflect the data and update with the date filter.

**Responsive**
- [ ] Resize to mobile: hamburger sidebar works, layouts reflow, tables scroll.

### 13.2 Adding automated tests (recommended for production)

Unit / component tests with **Vitest + React Testing Library**:

```bash
npm i -D vitest @testing-library/react @testing-library/jest-dom jsdom
```

```ts
// src/lib/analytics.test.ts
import { describe, it, expect } from "vitest";
import { computeStats } from "./analytics";

describe("computeStats", () => {
  it("counts fatal accidents and sums deaths", () => {
    const reports = [
      { data: { accidentType: "Fatal", totalDeaths: 2 } },
      { data: { accidentType: "Non-Fatal", totalDeaths: 0 } },
    ] as any;
    const s = computeStats(reports);
    expect(s.totalCases).toBe(2);
    expect(s.fatalAccidents).toBe(1);
    expect(s.totalDeaths).toBe(2);
  });
});
```

Add `"test": "vitest"` to `package.json` scripts and run `npm test`.

End-to-end tests with **Playwright** (`npm i -D @playwright/test`) are ideal for
the login → create report → export flow. For a real Supabase-backed E2E setup,
run against a dedicated test project (or Supabase's local dev stack via
`supabase start`) rather than production data.

---

## 14. Hosting & deployment

The app builds to a **static `dist/` folder** — host it on any static host. The
**critical requirements** for any host are:

1. An **SPA fallback** that serves `index.html` for unknown paths (so deep links
   like `/reports/RTAM-2026-0001` work on refresh).
2. **`VITE_SUPABASE_URL`** and **`VITE_SUPABASE_ANON_KEY`** set as build-time
   environment variables on the host (Vite inlines `import.meta.env.VITE_*` at
   build time — the app won't start without them).

> Tip: for project-subpath hosting (e.g. GitHub Pages at `/repo/`), set Vite's
> `base` option in `vite.config.ts` to `"/repo/"`.

### Option A — Netlify (recommended, config already included)

`netlify.toml` is in the repo (`build = npm run build`, `publish = dist`, SPA
redirect). Add `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` under **Site
settings → Environment variables**, then either:

- **Drag & drop**: run `npm run build` locally with a `.env` present, then drop
  the `dist/` folder onto <https://app.netlify.com/drop>, **or**
- **Git**: connect the repo at netlify.com — settings are auto-detected.
- **CLI**: `npm i -g netlify-cli && netlify deploy --prod`.

### Option B — Vercel

```bash
npm i -g vercel
vercel            # follow prompts; framework = Vite, output = dist
```

Add the two `VITE_SUPABASE_*` env vars in the Vercel project settings. Vercel
handles SPA routing automatically for Vite projects.

### Option C — Cloudflare Pages

Connect repo → Framework preset **Vite** → build `npm run build`, output `dist`.
Add `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` under environment variables,
and add a redirect rule `/* → /index.html (200)` (or a `public/_redirects` file
with `/* /index.html 200`).

### Option D — GitHub Pages

```bash
npm i -D gh-pages
# set "base": "/<repo>/" in vite.config.ts
# add to package.json scripts: "deploy": "npm run build && gh-pages -d dist"
npm run deploy
```

Since GitHub Pages has no build-time env var UI, bake `.env` into the build
machine (e.g. as repo/organization secrets in a GitHub Actions workflow) before
running `npm run build`. Add a `404.html` copy of `index.html` for SPA fallback.

### Option E — Any static server / Nginx

Serve `dist/` (built with the right `.env`) and add an SPA fallback:

```nginx
server {
  listen 80;
  root /var/www/rtam-cell/dist;
  location / { try_files $uri /index.html; }
}
```

### Option F — Docker + Nginx

```dockerfile
# Dockerfile
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_ANON_KEY
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
RUN printf 'server { listen 80; root /usr/share/nginx/html; location / { try_files $uri /index.html; } }' \
  > /etc/nginx/conf.d/default.conf
EXPOSE 80
```

```bash
docker build -t rtam-cell \
  --build-arg VITE_SUPABASE_URL=https://your-project-ref.supabase.co \
  --build-arg VITE_SUPABASE_ANON_KEY=your-anon-key .
docker run -p 8080:80 rtam-cell
```

---

## 15. The Supabase backend, in depth

Full setup steps live in `SUPABASE_SETUP.md`. This section covers what each
piece does and how they fit together.

**`supabase/migrations/0001_init.sql`**
- `profiles` table — one row per officer, RLS'd so any authenticated user can
  read the directory, but only admins (or the row's own owner, for non-role
  fields) can update it, and only admins can insert rows directly.
- `reports` table — RLS'd so officers only see/edit their own rows
  (`created_by = auth.uid()`), admins see/edit/delete everything, and only
  admins can delete.
- `report_seq` + `next_report_id()` — generates `RTAM-YYYY-NNNN` IDs
  server-side and atomically, so concurrent officers never collide.
- `handle_new_user()` trigger — fires on every `auth.users` insert and creates
  the matching `profiles` row automatically (reading `name`/`role`/`station`
  out of the new user's metadata).
- `prevent_privilege_escalation()` trigger — blocks a non-admin from changing
  their own `role` or `active` column, even though the update policy otherwise
  lets users edit their own profile.

**`supabase/functions/admin-manage-user/index.ts`**
An Edge Function (Deno) that holds the **service-role key** server-side. It
supports two actions, both gated on the caller being a signed-in, active admin
(verified by reading their JWT and checking `profiles.role`):
- `create` — calls `auth.admin.createUser()` to provision a brand-new officer
  account (used by **Users → Add User** in the app).
- `resetPassword` — calls `auth.admin.updateUserById()` to set a new password
  for an existing user (used by **Users → Edit → Password**).

This exists because Supabase Auth's admin API requires the service-role key,
which must never ship to the browser — the edge function is the only place
that key is used.

**Why an edge function instead of self-signup?** Officer accounts are
provisioned by an administrator, not self-registered, which matches how police
departments actually onboard staff and avoids an open signup form on a
government tool.

---

## 16. Security notes

- **Passwords** are hashed and managed entirely by Supabase Auth — the app
  code never sees, stores, or transmits a plaintext password after account
  creation (the create/reset flows send a password over HTTPS to the edge
  function once, which passes it straight to Supabase's admin API).
- **Row Level Security** is the real authorization boundary — the officer/admin
  visibility rules are enforced in Postgres, not just hidden in the UI, so they
  hold even against direct REST/GraphQL calls to Supabase.
- **The service-role key never reaches the browser.** It's only available as an
  environment variable inside the `admin-manage-user` Edge Function's Deno
  runtime.
- **The anon key is safe to ship to the browser** — it's designed to be public;
  RLS is what actually restricts what it can do.
- For production: enable Supabase's built-in rate limiting / leaked-password
  protection (Authentication settings), turn on Point-in-Time Recovery / regular
  backups, and review the RLS policies in `0001_init.sql` if you add new tables.

---

## 17. Customisation guide

| I want to…                              | Edit… |
| ---------------------------------------- | ----- |
| Add / change a **form field**            | `src/lib/formSchema.ts` — add a `FieldDef` to a section. It instantly renders, validates, displays, and exports (stored in the `reports.data` jsonb column — no migration needed). |
| Add / update a **police station mapping**| `TRAFFIC_PS_MAPPING` in `formSchema.ts` (and `POLICE_STATIONS`) — keep it in sync with `Traffic_PS_Mapping.xlsx` if that's your source of truth. |
| Add a **road type / other option list**  | The option arrays at the top of `formSchema.ts`. |
| Add a **dashboard metric**               | Extend `DashboardStats` in `types.ts`, compute it in `analytics.ts`, add a `StatCard` in `Dashboard.tsx`. |
| Change **mandatory fields**              | Toggle `required: true` on fields in `formSchema.ts`. |
| Change **theme colours**                 | `tailwind.config.js` → `gov` / `saffron` palettes. |
| Change **section-of-law auto-fill**      | `SECTION_LAW_TO_HEAD` / `SECTION_LAW_TO_ACCIDENT_TYPE` in `formSchema.ts`. |
| Add a **new database column** (instead of a jsonb field) | Add a migration in `supabase/migrations/`, update `rowToReport`/`insertReport`/`updateReportRemote` in `storage.ts`. |
| Change **who can see/edit what**         | RLS policies in `supabase/migrations/0001_init.sql`. |

---

## 18. Troubleshooting / FAQ

**The page is blank / routes 404 after deploy.**
Your host isn't doing SPA fallback. Add the `/* → /index.html (200)` rule (§14).

**The app won't start / throws "Missing Supabase env vars".**
`.env` is missing or incomplete. Copy `.env.example` to `.env` and fill in
`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (see `SUPABASE_SETUP.md`).

**"Failed to send a request to the Edge Function" when adding a user.**
The `admin-manage-user` function likely isn't deployed yet, or your Supabase
CLI is linked to a different project than the one in `.env`. Run
`supabase functions deploy admin-manage-user` and check
`supabase functions logs admin-manage-user` for errors.

**A user can log in but sees no data / "permission denied for table reports".**
Check their `profiles` row — most likely `active` is `false`, or (for
missing-data cases) Row Level Security is correctly hiding reports that belong
to other officers. Admins should have `role = 'admin'` in `profiles`.

**My changes to the form don't show old data.**
Existing reports only store the fields that existed when they were saved. New
fields appear blank until edited — that's expected (see §5 on the `jsonb`
`data` column).

**I want to wipe all reports.**
Admin → User Management → **Clear All Reports**. This does not touch officer
accounts — manage those from the Supabase dashboard or the Users page.

**Excel download didn't start.**
Some browsers block the first programmatic download — allow it, or check the
pop-up/download settings. The `xlsx` chunk loads on first export (brief delay).

**`npm run lint` complains about `vite.config.ts`.**
The app `tsconfig.json` includes only `src`; `vite.config.ts` is handled by
`tsconfig.node.json`. Keep that split.

**Build warns about large chunks.**
Vendor chunks (`react`, `charts`) are split and `xlsx` is lazy-loaded; the warning
limit is raised in `vite.config.ts`. This is informational only.
