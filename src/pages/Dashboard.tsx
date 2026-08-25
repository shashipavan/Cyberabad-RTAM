import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  CalendarRange,
  CarFront,
  Clock,
  Download,
  HeartPulse,
  MapPinned,
  Route,
  Skull,
  Table2,
  TriangleAlert,
  UserRoundX,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { LO_DIVISIONS, TIME_GROUPS, WEEKDAYS } from "@/lib/formSchema";
import {
  computeReportCompletion,
  computeStats,
  filterByDateRange,
  groupByField,
  groupByMonth,
  groupByOrderedField,
  groupBySeverity,
} from "@/lib/analytics";
import { exportReportsToExcel } from "@/lib/excel";
import { StatCard } from "@/components/StatCard";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const TYPE_COLORS = ["#dc2626", "#f59e0b", "#10b981", "#64748b"];
const BAR_COLORS = [
  "#1e4884", "#2a5fa8", "#4a7fc4", "#7fa8da",
  "#f59e0b", "#10b981", "#8b5cf6", "#0ea5e9",
];

export default function Dashboard() {
  const { user, isAdmin } = useAuth();
  const { reports } = useData();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  // Row Level Security already scopes what comes back for every role (see
  // ReportsList.tsx for the same pattern) — no extra client-side filtering.
  const scoped = reports;

  const filtered = useMemo(
    () => filterByDateRange(scoped, from, to),
    [scoped, from, to]
  );

  const stats = useMemo(() => computeStats(filtered), [filtered]);
  const monthly = useMemo(() => groupByMonth(filtered), [filtered]);
  const byStation = useMemo(
    () => groupByField(filtered, "policeStation", 8),
    [filtered]
  );
  const byCause = useMemo(
    () => groupByField(filtered, "primaryCause", 6),
    [filtered]
  );
  const byTimeGroup = useMemo(
    () => groupByOrderedField(filtered, "timeGroup", TIME_GROUPS),
    [filtered]
  );
  // Display Monday-first regardless of the Sunday-first WEEKDAYS array used
  // for date-math elsewhere (ReportForm's day-of-week derivation).
  const WEEKDAY_DISPLAY_ORDER = [...WEEKDAYS.slice(1), WEEKDAYS[0]];
  const byWeekday = useMemo(
    () => groupByOrderedField(filtered, "dayOfOccurrence", WEEKDAY_DISPLAY_ORDER),
    [filtered]
  );
  const byRoadTypeSeverity = useMemo(
    () => groupBySeverity(filtered, "roadType", 8),
    [filtered]
  );

  // Law & Order Division-wise Completed vs Pending case counts, for the
  // table below the charts — a quick per-division view of report backlog.
  const divisionSummary = useMemo(() => {
    const buckets = new Map<string, { completed: number; pending: number }>();
    for (const d of LO_DIVISIONS) buckets.set(d, { completed: 0, pending: 0 });
    const noDivision = { completed: 0, pending: 0 };
    for (const r of filtered) {
      const div = r.data?.loDivision as string | undefined;
      const bucket = div && buckets.has(div) ? buckets.get(div)! : noDivision;
      if (computeReportCompletion(r) === "Completed") bucket.completed++;
      else bucket.pending++;
    }
    const rows = LO_DIVISIONS.map((name) => ({ name, ...buckets.get(name)! }));
    if (noDivision.completed + noDivision.pending > 0) {
      rows.push({ name: "Not Set", ...noDivision });
    }
    return rows;
  }, [filtered]);

  const typeData = [
    { name: "Fatal", value: stats.fatalAccidents },
    { name: "Non-Fatal", value: stats.nonFatalAccidents },
    { name: "Property Damage", value: stats.propertyDamage },
    { name: "Non-Injury", value: stats.nonInjuryAccidents },
  ].filter((d) => d.value > 0);

  const handleExport = () => {
    if (filtered.length === 0) {
      alert("No reports in the current range to export.");
      return;
    }
    exportReportsToExcel(filtered, "rtam-dashboard-export.xlsx");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Dashboard</h2>
          <p className="text-sm text-slate-500">
            {isAdmin
              ? "Organisation-wide accident statistics"
              : `Statistics for ${
                  user?.divisions && user.divisions.length > 0
                    ? user.divisions.join(", ")
                    : "your"
                } division${user?.divisions && user.divisions.length > 1 ? "s" : ""}`}{" "}
            · {filtered.length} case{filtered.length === 1 ? "" : "s"}
          </p>
        </div>
        <Button variant="outline" onClick={handleExport}>
          <Download size={17} />
          Export (Excel)
        </Button>
      </div>

      {/* Date filter */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-end">
          <div className="flex items-center gap-2 text-slate-600">
            <CalendarRange size={18} className="text-gov-600" />
            <span className="text-sm font-semibold">Filter by date</span>
          </div>
          <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:max-w-md">
            <div>
              <Label htmlFor="from" className="mb-1">
                From
              </Label>
              <Input
                id="from"
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="to" className="mb-1">
                To
              </Label>
              <Input
                id="to"
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </div>
          </div>
          {(from || to) && (
            <Button
              variant="ghost"
              onClick={() => {
                setFrom("");
                setTo("");
              }}
            >
              Clear
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Cases" value={stats.totalCases} icon={Activity} accent="gov" />
        <StatCard label="Fatal Accidents" value={stats.fatalAccidents} icon={Skull} accent="red" />
        <StatCard label="Non-Fatal Accidents" value={stats.nonFatalAccidents} icon={CarFront} accent="amber" />
        <StatCard label="Property Damage" value={stats.propertyDamage} icon={TriangleAlert} accent="slate" />
        <StatCard label="Non-Injury" value={stats.nonInjuryAccidents} icon={CarFront} accent="emerald" />
        <StatCard label="Total Injured" value={stats.totalInjured} icon={HeartPulse} accent="violet" />
        <StatCard label="Total Deaths" value={stats.totalDeaths} icon={Skull} accent="red" />
        <StatCard label="Black Spot Cases" value={stats.blackSpotCases} icon={MapPinned} accent="emerald" />
        <StatCard label="Hit & Run Cases" value={stats.hitAndRunCases} icon={UserRoundX} accent="sky" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Monthly Accident Trend</CardTitle>
            <CardDescription>Cases by month and severity</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              {monthly.length === 0 ? (
                <EmptyChart />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={monthly} margin={{ top: 8, right: 12, bottom: 0, left: -18 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#64748b" }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#64748b" }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Line type="monotone" dataKey="Fatal" stroke="#dc2626" strokeWidth={2} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="Non-Fatal" stroke="#f59e0b" strokeWidth={2} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="Property Damage" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="Non-Injury" stroke="#64748b" strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Accident Type</CardTitle>
            <CardDescription>Severity distribution</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              {typeData.length === 0 ? (
                <EmptyChart />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={typeData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={90}
                      innerRadius={48}
                      paddingAngle={2}
                      label={(e: any) => `${e.value}`}
                    >
                      {typeData.map((_, i) => (
                        <Cell key={i} fill={TYPE_COLORS[i % TYPE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Cases by Police Station</CardTitle>
            <CardDescription>Top reporting stations</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              {byStation.length === 0 ? (
                <EmptyChart />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={byStation} margin={{ top: 8, right: 12, bottom: 0, left: -18 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#64748b" }} interval={0} angle={-20} textAnchor="end" height={60} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#64748b" }} />
                    <Tooltip />
                    <Bar dataKey="value" name="Cases" radius={[4, 4, 0, 0]}>
                      {byStation.map((_, i) => (
                        <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top Causes</CardTitle>
            <CardDescription>Primary accident causes</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              {byCause.length === 0 ? (
                <EmptyChart />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    layout="vertical"
                    data={byCause}
                    margin={{ top: 4, right: 16, bottom: 4, left: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: "#64748b" }} />
                    <YAxis type="category" dataKey="name" width={90} tick={{ fontSize: 9, fill: "#64748b" }} />
                    <Tooltip />
                    <Bar dataKey="value" name="Cases" radius={[0, 4, 4, 0]} fill="#2a5fa8" />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-1.5">
              <Clock size={16} className="text-gov-600" />
              Accidents by Time of Day
            </CardTitle>
            <CardDescription>When crashes actually happen — spot the rush-hour pattern</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              {filtered.length === 0 ? (
                <EmptyChart />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={byTimeGroup} margin={{ top: 8, right: 12, bottom: 0, left: -18 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#64748b" }} interval={0} angle={-20} textAnchor="end" height={50} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#64748b" }} />
                    <Tooltip />
                    <Bar dataKey="value" name="Cases" radius={[4, 4, 0, 0]} fill="#0ea5e9" />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-1.5">
              <CalendarRange size={16} className="text-gov-600" />
              Accidents by Day of Week
            </CardTitle>
            <CardDescription>Weekday vs weekend patterns</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              {filtered.length === 0 ? (
                <EmptyChart />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={byWeekday} margin={{ top: 8, right: 12, bottom: 0, left: -18 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#64748b" }} tickFormatter={(v) => v.slice(0, 3)} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#64748b" }} />
                    <Tooltip />
                    <Bar dataKey="value" name="Cases" radius={[4, 4, 0, 0]} fill="#8b5cf6" />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-1.5">
              <Route size={16} className="text-gov-600" />
              Severity by Road Type
            </CardTitle>
            <CardDescription>
              Which road types skew more dangerous, not just which see the most traffic
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              {byRoadTypeSeverity.length === 0 ? (
                <EmptyChart />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={byRoadTypeSeverity} margin={{ top: 8, right: 12, bottom: 0, left: -18 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#64748b" }} interval={0} angle={-20} textAnchor="end" height={60} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#64748b" }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="Fatal" stackId="sev" fill="#dc2626" />
                    <Bar dataKey="Non-Fatal" stackId="sev" fill="#f59e0b" />
                    <Bar dataKey="Property Damage" stackId="sev" fill="#10b981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Non-Injury" stackId="sev" fill="#64748b" />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {isAdmin && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-1.5">
              <Table2 size={16} className="text-gov-600" />
              Completed vs Pending Cases by Law &amp; Order Division
            </CardTitle>
            <CardDescription>
              Pending = at least one required field is still missing in Case
              Identification, Location &amp; Nature, Casualty Summary, or
              Black Spot
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Law &amp; Order Division</th>
                    <th className="px-3 py-2 text-right">Completed</th>
                    <th className="px-3 py-2 text-right">Pending</th>
                    <th className="px-3 py-2 text-right">Total</th>
                    <th className="px-3 py-2 text-right">% Completed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {divisionSummary.map((row) => {
                    const total = row.completed + row.pending;
                    const pct = total ? Math.round((row.completed / total) * 100) : 0;
                    return (
                      <tr key={row.name}>
                        <td className="px-3 py-2 font-medium text-slate-700">{row.name}</td>
                        <td className="px-3 py-2 text-right text-emerald-700">{row.completed}</td>
                        <td className="px-3 py-2 text-right text-red-600">{row.pending}</td>
                        <td className="px-3 py-2 text-right text-slate-500">{total}</td>
                        <td className="px-3 py-2 text-right text-slate-500">
                          {total ? `${pct}%` : "—"}
                        </td>
                      </tr>
                    );
                  })}
                  <tr className="border-t-2 border-slate-200 font-semibold text-slate-800">
                    <td className="px-3 py-2">Total</td>
                    <td className="px-3 py-2 text-right text-emerald-700">
                      {divisionSummary.reduce((s, r) => s + r.completed, 0)}
                    </td>
                    <td className="px-3 py-2 text-right text-red-600">
                      {divisionSummary.reduce((s, r) => s + r.pending, 0)}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {divisionSummary.reduce((s, r) => s + r.completed + r.pending, 0)}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {(() => {
                        const totalAll = divisionSummary.reduce(
                          (s, r) => s + r.completed + r.pending,
                          0
                        );
                        const completedAll = divisionSummary.reduce((s, r) => s + r.completed, 0);
                        return totalAll ? `${Math.round((completedAll / totalAll) * 100)}%` : "—";
                      })()}
                    </td>
                  </tr>
                </tbody>
              </table>
              {divisionSummary.every((r) => r.completed + r.pending === 0) && (
                <p className="py-6 text-center text-sm text-slate-400">
                  No reports in the selected range.
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function EmptyChart() {
  return (
    <div className="flex h-full flex-col items-center justify-center text-slate-400">
      <Activity size={28} className="mb-2" />
      <p className="text-sm">No data for the selected range</p>
    </div>
  );
}
