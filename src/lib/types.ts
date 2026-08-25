// ============================================================================
// Core domain types for RTAM CELL
// ============================================================================

export type Role = "admin" | "user" | "officer";

export interface User {
  id: string; // Supabase auth.users id (uuid)
  email: string;
  name: string;
  role: Role;
  /** @deprecated superseded by `divisions` (multi-division support) — kept for legacy reads only. */
  station?: string;
  /** Law & Order Division(s) this user/officer is assigned to. Drives report access control. */
  divisions: string[];
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export type ReportStatus = "draft" | "submitted";

export interface AccidentReport {
  id: string; // Auto-generated report ID, e.g. RTAM-2026-0001
  status: ReportStatus;
  createdBy: string; // User id
  createdByName: string;
  createdAt: string; // ISO timestamp
  updatedAt: string; // ISO timestamp
  /** Who most recently modified this report (may equal createdBy). */
  updatedBy?: string;
  updatedByName?: string;
  /** Number of times this report has been edited/saved after creation. */
  editCount?: number;
  /** Set once a report is moved to the Recycle Bin; null/undefined while active. */
  deletedAt?: string | null;
  deletedBy?: string | null;
  deletedByName?: string | null;
  /** All accident-investigation form fields, keyed by field name. */
  data: Record<string, any>;
}

// ----------------------------------------------------------------------------
// Schema-driven form definitions
// ----------------------------------------------------------------------------

export type FieldType =
  | "text"
  | "number"
  | "select"
  | "multiselect"
  | "date"
  | "time"
  | "datetime"
  | "textarea"
  | "checkbox"
  | "radio"
  /** Conducted / Not Conducted / mg-100ml reading picker (DD reading, viscera, blood sample). */
  | "ddreading";

export interface FieldOption {
  value: string;
  label: string;
}

export interface FieldDef {
  name: string;
  label: string;
  type: FieldType;
  options?: string[]; // value === label for these domain options
  required?: boolean;
  placeholder?: string;
  colSpan?: 1 | 2;
  readOnly?: boolean;
  min?: number;
  max?: number;
  step?: string;
  help?: string;
  /** For `select` fields only: disables the universal "+ Enter manually"
   * fallback. Use this for fields whose exact preset value drives real
   * logic elsewhere (e.g. access control) — a free-typed value that
   * doesn't match a preset would silently break that logic. */
  strictOptions?: boolean;
  /** When this returns true (given the current report data), the field is
   * disabled: not editable, excluded from required-field validation, and
   * excluded from the Pending/Completed completeness check. Used for
   * conditional sections, e.g. accused fields when "Accused Details" is
   * Unknown, or victim vehicle fields when the victim is a pedestrian. */
  disabledWhen?: (data: Record<string, any>) => boolean;
}

export interface SectionDef {
  id: string;
  title: string;
  /** Tailwind accent color key used for the section header gradient. */
  accent: "gov" | "emerald" | "red" | "amber" | "lime" | "violet" | "sky";
  fields: FieldDef[];
}

// ----------------------------------------------------------------------------
// Dashboard analytics
// ----------------------------------------------------------------------------

export interface DashboardStats {
  totalCases: number;
  fatalAccidents: number;
  nonFatalAccidents: number;
  propertyDamage: number;
  nonInjuryAccidents: number;
  totalInjured: number;
  totalDeaths: number;
  blackSpotCases: number;
  hitAndRunCases: number;
}
