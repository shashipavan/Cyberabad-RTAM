import { useEffect, useRef } from "react";

const STORAGE_KEY = "rtam:lastActivity";
const ACTIVITY_EVENTS = [
  "mousedown",
  "mousemove",
  "keydown",
  "scroll",
  "touchstart",
  "wheel",
] as const;

// Don't write to localStorage on every single mousemove — batch it.
const THROTTLE_MS = 30_000;
// How often to check whether the idle timeout has been exceeded.
const CHECK_INTERVAL_MS = 60_000;

function markActivity() {
  try {
    localStorage.setItem(STORAGE_KEY, String(Date.now()));
  } catch {
    // localStorage unavailable (e.g. private browsing) — timeout still
    // works within this tab, it just won't sync across tabs/reloads.
  }
}

function getLastActivity(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? parseInt(raw, 10) : Date.now();
  } catch {
    return Date.now();
  }
}

/**
 * Calls `onTimeout` once `timeoutMs` has elapsed with no mouse, keyboard,
 * scroll, or touch activity anywhere in the app. Activity is tracked via
 * localStorage, so the timer is shared across tabs and survives reloads —
 * moving the mouse in one tab keeps every tab's session alive, and closing
 * the browser for 12 hours then reopening it triggers the timeout
 * immediately rather than waiting another 12 hours.
 *
 * Pass `enabled=false` to turn tracking off entirely (e.g. while logged out).
 */
export function useIdleTimeout(
  timeoutMs: number,
  onTimeout: () => void,
  enabled: boolean
) {
  const lastWriteRef = useRef(0);
  const onTimeoutRef = useRef(onTimeout);
  onTimeoutRef.current = onTimeout;

  useEffect(() => {
    if (!enabled) return;

    // Fresh start whenever tracking turns on (e.g. right after login).
    markActivity();

    const handleActivity = () => {
      const now = Date.now();
      if (now - lastWriteRef.current < THROTTLE_MS) return;
      lastWriteRef.current = now;
      markActivity();
    };

    ACTIVITY_EVENTS.forEach((evt) =>
      window.addEventListener(evt, handleActivity, { passive: true })
    );

    const interval = window.setInterval(() => {
      if (Date.now() - getLastActivity() >= timeoutMs) {
        onTimeoutRef.current();
      }
    }, CHECK_INTERVAL_MS);

    return () => {
      ACTIVITY_EVENTS.forEach((evt) =>
        window.removeEventListener(evt, handleActivity)
      );
      window.clearInterval(interval);
    };
  }, [enabled, timeoutMs]);
}
