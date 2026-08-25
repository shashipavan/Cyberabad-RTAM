import { forwardRef } from "react";
import { cn } from "@/lib/utils";

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  /** Opt this field out of the app-wide auto-uppercase behavior. */
  preserveCase?: boolean;
};

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, preserveCase, onChange, style, ...props }, ref) => {
    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      if (!preserveCase) {
        const el = e.target;
        const upper = el.value.toUpperCase();
        if (upper !== el.value) {
          const { selectionStart, selectionEnd } = el;
          el.value = upper;
          if (selectionStart !== null && selectionEnd !== null) {
            el.setSelectionRange(selectionStart, selectionEnd);
          }
        }
      }
      onChange?.(e);
    };

    return (
      <textarea
        ref={ref}
        className={cn("gov-input min-h-[90px] resize-y", className)}
        onChange={handleChange}
        style={!preserveCase ? { textTransform: "uppercase", ...style } : style}
        {...props}
      />
    );
  }
);
Textarea.displayName = "Textarea";
