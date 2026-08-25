import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type Accent = "gov" | "red" | "amber" | "emerald" | "violet" | "sky" | "slate";

const accents: Record<Accent, { ring: string; icon: string; value: string }> = {
  gov: { ring: "bg-gov-50", icon: "text-gov-600", value: "text-gov-800" },
  red: { ring: "bg-red-50", icon: "text-red-600", value: "text-red-700" },
  amber: { ring: "bg-amber-50", icon: "text-amber-600", value: "text-amber-700" },
  emerald: {
    ring: "bg-emerald-50",
    icon: "text-emerald-600",
    value: "text-emerald-700",
  },
  violet: {
    ring: "bg-violet-50",
    icon: "text-violet-600",
    value: "text-violet-700",
  },
  sky: { ring: "bg-sky-50", icon: "text-sky-600", value: "text-sky-700" },
  slate: { ring: "bg-slate-100", icon: "text-slate-600", value: "text-slate-800" },
};

interface StatCardProps {
  label: string;
  value: number | string;
  icon: LucideIcon;
  accent?: Accent;
  hint?: string;
}

export function StatCard({
  label,
  value,
  icon: Icon,
  accent = "gov",
  hint,
}: StatCardProps) {
  const a = accents[accent];
  return (
    <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-card transition hover:shadow-elevated">
      <div
        className={cn(
          "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl",
          a.ring
        )}
      >
        <Icon className={a.icon} size={24} />
      </div>
      <div className="min-w-0">
        <p className="truncate text-xs font-semibold uppercase tracking-wide text-slate-500">
          {label}
        </p>
        <p className={cn("text-2xl font-extrabold leading-tight", a.value)}>
          {value}
        </p>
        {hint && <p className="truncate text-xs text-slate-400">{hint}</p>}
      </div>
    </div>
  );
}
