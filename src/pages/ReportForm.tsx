import { useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  FileText,
  Loader2,
  MapPin,
  Save,
  Send,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import {
  ALL_FIELDS,
  BLACK_SPOT_MAPPING,
  FORM_SECTIONS,
  MANDATORY_FIELDS,
  MONTHS,
  SECTION_LAW_TO_ACCIDENT_TYPE,
  SECTION_LAW_TO_HEAD,
  STATIONS_BY_LO_DIVISION,
  TIME_GROUPS,
  TRAFFIC_PS_MAPPING,
  WEEKDAYS,
} from "@/lib/formSchema";
import type { FieldDef } from "@/lib/types";
import { cn, formatDateTime } from "@/lib/utils";
import { FormField } from "@/components/FormField";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const ACCENT_BAR: Record<string, string> = {
  gov: "from-gov-50 to-white",
  emerald: "from-emerald-50 to-white",
  red: "from-red-50 to-white",
  amber: "from-amber-50 to-white",
  lime: "from-lime-50 to-white",
  violet: "from-violet-50 to-white",
  sky: "from-sky-50 to-white",
};

/** Derives the "Age of Vehicle" bracket from a manufacture year. */
function vehicleAgeFromYear(year: any): string {
  const y = parseInt(year, 10);
  const currentYear = new Date().getFullYear();
  if (!y || isNaN(y) || y < 1900 || y > currentYear) return "";
  const age = currentYear - y;
  if (age < 5) return "LESS THAN 5 YEARS";
  if (age <= 10) return "5 - 10 YEARS";
  if (age <= 15) return "10.1 - 15 YEARS";
  return "> 15 YEARS";
}

/** Derives the 3-hour "Time Group" bucket from a "HH:MM" time-of-day value. */
function timeGroupFromTime(time: string): string {
  if (!time) return "";
  const hour = parseInt(time.split(":")[0], 10);
  if (isNaN(hour)) return "";
  if (hour >= 6 && hour < 9) return TIME_GROUPS[0];
  if (hour >= 9 && hour < 12) return TIME_GROUPS[1];
  if (hour >= 12 && hour < 15) return TIME_GROUPS[2];
  if (hour >= 15 && hour < 18) return TIME_GROUPS[3];
  if (hour >= 18 && hour < 21) return TIME_GROUPS[4];
  if (hour >= 21 && hour < 24) return TIME_GROUPS[5];
  if (hour >= 0 && hour < 3) return TIME_GROUPS[6];
  return TIME_GROUPS[7]; // 3-6
}

/** Derives the weekday name (e.g. "Monday") from a "YYYY-MM-DD" date value. */
function dayOfWeekFromDate(date: string): string {
  if (!date) return "";
  // Parse as a local date (not UTC) so the weekday matches what the officer
  // actually selected, regardless of timezone.
  const [y, m, d] = date.split("-").map(Number);
  if (!y || !m || !d) return "";
  const parsed = new Date(y, m - 1, d);
  if (isNaN(parsed.getTime())) return "";
  return WEEKDAYS[parsed.getDay()];
}

/** Derives the month name (e.g. "August") from a "YYYY-MM-DD" date value. */
function monthFromDate(date: string): string {
  if (!date) return "";
  const [y, m, d] = date.split("-").map(Number);
  if (!y || !m || !d) return "";
  const parsed = new Date(y, m - 1, d);
  if (isNaN(parsed.getTime())) return "";
  return MONTHS[parsed.getMonth()];
}

export default function ReportForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin, isOfficer } = useAuth();
  const { getReport, createReport, updateReport, autosaveReport } = useData();

  const editing = Boolean(id);
  const existing = id ? getReport(id) : undefined;

  const [formData, setFormData] = useState<Record<string, any>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [expanded, setExpanded] = useState<Set<string>>(
    new Set(FORM_SECTIONS.map((s) => s.id))
  );
  const [banner, setBanner] = useState<{ type: "error" | "ok"; msg: string } | null>(
    null
  );
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState("");

  const handleUseMyLocation = () => {
    if (!("geolocation" in navigator)) {
      setLocationError("Geolocation isn't supported by this browser.");
      return;
    }
    setLocationError("");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setFormData((prev) => ({
          ...prev,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6),
        }));
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        setLocationError(
          err.code === err.PERMISSION_DENIED
            ? "Location permission denied. Enable it in your browser settings, or enter coordinates manually."
            : "Couldn't get your location. Try again or enter coordinates manually."
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // --- Autosave-as-draft (every 7s), so an accidental refresh never loses
  // in-progress work. Runs silently: no navigation away, no validation, no
  // banner. Refs avoid stale closures inside the interval and avoid
  // re-registering the timer on every keystroke.
  const formDataRef = useRef(formData);
  const reportIdRef = useRef<string | undefined>(id);
  const lastSavedJsonRef = useRef<string>("{}");
  const savingRef = useRef(false);
  const initializedRef = useRef(false);
  const [autosaveState, setAutosaveState] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);

  useEffect(() => {
    formDataRef.current = formData;
  }, [formData]);

  // Load the existing report's data into the form exactly once. (Not on
  // every `existing` change — autosave itself updates `existing` in
  // context as it writes, and re-running this would clobber whatever the
  // officer is actively typing.)
  useEffect(() => {
    if (!initializedRef.current && editing && existing) {
      setFormData(existing.data || {});
      lastSavedJsonRef.current = JSON.stringify(existing.data || {});
      reportIdRef.current = existing.id;
      initializedRef.current = true;
    }
  }, [editing, existing]);

  useEffect(() => {
    if (isOfficer) return; // read-only accounts never autosave
    const timer = setInterval(async () => {
      if (savingRef.current) return;
      const currentJson = JSON.stringify(formDataRef.current);
      if (currentJson === "{}" || currentJson === lastSavedJsonRef.current) {
        return; // nothing typed, or nothing changed since the last save
      }
      savingRef.current = true;
      setAutosaveState("saving");
      try {
        if (!reportIdRef.current) {
          // First autosave of a brand-new report: create it as a draft so
          // there's something to recover even if the tab closes entirely.
          const result = await createReport(formDataRef.current, "draft");
          if (result.ok && result.id) {
            reportIdRef.current = result.id;
            lastSavedJsonRef.current = currentJson;
            setAutosaveState("saved");
            setLastSavedAt(Date.now());
            // Silently sync the URL so a refresh reloads this exact draft
            // instead of opening a blank "new report" form.
            navigate(`/reports/${result.id}/edit`, { replace: true });
          } else {
            setAutosaveState("error");
          }
        } else {
          // Patch data only — never touches status or the edit-count.
          const result = await autosaveReport(reportIdRef.current, formDataRef.current);
          if (result.ok) {
            lastSavedJsonRef.current = currentJson;
            setAutosaveState("saved");
            setLastSavedAt(Date.now());
          } else {
            setAutosaveState("error");
          }
        }
      } catch {
        setAutosaveState("error");
      } finally {
        savingRef.current = false;
      }
    }, 7000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOfficer]);

  // Guard: editing a report you don't own, and it isn't in any of your
  // assigned Law & Order Divisions (and you aren't admin), is blocked.
  // Mirrors the reports_update RLS policy on the server.
  const forbidden = useMemo(() => {
    if (!editing) return false;
    if (!existing) return true;
    if (isAdmin || existing.createdBy === user?.id) return false;
    const division = existing.data?.loDivision;
    return !division || !user?.divisions?.includes(division);
  }, [editing, existing, isAdmin, user]);

  // Officers are strictly read-only — never allowed to create or edit reports,
  // even if they navigate to the URL directly.
  if (isOfficer) {
    return <Navigate to="/reports" replace />;
  }

  if (editing && (!existing || forbidden)) {
    return (
      <div className="mx-auto max-w-2xl rounded-xl border border-slate-200 bg-white p-8 text-center shadow-card">
        <AlertCircle className="mx-auto mb-3 text-red-500" size={40} />
        <h2 className="text-lg font-bold text-slate-800">
          {existing ? "Access denied" : "Report not found"}
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          {existing
            ? "You can only edit reports within your assigned Law & Order Division(s)."
            : "The report you are trying to edit does not exist."}
        </p>
        <Button className="mt-4" onClick={() => navigate("/reports")}>
          Back to Reports
        </Button>
      </div>
    );
  }

  const handleChange = (field: FieldDef, value: any) => {
    setFormData((prev) => {
      const next = { ...prev, [field.name]: value };
      // Auto-fill head of crime + accident type from section of law.
      if (field.name === "sectionOfLaw") {
        next.headOfCrime = SECTION_LAW_TO_HEAD[value] || "";
        if (!prev.accidentType || prev.accidentType === "") {
          next.accidentType = SECTION_LAW_TO_ACCIDENT_TYPE[value] || "";
        }
      }
      // Law & Order Division is now selected directly (Section 1), and the
      // Police Station dropdown is filtered to that division's stations (see
      // the render loop below). If the division changes, the previously
      // picked station (and everything derived from it) may no longer be
      // valid, so clear it.
      if (field.name === "loDivision") {
        next.policeStation = "";
        next.trafficPS = "";
        next.loZone = "";
        next.trafficDivision = "";
        next.trafficZone = "";
        next.psDistrict = "";
        next.blackSpotRange = "";
      }
      // Auto-fill Traffic PS / L&O Zone / Traffic zone-division fields from
      // the selected Police Station (sourced from Traffic_PS_Mapping.xlsx).
      if (field.name === "policeStation") {
        const mapping = TRAFFIC_PS_MAPPING[value];
        next.trafficPS = mapping?.trafficPS || "";
        next.loZone = mapping?.loZone || "";
        next.trafficDivision = mapping?.trafficDivision || "";
        next.trafficZone = mapping?.trafficZone || "";
        next.psDistrict = mapping?.district || "";
        // The previously-picked black spot range may not belong to the
        // newly-selected station's list — clear it rather than leave a
        // mismatched value behind.
        if (prev.blackSpotRange) next.blackSpotRange = "";
      }
      // Hide/reset the black spot range whenever "Is this a Black Spot?"
      // is answered anything other than Yes.
      if (field.name === "blackSpot" && value !== "Yes") {
        next.blackSpotRange = "";
      }
      // Auto-derive Age of Vehicle from the entered manufacture year.
      if (field.name === "accusedVehicleYear") {
        next.accusedVehicleAge = vehicleAgeFromYear(value);
      }
      if (field.name === "victimVehicleYear") {
        next.victimVehicleAge = vehicleAgeFromYear(value);
      }
      // Auto-derive the weekday name and month from Date of Occurrence.
      if (field.name === "dateOfOccurrence") {
        next.dayOfOccurrence = dayOfWeekFromDate(value);
        next.monthOfReport = monthFromDate(value);
      }
      // Auto-derive the 3-hour Time Group from Time of Occurrence.
      if (field.name === "timeOfOccurrence") {
        next.timeGroup = timeGroupFromTime(value);
      }
      return next;
    });
    if (errors[field.name]) {
      setErrors((e) => {
        const c = { ...e };
        delete c[field.name];
        return c;
      });
    }
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    for (const name of MANDATORY_FIELDS) {
      const field = ALL_FIELDS.find((f) => f.name === name);
      // Conditionally disabled fields (e.g. accused fields when "Accused
      // Details" is Unknown) are never treated as missing, even if marked
      // required — they're not applicable to this report.
      if (field?.disabledWhen?.(formData)) continue;
      const v = formData[name];
      if (v === undefined || v === null || String(v).trim() === "") {
        errs[name] = "This field is required";
      }
    }
    return errs;
  };

  const toggle = (sid: string) =>
    setExpanded((prev) => {
      const n = new Set(prev);
      n.has(sid) ? n.delete(sid) : n.add(sid);
      return n;
    });

  const persist = (status: "draft" | "submitted") => {
    return editing
      ? updateReport(id!, formData, status)
      : createReport(formData, status);
  };

  const handleSaveDraft = async () => {
    const result = await persist("draft");
    if (result.ok) {
      setBanner({ type: "ok", msg: "Draft saved successfully." });
      navigate(`/reports/${result.id}`);
    } else {
      setBanner({ type: "error", msg: result.error || "Failed to save draft." });
    }
  };

  const handleSubmit = async () => {
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      // Expand any section containing an error so it's visible.
      const errSections = new Set(expanded);
      for (const s of FORM_SECTIONS) {
        if (s.fields.some((f) => errs[f.name])) errSections.add(s.id);
      }
      setExpanded(errSections);
      setBanner({
        type: "error",
        msg: `Please complete ${Object.keys(errs).length} mandatory field(s) before submitting.`,
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const result = await persist("submitted");
    if (result.ok) {
      navigate(`/reports/${result.id}`);
    } else {
      setBanner({ type: "error", msg: result.error || "Failed to submit." });
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gov-50">
            <FileText className="text-gov-600" size={22} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-800">
              {editing ? "Edit Accident Report" : "New Accident Investigation Report"}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-mono font-semibold text-gov-700">
                {editing ? existing!.id : "ID auto-generated on save"}
              </span>
              {editing && (
                <>
                  <Badge tone={existing!.status === "submitted" ? "green" : "amber"}>
                    {existing!.status === "submitted" ? "Submitted" : "Draft"}
                  </Badge>
                  <span>· Created {formatDateTime(existing!.createdAt)}</span>
                  <span>· Updated {formatDateTime(existing!.updatedAt)}</span>
                </>
              )}
              {autosaveState !== "idle" && (
                <span
                  className={cn(
                    "flex items-center gap-1 font-medium",
                    autosaveState === "error" ? "text-amber-600" : "text-slate-400"
                  )}
                >
                  {autosaveState === "saving" && (
                    <>
                      <Loader2 size={12} className="animate-spin" />
                      Saving draft…
                    </>
                  )}
                  {autosaveState === "saved" && (
                    <>
                      <Save size={12} />
                      {lastSavedAt
                        ? `Autosaved at ${new Date(lastSavedAt).toLocaleTimeString("en-IN", {
                            hour: "2-digit",
                            minute: "2-digit",
                            second: "2-digit",
                          })}`
                        : "Autosaved"}
                    </>
                  )}
                  {autosaveState === "error" && (
                    <>
                      <AlertCircle size={12} />
                      Autosave failed — will retry
                    </>
                  )}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button variant="outline" onClick={handleSaveDraft}>
            <Save size={17} />
            Save Draft
          </Button>
          <Button onClick={handleSubmit}>
            <Send size={17} />
            Submit Report
          </Button>
        </div>
      </div>

      {banner && (
        <div
          className={cn(
            "flex items-start gap-2 rounded-lg border px-4 py-3 text-sm",
            banner.type === "error"
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-700"
          )}
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span>{banner.msg}</span>
        </div>
      )}

      {/* Sections */}
      {FORM_SECTIONS.map((section, idx) => {
        const isOpen = expanded.has(section.id);
        const errorCount = section.fields.filter((f) => errors[f.name]).length;
        return (
          <div
            key={section.id}
            className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card"
          >
            <button
              type="button"
              onClick={() => toggle(section.id)}
              className={cn(
                "flex w-full items-center justify-between bg-gradient-to-r px-5 py-4 text-left transition-colors",
                ACCENT_BAR[section.accent]
              )}
            >
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gov-700 text-xs font-bold text-white">
                  {idx + 1}
                </span>
                <h3 className="text-sm font-bold text-slate-800 sm:text-base">
                  {section.title.replace(/^Section \d+:\s*/, "")}
                </h3>
                {errorCount > 0 && (
                  <Badge tone="red">{errorCount} required</Badge>
                )}
              </div>
              {isOpen ? (
                <ChevronUp size={20} className="text-slate-500" />
              ) : (
                <ChevronDown size={20} className="text-slate-500" />
              )}
            </button>
            {isOpen && (
              <div className="border-t border-slate-100 p-5">
                {section.id === "location" && (
                  <div className="mb-4">
                    <button
                      type="button"
                      onClick={handleUseMyLocation}
                      disabled={locating}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {locating ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <MapPin size={14} />
                      )}
                      {locating ? "Getting location..." : "Get Coordinates"}
                    </button>
                    {locationError && (
                      <p className="mt-1.5 text-xs font-medium text-red-500">
                        {locationError}
                      </p>
                    )}
                  </div>
                )}
                <div className="grid grid-cols-1 gap-x-5 gap-y-4 md:grid-cols-2">
                  {section.fields
                    .filter(
                      (field) =>
                        field.name !== "blackSpotRange" || formData.blackSpot === "Yes"
                    )
                    .map((field) => {
                      let renderField = field;
                      if (field.name === "policeStation") {
                        renderField = {
                          ...field,
                          options: formData.loDivision
                            ? STATIONS_BY_LO_DIVISION[formData.loDivision] || []
                            : [],
                          placeholder: formData.loDivision
                            ? "Select station"
                            : "Select a Law & Order Division first",
                        };
                      }
                      if (field.name === "blackSpotRange") {
                        const stationSpots =
                          BLACK_SPOT_MAPPING[formData.policeStation] || [];
                        renderField = {
                          ...field,
                          options: formData.policeStation
                            ? [...stationSpots, "OTHER (SPECIFY)"]
                            : [],
                          placeholder: formData.policeStation
                            ? "Select the black spot stretch"
                            : "Select a Police Station in Section 1 first",
                        };
                      }
                      if (
                        isAdmin &&
                        (field.name === "latitude" || field.name === "longitude")
                      ) {
                        renderField = {
                          ...field,
                          readOnly: false,
                          placeholder:
                            field.name === "latitude" ? "17.4504" : "78.3808",
                          help: 'Admins can enter this manually. Regular users can only set it via "Get Coordinates".',
                        };
                      }
                      return (
                        <FormField
                          key={renderField.name}
                          field={renderField}
                          value={formData[renderField.name]}
                          onChange={(v) => handleChange(renderField, v)}
                          error={errors[renderField.name]}
                          disabled={field.disabledWhen?.(formData)}
                        />
                      );
                    })}
                </div>
              </div>
            )}
          </div>
        );
      })}

      {/* Bottom actions */}
      <div className="flex flex-col gap-3 pb-6 sm:flex-row">
        <Button
          variant="outline"
          className="flex-1"
          size="lg"
          onClick={() => navigate("/reports")}
        >
          Cancel
        </Button>
        <Button variant="outline" className="flex-1" size="lg" onClick={handleSaveDraft}>
          <Save size={18} />
          Save Draft
        </Button>
        <Button className="flex-1" size="lg" onClick={handleSubmit}>
          <Send size={18} />
          Submit Report
        </Button>
      </div>
    </div>
  );
}
