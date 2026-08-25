import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useIdleTimeout } from "@/hooks/useIdleTimeout";

/** Sign the user out after this long with no activity anywhere in the app. */
const IDLE_TIMEOUT_MS = 12 * 60 * 60 * 1000; // 12 hours

/**
 * Renders nothing — just watches for inactivity while a user is signed in
 * and silently signs them out + redirects to /login once the idle timeout
 * is hit. Mounted once inside the router in App.tsx.
 */
export function IdleTimeoutWatcher() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleTimeout = useCallback(() => {
    logout().then(() => navigate("/login", { replace: true }));
  }, [logout, navigate]);

  useIdleTimeout(IDLE_TIMEOUT_MS, handleTimeout, !!user);

  return null;
}
