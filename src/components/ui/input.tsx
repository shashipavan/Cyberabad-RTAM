import { forwardRef } from "react";
import { cn } from "@/lib/utils";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  /**
   * Opt this field out of the app-wide auto-uppercase behavior. Use for
   * anything where case must be preserved as typed — passwords, one-time
   * codes, etc. Email/number/date/time-like input types are already
   * excluded automatically based on `type`, so this is only needed for
   * text-typed fields (e.g. a password field temporarily shown as
   * type="text" via a "show password" toggle).
   */
  preserveCase?: boolean;
};

/** Input types where forcing uppercase would be wrong or meaningless. */
const CASE_SENSITIVE_TYPES = new Set([
  "email",
  "password",
  "number",
  "date",
  "time",
  "datetime-local",
  "month",
  "week",
  "tel",
  "url",
  "search",
  "hidden",
  "file",
  "checkbox",
  "radio",
  "range",
  "color",
]);

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, preserveCase, type, onChange, style, ...props }, ref) => {
    const uppercase =
      !preserveCase && !CASE_SENSITIVE_TYPES.has(type || "text");

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (uppercase) {
        const el = e.target;
        const upper = el.value.toUpperCase();
        if (upper !== el.value) {
          const { selectionStart, selectionEnd } = el;
          el.value = upper;
          // Re-assigning .value moves the caret to the end by default —
          // put it back where the user was actually typing.
          if (selectionStart !== null && selectionEnd !== null) {
            el.setSelectionRange(selectionStart, selectionEnd);
          }
        }
      }
      onChange?.(e);
    };

    return (
      <input
        ref={ref}
        type={type}
        className={cn("gov-input", className)}
        onChange={handleChange}
        // CSS fallback: makes any value already in the field (e.g. loaded
        // from an older, lowercase record) *display* uppercase even before
        // the user edits it, without altering the underlying stored data.
        style={uppercase ? { textTransform: "uppercase", ...style } : style}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";
