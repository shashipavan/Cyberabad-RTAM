import { useState } from "react";
import { RotateCcw, Trash2 } from "lucide-react";
import { useData } from "@/context/DataContext";
import type { AccidentReport } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

/** Reports are permanently purged 10 days after being moved to the Recycle Bin. */
const RETENTION_DAYS = 10;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function daysRemaining(deletedAt: string | null | undefined): number {
  if (!deletedAt) return RETENTION_DAYS;
  const elapsedMs = Date.now() - new Date(deletedAt).getTime();
  const remaining = RETENTION_DAYS - Math.floor(elapsedMs / MS_PER_DAY);
  return Math.max(0, remaining);
}

export function RecycleBin() {
  const { deletedReports, restoreReport } = useData();
  const [restoringId, setRestoringId] = useState<string | null>(null);

  const handleRestore = async (r: AccidentReport) => {
    if (!window.confirm(`Restore report ${r.id} back to the reports list?`)) return;
    setRestoringId(r.id);
    try {
      await restoreReport(r.id);
    } finally {
      setRestoringId(null);
    }
  };

  if (deletedReports.length === 0) {
    return (
      <Card>
        <div className="flex flex-col items-center gap-2 px-4 py-14 text-center">
          <Trash2 size={28} className="text-slate-300" />
          <p className="text-sm font-medium text-slate-500">Recycle Bin is empty</p>
          <p className="max-w-sm text-xs text-slate-400">
            Deleted reports stay here for {RETENTION_DAYS} days before being permanently removed, and can be restored by an admin any time before then.
          </p>
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Report ID</th>
              <th className="px-4 py-3">Deleted By</th>
              <th className="px-4 py-3">Deleted On</th>
              <th className="px-4 py-3">Days Remaining</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {deletedReports.map((r) => {
              const remaining = daysRemaining(r.deletedAt);
              return (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-slate-800">{r.id}</td>
                  <td className="px-4 py-3 text-slate-600">
                    {r.deletedByName || "-"}
                  </td>
                  <td className="px-4 py-3 text-slate-500">
                    {formatDateTime(r.deletedAt || undefined)}
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={remaining <= 2 ? "red" : remaining <= 5 ? "amber" : "gray"}>
                      {remaining} {remaining === 1 ? "day" : "days"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        title="Restore"
                        disabled={restoringId === r.id}
                        onClick={() => handleRestore(r)}
                        className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-semibold text-gov-700 hover:bg-gov-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <RotateCcw size={15} />
                        Restore
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
