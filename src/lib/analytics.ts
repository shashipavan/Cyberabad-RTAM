import type { AccidentReport, DashboardStats } from "./types";
import { FORM_SECTIONS, getCompletionStatus } from "./formSchema";
import { toNum } from "./utils";

// ============================================================================
// Dashboard analytics derived entirely from report data.
// ============================================================================

export function computeStats(reports: AccidentReport[]): DashboardStats {
  const stats: DashboardStats = {
    totalCases: reports.length,
    fatalAccidents: 0,
    nonFatalAccidents: 0,
    propertyDamage: 0,
    nonInjuryAccidents: 0,
    totalInjured: 0,
    totalDeaths: 0,
    blackSpotCases: 0,
    hitAndRunCases: 0,
  };

  for (const r of reports) {
    const d = r.data || {};
    const type = String(d.accidentType || "").toLowerCase();
    if (type === "fatal") stats.fatalAccidents++;
    else if (type === "non-fatal") stats.nonFatalAccidents++;
    else if (type === "property damage") stats.propertyDamage++;
    else if (type === "non-injury") stats.nonInjuryAccidents++;

    stats.totalInjured += toNum(d.totalInjured);
    stats.totalDeaths += toNum(d.totalDeaths);

    if (String(d.blackSpot).toLowerCase() === "yes") stats.blackSpotCases++;

    const isHitRun =
      String(d.hitAndRun).toLowerCase() === "yes" ||
      String(d.detailedNatureOfAccident || "").includes("HIT AND RUN");
    if (isHitRun) stats.hitAndRunCases++;
  }

  return stats;
}

/** Filter reports by accident date (inclusive). Empty bounds are ignored. */
export function filterByDateRange(
  reports: AccidentReport[],
  from?: string,
  to?: string
): AccidentReport[] {
  if (!from && !to) return reports;
  return reports.filter((r) => {
    const date = r.data?.dateOfOccurrence;
    if (!date) return false;
    if (from && date < from) return false;
    if (to && date > to) return false;
    return true;
  });
}

const MONTH_LABELS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

export interface MonthlyPoint {
  month: string;
  Fatal: number;
  "Non-Fatal": number;
  "Property Damage": number;
  "Non-Injury": number;
  total: number;
}

/** Group reports by calendar month for the trend chart. */
export function groupByMonth(reports: AccidentReport[]): MonthlyPoint[] {
  const map = new Map<string, MonthlyPoint>();
  for (const r of reports) {
    const date: string = r.data?.dateOfOccurrence || r.createdAt?.slice(0, 10);
    if (!date) continue;
    const d = new Date(date);
    if (isNaN(d.getTime())) continue;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = `${MONTH_LABELS[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`;
    if (!map.has(key)) {
      map.set(key, {
        month: label,
        Fatal: 0,
        "Non-Fatal": 0,
        "Property Damage": 0,
        "Non-Injury": 0,
        total: 0,
      });
    }
    const point = map.get(key)!;
    const type = r.data?.accidentType;
    if (type === "Fatal") point.Fatal++;
    else if (type === "Non-Fatal") point["Non-Fatal"]++;
    else if (type === "Property Damage") point["Property Damage"]++;
    else if (type === "Non-Injury") point["Non-Injury"]++;
    point.total++;
  }
  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, v]) => v);
}

export interface CountPoint {
  name: string;
  value: number;
}

/** Generic top-N grouping by a report.data field. */
export function groupByField(
  reports: AccidentReport[],
  field: string,
  topN = 8
): CountPoint[] {
  const map = new Map<string, number>();
  for (const r of reports) {
    const v = r.data?.[field];
    if (v === undefined || v === null || v === "") continue;
    const key = String(v);
    map.set(key, (map.get(key) || 0) + 1);
  }
  return Array.from(map.entries())
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, topN);
}

/**
 * Groups by a report.data field, but returns every category from `order` in
 * that fixed sequence (zero-filled if absent) instead of sorting by count —
 * for categories with a natural chronological/logical order (time-of-day
 * buckets, days of the week) where frequency-sorting would obscure the
 * pattern that actually matters.
 */
export function groupByOrderedField(
  reports: AccidentReport[],
  field: string,
  order: string[]
): CountPoint[] {
  const counts = new Map<string, number>(order.map((o) => [o, 0]));
  for (const r of reports) {
    const v = r.data?.[field];
    if (v === undefined || v === null || v === "") continue;
    const key = String(v);
    if (counts.has(key)) counts.set(key, (counts.get(key) || 0) + 1);
  }
  return order.map((name) => ({ name, value: counts.get(name) || 0 }));
}

export interface SeverityBreakdownPoint {
  name: string;
  Fatal: number;
  "Non-Fatal": number;
  "Property Damage": number;
  "Non-Injury": number;
}

/**
 * Groups reports by a category field (e.g. road type) with a Fatal /
 * Non-Fatal / Property Damage / Non-Injury breakdown per category — reveals
 * which categories skew more dangerous, not just which are most frequent.
 */
export function groupBySeverity(
  reports: AccidentReport[],
  field: string,
  topN = 8
): SeverityBreakdownPoint[] {
  const map = new Map<string, SeverityBreakdownPoint>();
  for (const r of reports) {
    const v = r.data?.[field];
    if (v === undefined || v === null || v === "") continue;
    const key = String(v);
    if (!map.has(key)) {
      map.set(key, {
        name: key,
        Fatal: 0,
        "Non-Fatal": 0,
        "Property Damage": 0,
        "Non-Injury": 0,
      });
    }
    const point = map.get(key)!;
    const type = r.data?.accidentType;
    if (type === "Fatal") point.Fatal++;
    else if (type === "Non-Fatal") point["Non-Fatal"]++;
    else if (type === "Property Damage") point["Property Damage"]++;
    else if (type === "Non-Injury") point["Non-Injury"]++;
  }
  return Array.from(map.values())
    .sort((a, b) => {
      const totalA = a.Fatal + a["Non-Fatal"] + a["Property Damage"] + a["Non-Injury"];
      const totalB = b.Fatal + b["Non-Fatal"] + b["Property Damage"] + b["Non-Injury"];
      return totalB - totalA;
    })
    .slice(0, topN);
}

// ============================================================================
// Completion status — derived automatically from the report's own data, not
// stored as a column. See getCompletionStatus in formSchema.ts for the
// actual rule (every field in Sections 1, 2, 3 & 6, excluding read-only /
// not-applicable ones). Kept as a thin wrapper here so existing call sites
// (ReportsList, ReportView) don't need to change their import.
// ============================================================================

export type CompletionStatus = "Pending" | "Completed";

export function computeReportCompletion(report: AccidentReport): CompletionStatus {
  return getCompletionStatus(report.data);
}
