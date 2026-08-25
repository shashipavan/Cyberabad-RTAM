import { useEffect, useState } from "react";
import type { FieldDef } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { MultiSelect } from "@/components/ui/multiselect";

/** Text/select/date/etc. fields get a soft pink background (#f7dcde) while
 * they're empty — regardless of whether they're required — so it's
 * immediately obvious what's still blank while scanning a long form. As
 * soon as a field has a value it goes back to the normal, unstyled
 * appearance; no special color for "filled." Checkboxes and radios have
 * their own selected/unselected affordance and are left alone. Disabled
 * (conditionally inapplicable) fields never get the pink tint — being
 * empty is expected and fine for them.
 */
function isFieldFilled(value: any): boolean {
  if (value === undefined || value === null) return false;
  if (typeof value === "string") return value.trim() !== "";
  if (Array.isArray(value)) return value.length > 0;
  return true;
}

/** Pink "empty" tint class for a control, or undefined once it has a value
 * (or the field is disabled — an inapplicable field being blank isn't
 * something that needs highlighting). */
function fieldStateClass(value: any, disabled?: boolean): string | undefined {
  if (disabled) return undefined;
  return isFieldFilled(value) ? undefined : "gov-input-empty";
}

/** Sentinel option appended to every dropdown so the user can type a value
 * that isn't in the preset list instead of being stuck with only the
 * predefined options. */
const MANUAL_OPTION = "+ Enter manually";

/**
 * Wraps the plain <Select> with a "+ Enter manually" escape hatch. Picking
 * it swaps the dropdown for a free-text input; "Choose from list" swaps
 * back. Also auto-switches to manual mode if the incoming value doesn't
 * match any preset option (e.g. a value typed in manually on a previous
 * visit, loaded back from a saved report).
 */
function SelectWithManualEntry({
  id,
  options,
  value,
  onChange,
  placeholder,
  className,
  disabled,
}: {
  id?: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}) {
  const [manual, setManual] = useState(() => !!value && !options.includes(value));
  const stateClass = fieldStateClass(value, disabled);

  useEffect(() => {
    if (value && !options.includes(value)) setManual(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  if (manual) {
    return (
      <div className="flex items-center gap-1.5">
        <Input
          id={id}
          type="text"
          className={cn(className, stateClass)}
          placeholder="Enter value manually"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
        />
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            setManual(false);
            onChange("");
          }}
          className="shrink-0 whitespace-nowrap text-xs font-medium text-gov-600 hover:underline disabled:pointer-events-none disabled:opacity-50"
        >
          Choose from list
        </button>
      </div>
    );
  }

  return (
    <Select
      id={id}
      className={cn(className, stateClass)}
      options={[...options, MANUAL_OPTION]}
      placeholder={placeholder}
      value={value || ""}
      disabled={disabled}
      onChange={(e) => {
        if (e.target.value === MANUAL_OPTION) {
          setManual(true);
          onChange("");
        } else {
          onChange(e.target.value);
        }
      }}
    />
  );
}

const DD_MG_REGEX = /^(\d+(?:\.\d+)?)\s*mg\/100ml$/i;

/**
 * DD Reading / Viscera / Blood Sample picker: "Conducted" / "Not Conducted"
 * / "mg/100ml" (which then asks for a number and stores/shows it as e.g.
 * "120mg/100ml"), plus the usual "+ Enter manually" escape hatch.
 */
function DDReadingField({
  id,
  options,
  value,
  onChange,
  disabled,
}: {
  id?: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const mgMatch = typeof value === "string" ? value.match(DD_MG_REGEX) : null;
  const isPreset = options.includes(value);

  const deriveMode = (): "select" | "mg" | "manual" => {
    if (mgMatch) return "mg";
    if (!value || isPreset) return "select";
    return "manual";
  };

  const [mode, setMode] = useState<"select" | "mg" | "manual">(deriveMode);
  const [mgNumber, setMgNumber] = useState(mgMatch ? mgMatch[1] : "");
  const stateClass = fieldStateClass(value, disabled);

  useEffect(() => {
    const m = typeof value === "string" ? value.match(DD_MG_REGEX) : null;
    if (m) {
      setMode("mg");
      setMgNumber(m[1]);
    } else if (value && !options.includes(value)) {
      setMode("manual");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  if (mode === "manual") {
    return (
      <div className="flex items-center gap-1.5">
        <Input
          id={id}
          type="text"
          className={stateClass}
          placeholder="Enter value manually"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
        />
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            setMode("select");
            onChange("");
          }}
          className="shrink-0 whitespace-nowrap text-xs font-medium text-gov-600 hover:underline disabled:pointer-events-none disabled:opacity-50"
        >
          Choose from list
        </button>
      </div>
    );
  }

  if (mode === "mg") {
    return (
      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5">
          <Input
            id={id}
            type="number"
            min={0}
            className={fieldStateClass(mgNumber, disabled)}
            placeholder="Enter reading"
            value={mgNumber}
            disabled={disabled}
            onChange={(e) => {
              const n = e.target.value;
              setMgNumber(n);
              onChange(n === "" ? "" : `${n}mg/100ml`);
            }}
          />
          <span className="shrink-0 text-sm font-medium text-slate-500">
            mg/100ml
          </span>
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              setMode("select");
              setMgNumber("");
              onChange("");
            }}
            className="shrink-0 whitespace-nowrap text-xs font-medium text-gov-600 hover:underline disabled:pointer-events-none disabled:opacity-50"
          >
            Change
          </button>
        </div>
        {mgNumber !== "" && (
          <p className="text-xs font-medium text-emerald-700">
            Recorded as: {mgNumber}mg/100ml
          </p>
        )}
      </div>
    );
  }

  return (
    <Select
      id={id}
      className={stateClass}
      options={[...options, MANUAL_OPTION]}
      placeholder="Select..."
      value={isPreset ? value : ""}
      disabled={disabled}
      onChange={(e) => {
        const v = e.target.value;
        if (v === "mg/100ml") {
          setMode("mg");
          setMgNumber("");
          onChange("");
        } else if (v === MANUAL_OPTION) {
          setMode("manual");
          onChange("");
        } else {
          onChange(v);
        }
      }}
    />
  );
}

interface FormFieldProps {
  field: FieldDef;
  value: any;
  onChange: (value: any) => void;
  error?: string;
  /** True when field.disabledWhen(currentFormData) evaluated to true —
   * conditionally inapplicable (e.g. accused fields when "Accused Details"
   * is Unknown, or victim vehicle fields for a pedestrian victim). */
  disabled?: boolean;
}

export function FormField({ field, value, onChange, error, disabled }: FormFieldProps) {
  const wrap = cn(field.colSpan === 2 && "md:col-span-2");

  // Checkbox renders inline (control + label together).
  if (field.type === "checkbox") {
    return (
      <div className={wrap}>
        <label
          className={cn(
            "flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2.5",
            disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"
          )}
        >
          <input
            type="checkbox"
            checked={!!value}
            disabled={disabled}
            onChange={(e) => onChange(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-gov-600 focus:ring-gov-500 disabled:cursor-not-allowed"
          />
          <span className="text-sm font-medium text-slate-700">
            {field.label}
          </span>
        </label>
      </div>
    );
  }

  return (
    <div className={wrap}>
      <Label htmlFor={field.name} required={field.required && !disabled} className="mb-1.5">
        {field.label}
        {disabled && (
          <span className="ml-1.5 font-normal normal-case text-slate-400">
            (not applicable)
          </span>
        )}
      </Label>

      {renderControl(field, value, onChange, disabled)}

      {field.help && !error && (
        <p className="mt-1 text-xs text-slate-400">{field.help}</p>
      )}
      {error && <p className="mt-1 text-xs font-medium text-red-500">{error}</p>}
    </div>
  );
}

function renderControl(
  field: FieldDef,
  value: any,
  onChange: (value: any) => void,
  disabled?: boolean
) {
  switch (field.type) {
    case "select":
      if (field.strictOptions) {
        return (
          <Select
            id={field.name}
            className={fieldStateClass(value, disabled)}
            options={field.options || []}
            placeholder={field.placeholder || `Select ${field.label}`}
            value={value || ""}
            disabled={disabled}
            onChange={(e) => onChange(e.target.value)}
          />
        );
      }
      return (
        <SelectWithManualEntry
          id={field.name}
          options={field.options || []}
          placeholder={field.placeholder || `Select ${field.label}`}
          value={value || ""}
          onChange={onChange}
          disabled={disabled}
        />
      );

    case "ddreading":
      return (
        <DDReadingField
          id={field.name}
          options={field.options || []}
          value={value || ""}
          onChange={onChange}
          disabled={disabled}
        />
      );

    case "multiselect":
      return (
        <MultiSelect
          options={field.options || []}
          value={Array.isArray(value) ? value : []}
          onChange={onChange}
          placeholder={field.placeholder}
        />
      );

    case "textarea":
      return (
        <Textarea
          id={field.name}
          className={fieldStateClass(value, disabled)}
          placeholder={field.placeholder}
          value={value || ""}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
        />
      );

    case "radio":
      return (
        <div
          className={cn(
            "flex flex-wrap gap-2 rounded-lg",
            !value && !disabled && "gov-input-empty p-2",
            disabled && "opacity-50"
          )}
        >
          {(field.options || []).map((opt) => {
            const active = value === opt;
            return (
              <button
                key={opt}
                type="button"
                disabled={disabled}
                onClick={() => onChange(opt)}
                className={cn(
                  "rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed",
                  active
                    ? "border-gov-600 bg-gov-600 text-white shadow-sm"
                    : "border-slate-300 bg-white text-slate-600 hover:enabled:bg-slate-50"
                )}
              >
                {opt}
              </button>
            );
          })}
        </div>
      );

    case "date":
      return (
        <Input
          id={field.name}
          type="date"
          className={fieldStateClass(value, disabled)}
          value={value || ""}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
        />
      );

    case "time": {
      const [h, m] = (value || "").split(":");
      const hours = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
      const minutes = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));
      return (
        <div className="flex items-center gap-1.5">
          <Select
            id={field.name}
            className={cn("w-24", fieldStateClass(h, disabled))}
            options={hours}
            value={h || ""}
            placeholder="HH"
            disabled={disabled}
            onChange={(e) => onChange(`${e.target.value || "00"}:${m || "00"}`)}
            aria-label={`${field.label} - hour (24-hr)`}
          />
          <span className="font-semibold text-slate-400">:</span>
          <Select
            className={cn("w-24", fieldStateClass(m, disabled))}
            options={minutes}
            value={m || ""}
            placeholder="MM"
            disabled={disabled}
            onChange={(e) => onChange(`${h || "00"}:${e.target.value || "00"}`)}
            aria-label={`${field.label} - minute`}
          />
          <span className="text-xs text-slate-400">(24-hr)</span>
        </div>
      );
    }

    case "datetime":
      return (
        <Input
          id={field.name}
          type="datetime-local"
          className={fieldStateClass(value, disabled)}
          value={value || ""}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
        />
      );

    case "number":
      return (
        <Input
          id={field.name}
          type="number"
          min={field.min}
          max={field.max}
          step={field.step}
          className={fieldStateClass(value, disabled)}
          placeholder={field.placeholder}
          value={value ?? ""}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
        />
      );

    case "text":
    default:
      return (
        <Input
          id={field.name}
          type="text"
          readOnly={field.readOnly}
          className={fieldStateClass(value, disabled)}
          placeholder={field.placeholder}
          value={value || ""}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
        />
      );
  }
}
