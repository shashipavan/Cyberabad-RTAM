import { supabase } from "./supabaseClient";
import type { AccidentReport, ReportStatus, Role, User } from "./types";

// ============================================================================
// Supabase-backed persistence layer.
// Replaces the old localStorage version — every function here talks to
// Postgres via supabase-js. Row Level Security (see
// supabase/migrations/0001_init.sql) enforces who can see/edit what.
// ============================================================================

function rowToUser(row: any): User {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    station: row.station ?? undefined,
    divisions: Array.isArray(row.divisions) ? row.divisions : [],
    active: row.active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function rowToReport(row: any): AccidentReport {
  return {
    id: row.id,
    status: row.status,
    createdBy: row.created_by,
    createdByName: row.created_by_name,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by ?? row.created_by,
    updatedByName: row.updated_by_name ?? row.created_by_name,
    editCount: row.edit_count ?? 0,
    deletedAt: row.deleted_at ?? null,
    deletedBy: row.deleted_by ?? null,
    deletedByName: row.deleted_by_name ?? null,
    data: row.data ?? {},
  };
}

// ----------------------------------------------------------------------------
// Users / profiles
// ----------------------------------------------------------------------------

export async function getUsers(): Promise<User[]> {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data ?? []).map(rowToUser);
}

/** Create a brand-new officer account (auth user + profile) via the secure edge function. */
export async function createUserRemote(payload: {
  email: string;
  password: string;
  name: string;
  role: Role;
  divisions?: string[];
}): Promise<{ ok: boolean; error?: string; id?: string }> {
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  const { data, error } = await supabase.functions.invoke("admin-manage-user", {
    body: { action: "create", ...payload },
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (error) return { ok: false, error: error.message };
  if (data?.error) return { ok: false, error: data.error };
  return { ok: true, id: data?.id };
}

/** Reset another user's password via the secure edge function (admin only). */
export async function resetUserPasswordRemote(
  userId: string,
  password: string
): Promise<{ ok: boolean; error?: string }> {
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  const { data, error } = await supabase.functions.invoke("admin-manage-user", {
    body: { action: "resetPassword", userId, password },
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (error) return { ok: false, error: error.message };
  if (data?.error) return { ok: false, error: data.error };
  return { ok: true };
}

export async function updateUserProfile(
  id: string,
  patch: Partial<Pick<User, "name" | "role" | "divisions" | "active">>
): Promise<User> {
  const { data, error } = await supabase
    .from("profiles")
    .update({
      ...(patch.name !== undefined ? { name: patch.name } : {}),
      ...(patch.role !== undefined ? { role: patch.role } : {}),
      ...(patch.divisions !== undefined ? { divisions: patch.divisions } : {}),
      ...(patch.active !== undefined ? { active: patch.active } : {}),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return rowToUser(data);
}

// ----------------------------------------------------------------------------
// Reports
// ----------------------------------------------------------------------------

export async function getReports(): Promise<AccidentReport[]> {
  const { data, error } = await supabase
    .from("reports")
    .select("*")
    .is("deleted_at", null)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map(rowToReport);
}

/** Reports currently in the Recycle Bin (admin-only, enforced by RLS + UI). */
export async function getDeletedReports(): Promise<AccidentReport[]> {
  const { data, error } = await supabase
    .from("reports")
    .select("*")
    .not("deleted_at", "is", null)
    .order("deleted_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map(rowToReport);
}

export async function nextReportId(): Promise<string> {
  const { data, error } = await supabase.rpc("next_report_id");
  if (error) throw error;
  return data as string;
}

export async function insertReport(report: {
  id: string;
  status: ReportStatus;
  createdBy: string;
  createdByName: string;
  data: Record<string, any>;
}): Promise<AccidentReport> {
  const { data, error } = await supabase
    .from("reports")
    .insert({
      id: report.id,
      status: report.status,
      created_by: report.createdBy,
      created_by_name: report.createdByName,
      // The filer is also the initial "last updated by" until someone else edits it.
      updated_by: report.createdBy,
      updated_by_name: report.createdByName,
      data: report.data,
    })
    .select()
    .single();
  if (error) throw error;
  return rowToReport(data);
}

export async function updateReportRemote(
  id: string,
  data: Record<string, any>,
  status: ReportStatus,
  currentEditCount: number,
  updatedBy: { id: string; name: string }
): Promise<AccidentReport> {
  const { data: row, error } = await supabase
    .from("reports")
    .update({
      data,
      status,
      updated_at: new Date().toISOString(),
      edit_count: currentEditCount + 1,
      updated_by: updatedBy.id,
      updated_by_name: updatedBy.name,
    })
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return rowToReport(row);
}

/**
 * Background autosave: patches only the form data (and updated_at/updated_by),
 * leaving `status` and `edit_count` untouched. Used by the every-7-seconds
 * autosave in ReportForm so idle typing doesn't inflate the "edit count"
 * supervisors see, and never silently reverts an already-submitted report's
 * status. "Last Updated By" still reflects reality even for autosaved edits.
 */
export async function autosaveReportData(
  id: string,
  data: Record<string, any>,
  updatedBy: { id: string; name: string }
): Promise<AccidentReport> {
  const { data: row, error } = await supabase
    .from("reports")
    .update({
      data,
      updated_at: new Date().toISOString(),
      updated_by: updatedBy.id,
      updated_by_name: updatedBy.name,
    })
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return rowToReport(row);
}

/** Moves a report to the Recycle Bin (admin-only, enforced inside the DB function). It's kept for 10 days before automatic permanent deletion. */
export async function deleteReportRemote(id: string): Promise<void> {
  const { error } = await supabase.rpc("soft_delete_report", { p_id: id });
  if (error) throw error;
}

/** Restores a report out of the Recycle Bin, preserving all original data (admin-only). */
export async function restoreReportRemote(id: string): Promise<void> {
  const { error } = await supabase.rpc("restore_report", { p_id: id });
  if (error) throw error;
}

/** Permanently deletes anything that's been in the Recycle Bin 10+ days. Safe/cheap to call often — a no-op if nothing has expired yet. Also runs server-side on a daily schedule (see migration 0005). */
export async function purgeExpiredReportsRemote(): Promise<void> {
  const { error } = await supabase.rpc("purge_expired_reports");
  if (error) throw error;
}

/** Deletes every report row (admin-only, enforced by RLS). Users/auth accounts are untouched. */
export async function resetAllReports(): Promise<void> {
  const { error } = await supabase
    .from("reports")
    .delete()
    .neq("id", "__none__");
  if (error) throw error;
}
