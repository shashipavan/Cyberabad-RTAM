import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { AccidentReport, ReportStatus, Role, User } from "@/lib/types";
import {
  autosaveReportData,
  createUserRemote,
  deleteReportRemote,
  getDeletedReports,
  getReports,
  getUsers,
  insertReport,
  nextReportId,
  purgeExpiredReportsRemote,
  resetAllReports,
  resetUserPasswordRemote,
  restoreReportRemote,
  updateReportRemote,
  updateUserProfile,
} from "@/lib/storage";
import { useAuth } from "./AuthContext";

interface Result {
  ok: boolean;
  error?: string;
  id?: string;
}

interface DataContextValue {
  reports: AccidentReport[];
  /** Reports currently in the Recycle Bin (admins only — empty array for everyone else). */
  deletedReports: AccidentReport[];
  users: User[];
  loading: boolean;
  refresh: () => Promise<void>;
  createReport: (
    data: Record<string, any>,
    status: ReportStatus
  ) => Promise<Result>;
  updateReport: (
    id: string,
    data: Record<string, any>,
    status: ReportStatus
  ) => Promise<Result>;
  /** Background autosave: patches only form data, never status or edit count. */
  autosaveReport: (id: string, data: Record<string, any>) => Promise<Result>;
  /** Moves a report to the Recycle Bin (kept 10 days before auto-purge). */
  deleteReport: (id: string) => Promise<void>;
  /** Restores a report out of the Recycle Bin, preserving all original data. */
  restoreReport: (id: string) => Promise<void>;
  getReport: (id: string) => AccidentReport | undefined;
  createUser: (payload: {
    email: string;
    password: string;
    name: string;
    role: Role;
    divisions?: string[];
  }) => Promise<Result>;
  updateUser: (id: string, patch: Partial<User>) => Promise<Result>;
  resetUserPassword: (id: string, password: string) => Promise<Result>;
  toggleUserActive: (id: string) => Promise<void>;
  resetDemoData: () => Promise<void>;
}

const DataContext = createContext<DataContextValue | undefined>(undefined);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const { user, isAdmin } = useAuth();
  const [reports, setReports] = useState<AccidentReport[]>([]);
  const [deletedReports, setDeletedReports] = useState<AccidentReport[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) {
      setReports([]);
      setDeletedReports([]);
      setUsers([]);
      return;
    }
    setLoading(true);
    try {
      // Best-effort client-side purge safety net (also runs server-side on
      // a daily schedule — see migration 0005) — never block the rest of
      // the app loading if it fails for some reason.
      await purgeExpiredReportsRemote().catch(() => {});
      const [r, u, d] = await Promise.all([
        getReports(),
        getUsers(),
        isAdmin ? getDeletedReports() : Promise.resolve([]),
      ]);
      setReports(r);
      setUsers(u);
      setDeletedReports(d);
    } finally {
      setLoading(false);
    }
  }, [user, isAdmin]);

  // Reload data whenever the signed-in user changes (login/logout).
  useEffect(() => {
    refresh();
  }, [refresh]);

  const createReport = async (
    data: Record<string, any>,
    status: ReportStatus
  ): Promise<Result> => {
    if (!user) return { ok: false, error: "Not authenticated." };
    try {
      const id = await nextReportId();
      const report = await insertReport({
        id,
        status,
        createdBy: user.id,
        createdByName: user.name,
        data,
      });
      setReports((prev) => [report, ...prev]);
      return { ok: true, id: report.id };
    } catch (err: any) {
      return { ok: false, error: err.message || "Failed to create report." };
    }
  };

  const updateReport = async (
    id: string,
    data: Record<string, any>,
    status: ReportStatus
  ): Promise<Result> => {
    const existing = reports.find((r) => r.id === id);
    if (!existing) return { ok: false, error: "Report not found." };
    if (!user) return { ok: false, error: "Not authenticated." };
    try {
      const updated = await updateReportRemote(
        id,
        data,
        status,
        existing.editCount || 0,
        { id: user.id, name: user.name }
      );
      setReports((prev) => prev.map((r) => (r.id === id ? updated : r)));
      return { ok: true, id };
    } catch (err: any) {
      return { ok: false, error: err.message || "Failed to update report." };
    }
  };

  const autosaveReport = async (
    id: string,
    data: Record<string, any>
  ): Promise<Result> => {
    if (!user) return { ok: false, error: "Not authenticated." };
    try {
      const updated = await autosaveReportData(id, data, {
        id: user.id,
        name: user.name,
      });
      setReports((prev) => prev.map((r) => (r.id === id ? updated : r)));
      return { ok: true, id };
    } catch (err: any) {
      return { ok: false, error: err.message || "Autosave failed." };
    }
  };

  const deleteReport = async (id: string) => {
    const existing = reports.find((r) => r.id === id);
    await deleteReportRemote(id);
    setReports((prev) => prev.filter((r) => r.id !== id));
    if (existing) {
      setDeletedReports((prev) => [
        {
          ...existing,
          deletedAt: new Date().toISOString(),
          deletedBy: user?.id ?? null,
          deletedByName: user?.name ?? null,
        },
        ...prev,
      ]);
    }
  };

  const restoreReport = async (id: string) => {
    const existing = deletedReports.find((r) => r.id === id);
    await restoreReportRemote(id);
    setDeletedReports((prev) => prev.filter((r) => r.id !== id));
    if (existing) {
      setReports((prev) => [
        { ...existing, deletedAt: null, deletedBy: null, deletedByName: null },
        ...prev,
      ]);
    }
  };

  const getReport = (id: string) => reports.find((r) => r.id === id);

  const createUser: DataContextValue["createUser"] = async (payload) => {
    const exists = users.some(
      (u) => u.email.toLowerCase() === payload.email.trim().toLowerCase()
    );
    if (exists) return { ok: false, error: "Email already exists." };
    const res = await createUserRemote(payload);
    if (!res.ok) return res;
    await refresh();
    return res;
  };

  const updateUser = async (id: string, patch: Partial<User>): Promise<Result> => {
    try {
      const updated = await updateUserProfile(id, patch);
      setUsers((prev) => prev.map((u) => (u.id === id ? updated : u)));
      return { ok: true, id };
    } catch (err: any) {
      return { ok: false, error: err.message || "Failed to update user." };
    }
  };

  const resetUserPassword = async (
    id: string,
    password: string
  ): Promise<Result> => {
    return resetUserPasswordRemote(id, password);
  };

  const toggleUserActive = async (id: string) => {
    const target = users.find((u) => u.id === id);
    if (!target) return;
    const updated = await updateUserProfile(id, { active: !target.active });
    setUsers((prev) => prev.map((u) => (u.id === id ? updated : u)));
  };

  const resetDemoData = async () => {
    await resetAllReports();
    setReports([]);
  };

  const value = useMemo<DataContextValue>(
    () => ({
      reports,
      deletedReports,
      users,
      loading,
      refresh,
      createReport,
      updateReport,
      autosaveReport,
      deleteReport,
      restoreReport,
      getReport,
      createUser,
      updateUser,
      resetUserPassword,
      toggleUserActive,
      resetDemoData,
    }),
    [reports, deletedReports, users, loading, user]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be used within DataProvider");
  return ctx;
}
