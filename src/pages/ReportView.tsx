import { useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  FileSpreadsheet,
  Pencil,
  Printer,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { FORM_SECTIONS } from "@/lib/formSchema";
import type { FieldDef } from "@/lib/types";
import { exportSingleReport } from "@/lib/excel";
import { computeReportCompletion } from "@/lib/analytics";
import { formatDateTime, pretty } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function ReportView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin, isOfficer } = useAuth();
  const { getReport, deleteReport } = useData();

  const report = id ? getReport(id) : undefined;

  // Row Level Security is the real gate here: admins, officers, and regular
  // users only ever receive reports Supabase already scoped to them (their
  // own Law & Order Division, or their own creations) — so if it loaded at
  // all, viewing it is legitimate.
  const allowed = Boolean(report);

  if (!report || !allowed) {
    return (
      <div className="mx-auto max-w-2xl rounded-xl border border-slate-200 bg-white p-8 text-center shadow-card">
        <AlertCircle className="mx-auto mb-3 text-red-500" size={40} />
        <h2 className="text-lg font-bold text-slate-800">
          {report ? "Access denied" : "Report not found"}
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          {report
            ? "You can only view reports within your assigned Law & Order Division."
            : "The requested report does not exist."}
        </p>
        <Button className="mt-4" onClick={() => navigate("/reports")}>
          Back to Reports
        </Button>
      </div>
    );
  }

  const canEdit =
    isAdmin ||
    report.createdBy === user?.id ||
    (!isOfficer &&
      !!report.data?.loDivision &&
      user?.divisions?.includes(report.data.loDivision));

  const handleDelete = async () => {
    if (window.confirm(`Delete report ${report.id}? This cannot be undone.`)) {
      await deleteReport(report.id);
      navigate("/reports");
    }
  };

  const formatValue = (field: FieldDef): string => {
    const v = report.data?.[field.name];
    if (field.type === "checkbox") return v ? "Yes" : "No";
    return pretty(v);
  };

  const typeTone =
    report.data?.accidentType === "Fatal"
      ? "red"
      : report.data?.accidentType === "Non-Fatal"
      ? "amber"
      : report.data?.accidentType === "Non-Injury"
      ? "gray"
      : "green";

  const completion = computeReportCompletion(report);

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-card">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <button
              onClick={() => navigate("/reports")}
              className="no-print mb-2 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-gov-700"
            >
              <ArrowLeft size={15} /> Back to reports
            </button>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-mono text-lg font-bold text-gov-800">
                {report.id}
              </h2>
              <Badge tone={report.status === "submitted" ? "green" : "amber"}>
                {report.status === "submitted" ? "Submitted" : "Draft"}
              </Badge>
              <Badge tone={completion === "Completed" ? "green" : "red"}>
                {completion}
              </Badge>
              <Badge tone={typeTone as any}>
                {report.data?.accidentType || "Unspecified"}
              </Badge>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Filed by {report.createdByName} · Created{" "}
              {formatDateTime(report.createdAt)} · Updated{" "}
              {formatDateTime(report.updatedAt)} · Edited{" "}
              {report.editCount || 0} time
              {(report.editCount || 0) === 1 ? "" : "s"} · Last Updated By{" "}
              {report.updatedByName || report.createdByName}
            </p>
          </div>
          <div className="no-print flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer size={16} /> Print
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => exportSingleReport(report)}
            >
              <FileSpreadsheet size={16} /> Excel
            </Button>
            {canEdit && (
              <Button
                size="sm"
                onClick={() => navigate(`/reports/${report.id}/edit`)}
              >
                <Pencil size={16} /> Edit
              </Button>
            )}
            {isAdmin && (
              <Button variant="danger" size="sm" onClick={handleDelete}>
                <Trash2 size={16} /> Delete
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Sections */}
      {FORM_SECTIONS.map((section, idx) => (
        <div
          key={section.id}
          className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card"
        >
          <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50 px-5 py-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gov-700 text-xs font-bold text-white">
              {idx + 1}
            </span>
            <h3 className="text-sm font-bold text-slate-800">
              {section.title.replace(/^Section \d+:\s*/, "")}
            </h3>
          </div>
          <dl className="grid grid-cols-1 gap-x-6 gap-y-0 p-5 sm:grid-cols-2">
            {section.fields.map((field) => (
              <div
                key={field.name}
                className={
                  field.colSpan === 2 || field.type === "textarea"
                    ? "sm:col-span-2 border-b border-slate-100 py-2.5"
                    : "border-b border-slate-100 py-2.5"
                }
              >
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  {field.label}
                </dt>
                <dd className="mt-0.5 whitespace-pre-wrap text-sm text-slate-800">
                  {formatValue(field)}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </div>
  );
}
