import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface MultiSelectProps {
  options: string[];
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  className?: string;
}

export function MultiSelect({
  options,
  value,
  onChange,
  placeholder = "Select all that apply...",
  className,
}: MultiSelectProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const toggle = (opt: string) => {
    if (value.includes(opt)) onChange(value.filter((v) => v !== opt));
    else onChange([...value, opt]);
  };

  const remove = (opt: string, e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(value.filter((v) => v !== opt));
  };

  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="gov-input flex min-h-[40px] w-full flex-wrap items-center gap-1.5 pr-9 text-left"
      >
        {value.length === 0 && (
          <span className="text-slate-400">{placeholder}</span>
        )}
        {value.map((v) => (
          <span
            key={v}
            className="inline-flex items-center gap-1 rounded-md bg-gov-50 px-2 py-0.5 text-xs font-medium text-gov-700 ring-1 ring-inset ring-gov-200"
          >
            {v}
            <X
              size={12}
              className="cursor-pointer hover:text-gov-900"
              onClick={(e) => remove(v, e)}
            />
          </span>
        ))}
        <ChevronDown
          size={16}
          className="pointer-events-none absolute right-3 top-3 text-slate-400"
        />
      </button>

      {open && (
        <div className="absolute z-30 mt-1 max-h-60 w-full overflow-auto rounded-lg border border-slate-200 bg-white p-1 shadow-elevated animate-fade-in">
          {options.map((opt) => {
            const selected = value.includes(opt);
            return (
              <button
                type="button"
                key={opt}
                onClick={() => toggle(opt)}
                className={cn(
                  "flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm hover:bg-slate-100",
                  selected && "bg-gov-50 text-gov-800"
                )}
              >
                <span>{opt}</span>
                {selected && <Check size={15} className="text-gov-600" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
