import type { AccidentReport } from "./types";
import { ALL_FIELDS } from "./formSchema";
import { formatDateTime } from "./utils";

// `xlsx` is heavy (~400 kB). It is dynamically imported so it only loads the
// first time the user actually exports, keeping the initial bundle lean.

// ============================================================================
// Excel (.xlsx) export. Produces a downloadable workbook with one row per
// report and a labelled column for every form field.
// ============================================================================

const META_HEADERS = [
  "Report ID",
  "Status",
  "Created By",
  "Created At",
  "Last Updated",
  "Edit Count",
];

function reportToRow(r: AccidentReport): Record<string, any> {
  const row: Record<string, any> = {
    "Report ID": r.id,
    Status: r.status === "submitted" ? "Submitted" : "Draft",
    "Created By": r.createdByName,
    "Created At": formatDateTime(r.createdAt),
    "Last Updated": formatDateTime(r.updatedAt),
    "Edit Count": r.editCount || 0,
  };
  for (const f of ALL_FIELDS) {
    const v = r.data[f.name];
    row[f.label] = Array.isArray(v) ? v.join("; ") : v ?? "";
  }
  return row;
}

function allHeaders(): string[] {
  return [...META_HEADERS, ...ALL_FIELDS.map((f) => f.label)];
}

/**
 * Export the supplied reports to a formatted .xlsx workbook and trigger a
 * direct browser download to the user's machine.
 */
export async function exportReportsToExcel(
  reports: AccidentReport[],
  filename = "rtam-reports.xlsx"
) {
  const XLSX = await import("xlsx");
  const headers = allHeaders();
  let ws: any;

  if (reports.length === 0) {
    // Header-only sheet so the user still gets a valid template.
    ws = XLSX.utils.aoa_to_sheet([headers]);
  } else {
    const rows = reports.map(reportToRow);
    ws = XLSX.utils.json_to_sheet(rows, { header: headers });
  }

  // Sensible, capped column widths for readability.
  ws["!cols"] = headers.map((h) => ({
    wch: Math.min(45, Math.max(14, h.length + 2)),
  }));
  ws["!freeze"] = { xSplit: 1, ySplit: 1 } as any;

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "RTAM Reports");
  XLSX.writeFile(wb, filename);
}

/** Convenience helper for exporting a single report with a descriptive name. */
export function exportSingleReport(report: AccidentReport) {
  return exportReportsToExcel([report], `${report.id}.xlsx`);
}
