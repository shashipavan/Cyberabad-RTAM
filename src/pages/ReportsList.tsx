import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowDownUp,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileSpreadsheet,
  Filter,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import {
  ACCIDENT_TYPES,
  ACCUSED_VEHICLES,
  CASE_STATUS,
  LO_DIVISIONS,
  POLICE_STATIONS,
  PRIMARY_CAUSES,
  ROAD_TYPES,
  TIME_GROUPS,
  VICTIM_VEHICLES,
  YES_NO,
} from "@/lib/formSchema";
import { exportReportsToExcel, exportSingleReport } from "@/lib/excel";
import { computeReportCompletion } from "@/lib/analytics";
import type { AccidentReport } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

type SortKey =
  | "id"
  | "dateOfOccurrence"
  | "policeStation"
  | "accidentType"
  | "totalDeaths"
  | "status";

const PAGE_SIZES = ["10", "25", "50"];

const COMPLETION_STATUSES = ["Pending", "Completed"];

// Union of both vehicle-type lists (accused vehicles differ slightly from
// victim vehicles), deduplicated, for a single combined "Vehicle Type" filter.
const VEHICLE_TYPES = Array.from(new Set([...ACCUSED_VEHICLES, ...VICTIM_VEHICLES])).sort();

export default function ReportsList() {
  const navigate = useNavigate();
  const { user, isAdmin, isOfficer } = useAuth();
  const { reports, deleteReport } = useData();

  const [query, setQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [station, setStation] = useState("");
  const [roadType, setRoadType] = useState("");
  const [type, setType] = useState("");
  const [io, setIo] = useState("");
  const [crimeNo, setCrimeNo] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [blackSpot, setBlackSpot] = useState("");
  const [primaryCause, setPrimaryCause] = useState("");
  const [timeGroup, setTimeGroup] = useState("");
  const [vehicleType, setVehicleType] = useState("");
  const [division, setDivision] = useState("");
  const [caseStatus, setCaseStatus] = useState("");
  const [completionStatus, setCompletionStatus] = useState("");

  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({
    key: "dateOfOccurrence",
    dir: "desc",
  });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState("10");

  // Row Level Security already scopes what comes back for every role:
  // admins get everything, users/officers get every report filed under
  // their own assigned Law & Order Division. No extra client-side
  // filtering needed — `reports` already IS the correctly-scoped set.
  const scoped = reports;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scoped.filter((r) => {
      const d = r.data || {};
      if (q) {
        const hay = [
          r.id,
          d.crimeNumber,
          d.policeStation,
          d.investigatingOfficer,
          d.placeOfAccident,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (station && d.policeStation !== station) return false;
      if (roadType && d.roadType !== roadType) return false;
      if (type && d.accidentType !== type) return false;
      if (io && !String(d.investigatingOfficer || "").toLowerCase().includes(io.toLowerCase()))
        return false;
      if (crimeNo && !String(d.crimeNumber || "").toLowerCase().includes(crimeNo.toLowerCase()))
        return false;
      if (blackSpot && d.blackSpot !== blackSpot) return false;
      if (primaryCause && d.primaryCause !== primaryCause) return false;
      if (timeGroup && d.timeGroup !== timeGroup) return false;
      if (vehicleType && d.accusedVehicle !== vehicleType && d.victimVehicle !== vehicleType)
        return false;
      if (division && d.loDivision !== division) return false;
      if (caseStatus && d.caseStatus !== caseStatus) return false;
      if (completionStatus && computeReportCompletion(r) !== completionStatus) return false;
      const date = d.dateOfOccurrence || "";
      if (from && date < from) return false;
      if (to && date > to) return false;
      return true;
    });
  }, [
    scoped,
    query,
    station,
    roadType,
    type,
    io,
    crimeNo,
    from,
    to,
    blackSpot,
    primaryCause,
    timeGroup,
    vehicleType,
    division,
    caseStatus,
    completionStatus,
  ]);

  const sorted = useMemo(() => {
    const arr = [...filtered];
    arr.sort((a, b) => {
      let av: any;
      let bv: any;
      if (sort.key === "id" || sort.key === "status") {
        av = (a as any)[sort.key];
        bv = (b as any)[sort.key];
      } else if (sort.key === "totalDeaths") {
        av = Number(a.data?.totalDeaths || 0);
        bv = Number(b.data?.totalDeaths || 0);
      } else {
        av = a.data?.[sort.key] || "";
        bv = b.data?.[sort.key] || "";
      }
      if (av < bv) return sort.dir === "asc" ? -1 : 1;
      if (av > bv) return sort.dir === "asc" ? 1 : -1;
      return 0;
    });
    return arr;
  }, [filtered, sort]);

  const size = Number(pageSize);
  const totalPages = Math.max(1, Math.ceil(sorted.length / size));
  const pageItems = sorted.slice((page - 1) * size, page * size);

  useEffect(() => {
    setPage(1);
  }, [
    query,
    station,
    roadType,
    type,
    io,
    crimeNo,
    from,
    to,
    blackSpot,
    primaryCause,
    timeGroup,
    vehicleType,
    division,
    caseStatus,
    completionStatus,
    pageSize,
  ]);

  const activeFilters = [
    station,
    roadType,
    type,
    io,
    crimeNo,
    from,
    to,
    blackSpot,
    primaryCause,
    timeGroup,
    vehicleType,
    division,
    caseStatus,
    completionStatus,
  ].filter(Boolean).length;

  const clearFilters = () => {
    setStation("");
    setRoadType("");
    setType("");
    setIo("");
    setCrimeNo("");
    setFrom("");
    setTo("");
    setBlackSpot("");
    setPrimaryCause("");
    setTimeGroup("");
    setVehicleType("");
    setDivision("");
    setCaseStatus("");
    setCompletionStatus("");
  };

  const toggleSort = (key: SortKey) => {
    setSort((s) =>
      s.key === key
        ? { key, dir: s.dir === "asc" ? "desc" : "asc" }
        : { key, dir: "asc" }
    );
  };

  const handleDelete = async (r: AccidentReport) => {
    if (
      window.confirm(
        `Move report ${r.id} to the Recycle Bin? It can be restored by an admin within 10 days, after which it's permanently deleted.`
      )
    ) {
      await deleteReport(r.id);
    }
  };

  const typeTone = (t?: string) =>
    t === "Fatal" ? "red" : t === "Non-Fatal" ? "amber" : t === "Non-Injury" ? "gray" : "green";

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Accident Reports</h2>
          <p className="text-sm text-slate-500">
            {sorted.length} report{sorted.length === 1 ? "" : "s"}
            {isAdmin
              ? " (all divisions)"
              : ` (${
                  user?.divisions && user.divisions.length > 0
                    ? user.divisions.join(", ")
                    : "your division"
                })`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() =>
              filtered.length
                ? exportReportsToExcel(filtered, "rtam-filtered-reports.xlsx")
                : alert("No reports to export.")
            }
          >
            <FileSpreadsheet size={17} />
            Export Filtered
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              scoped.length
                ? exportReportsToExcel(scoped, "rtam-all-reports.xlsx")
                : alert("No reports to export.")
            }
          >
            <Download size={17} />
            Export All
          </Button>
          {!isOfficer && (
            <Button onClick={() => navigate("/reports/new")}>
              <Plus size={17} />
              New Report
            </Button>
          )}
        </div>
      </div>

      {/* Search + filters */}
      <Card>
        <CardContent className="space-y-4 p-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <Input
                className="pl-10"
                placeholder="Search by Report ID, crime number, station, officer or place..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <Button
              variant={showFilters ? "primary" : "outline"}
              onClick={() => setShowFilters((s) => !s)}
            >
              <Filter size={17} />
              Filters
              {activeFilters > 0 && (
                <span className="ml-1 rounded-full bg-white/20 px-1.5 text-xs">
                  {activeFilters}
                </span>
              )}
            </Button>
          </div>

          {showFilters && (
            <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <Label className="mb-1">Police Station</Label>
                <Select
                  options={POLICE_STATIONS}
                  placeholder="All stations"
                  value={station}
                  onChange={(e) => setStation(e.target.value)}
                />
              </div>
              <div>
                <Label className="mb-1">Road Type</Label>
                <Select
                  options={ROAD_TYPES}
                  placeholder="All road types"
                  value={roadType}
                  onChange={(e) => setRoadType(e.target.value)}
                />
              </div>
              <div>
                <Label className="mb-1">Accident Type</Label>
                <Select
                  options={ACCIDENT_TYPES}
                  placeholder="All types"
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                />
              </div>
              <div>
                <Label className="mb-1">Investigating Officer</Label>
                <Input
                  placeholder="Officer name"
                  value={io}
                  onChange={(e) => setIo(e.target.value)}
                />
              </div>
              <div>
                <Label className="mb-1">Crime Number</Label>
                <Input
                  placeholder="e.g. 123/2026"
                  value={crimeNo}
                  onChange={(e) => setCrimeNo(e.target.value)}
                />
              </div>
              <div>
                <Label className="mb-1">From Date</Label>
                <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
              </div>
              <div>
                <Label className="mb-1">To Date</Label>
                <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
              </div>
              <div>
                <Label className="mb-1">Black Spot</Label>
                <Select
                  options={YES_NO}
                  placeholder="All"
                  value={blackSpot}
                  onChange={(e) => setBlackSpot(e.target.value)}
                />
              </div>
              <div>
                <Label className="mb-1">Primary Cause of Accident</Label>
                <Select
                  options={PRIMARY_CAUSES}
                  placeholder="All causes"
                  value={primaryCause}
                  onChange={(e) => setPrimaryCause(e.target.value)}
                />
              </div>
              <div>
                <Label className="mb-1">Time Group</Label>
                <Select
                  options={TIME_GROUPS}
                  placeholder="All time groups"
                  value={timeGroup}
                  onChange={(e) => setTimeGroup(e.target.value)}
                />
              </div>
              <div>
                <Label className="mb-1">Vehicle Type</Label>
                <Select
                  options={VEHICLE_TYPES}
                  placeholder="All vehicle types"
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value)}
                />
              </div>
              <div>
                <Label className="mb-1">Division</Label>
                <Select
                  options={LO_DIVISIONS}
                  placeholder="All divisions"
                  value={division}
                  onChange={(e) => setDivision(e.target.value)}
                />
              </div>
              <div>
                <Label className="mb-1">Case Status</Label>
                <Select
                  options={CASE_STATUS}
                  placeholder="All statuses"
                  value={caseStatus}
                  onChange={(e) => setCaseStatus(e.target.value)}
                />
              </div>
              <div>
                <Label className="mb-1">Completion Status</Label>
                <Select
                  options={COMPLETION_STATUSES}
                  placeholder="All"
                  value={completionStatus}
                  onChange={(e) => setCompletionStatus(e.target.value)}
                />
              </div>
              <div className="flex items-end">
                {activeFilters > 0 && (
                  <Button variant="ghost" onClick={clearFilters} className="w-full">
                    <X size={16} />
                    Clear filters
                  </Button>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <Th label="Report ID" k="id" sort={sort} onSort={toggleSort} />
                <Th label="Date" k="dateOfOccurrence" sort={sort} onSort={toggleSort} />
                <Th label="Police Station" k="policeStation" sort={sort} onSort={toggleSort} />
                <th className="px-4 py-3">Crime No.</th>
                <Th label="Type" k="accidentType" sort={sort} onSort={toggleSort} />
                <Th label="Deaths" k="totalDeaths" sort={sort} onSort={toggleSort} />
                <Th label="Status" k="status" sort={sort} onSort={toggleSort} />
                <th className="px-4 py-3">Completion</th>
                <th className="px-4 py-3 text-center">Edits</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageItems.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-12 text-center text-slate-400">
                    No reports match your search.
                  </td>
                </tr>
              ) : (
                pageItems.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-gov-700">
                      <Link to={`/reports/${r.id}`} className="hover:underline">
                        {r.id}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {formatDate(r.data?.dateOfOccurrence)}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {r.data?.policeStation || "-"}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {r.data?.crimeNumber || "-"}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={typeTone(r.data?.accidentType)}>
                        {r.data?.accidentType || "-"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-center font-semibold text-slate-700">
                      {r.data?.totalDeaths || 0}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={r.status === "submitted" ? "green" : "amber"}>
                        {r.status === "submitted" ? "Submitted" : "Draft"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      {(() => {
                        const completion = computeReportCompletion(r);
                        return (
                          <Badge tone={completion === "Completed" ? "green" : "red"}>
                            {completion}
                          </Badge>
                        );
                      })()}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        title={`Edited ${r.editCount || 0} time${
                          (r.editCount || 0) === 1 ? "" : "s"
                        }`}
                        className="inline-flex min-w-[1.75rem] items-center justify-center rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600"
                      >
                        {r.editCount || 0}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <IconBtn title="View" onClick={() => navigate(`/reports/${r.id}`)}>
                          <Eye size={16} />
                        </IconBtn>
                        {(isAdmin ||
                          r.createdBy === user?.id ||
                          (!isOfficer &&
                            !!r.data?.loDivision &&
                            user?.divisions?.includes(r.data.loDivision))) && (
                          <IconBtn title="Edit" onClick={() => navigate(`/reports/${r.id}/edit`)}>
                            <Pencil size={16} />
                          </IconBtn>
                        )}
                        <IconBtn title="Export to Excel" onClick={() => exportSingleReport(r)}>
                          <FileSpreadsheet size={16} />
                        </IconBtn>
                        {isAdmin && (
                          <IconBtn title="Delete" danger onClick={() => handleDelete(r)}>
                            <Trash2 size={16} />
                          </IconBtn>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 sm:flex-row">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <span>Rows per page</span>
            <select
              className="rounded-md border border-slate-300 bg-white px-2 py-1 text-sm"
              value={pageSize}
              onChange={(e) => setPageSize(e.target.value)}
            >
              {PAGE_SIZES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-3 text-sm text-slate-600">
            <span>
              Page {page} of {totalPages}
            </span>
            <div className="flex gap-1">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft size={16} />
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                <ChevronRight size={16} />
              </Button>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

function Th({
  label,
  k,
  sort,
  onSort,
}: {
  label: string;
  k: SortKey;
  sort: { key: SortKey; dir: "asc" | "desc" };
  onSort: (k: SortKey) => void;
}) {
  const active = sort.key === k;
  return (
    <th className="px-4 py-3">
      <button
        onClick={() => onSort(k)}
        className={cn(
          "inline-flex items-center gap-1 font-semibold uppercase hover:text-gov-700",
          active && "text-gov-700"
        )}
      >
        {label}
        <ArrowDownUp size={12} className={cn(active ? "opacity-100" : "opacity-30")} />
      </button>
    </th>
  );
}

function IconBtn({
  children,
  onClick,
  title,
  danger,
}: {
  children: React.ReactNode;
  onClick: () => void;
  title: string;
  danger?: boolean;
}) {
  return (
    <button
      title={title}
      onClick={onClick}
      className={cn(
        "rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-100",
        danger ? "hover:bg-red-50 hover:text-red-600" : "hover:text-gov-700"
      )}
    >
      {children}
    </button>
  );
}
