import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Pencil,
  Power,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users as UsersIcon,
  X,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { supabase } from "@/lib/supabaseClient";
import type { Role, User } from "@/lib/types";
import { LO_DIVISIONS } from "@/lib/formSchema";
import { cn, formatDate } from "@/lib/utils";
import { StatCard } from "@/components/StatCard";
import { RecycleBin } from "@/components/RecycleBin";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { MultiSelect } from "@/components/ui/multiselect";
import { Badge } from "@/components/ui/badge";

interface FormState {
  id?: string;
  email: string;
  password: string;
  name: string;
  role: string;
  divisions: string[];
}

const EMPTY: FormState = {
  email: "",
  password: "",
  name: "",
  role: "User",
  divisions: [],
};

export default function UsersPage() {
  const { user: current } = useAuth();
  const {
    users,
    deletedReports,
    createUser,
    updateUser,
    resetUserPassword,
    toggleUserActive,
    resetDemoData,
  } = useData();

  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"users" | "recycle">("users");
  const [mode, setMode] = useState<"create" | "edit">("create");
  const [form, setForm] = useState<FormState>(EMPTY);
  const [error, setError] = useState("");

  const [clearOpen, setClearOpen] = useState(false);
  const [clearPassword, setClearPassword] = useState("");
  const [clearError, setClearError] = useState("");
  const [clearing, setClearing] = useState(false);

  const handleConfirmClearReports = async () => {
    if (!current?.email) return;
    setClearError("");
    if (!clearPassword) {
      setClearError("Enter your password to confirm.");
      return;
    }
    setClearing(true);
    try {
      // Re-verify the admin's password without disturbing their session —
      // signInWithPassword succeeding confirms the password is correct.
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: current.email,
        password: clearPassword,
      });
      if (authError) {
        setClearError("Incorrect password. Reports were not deleted.");
        return;
      }
      await resetDemoData();
      setClearOpen(false);
      setClearPassword("");
    } catch (err: any) {
      setClearError(err.message || "Something went wrong. Reports were not deleted.");
    } finally {
      setClearing(false);
    }
  };

  const openCreate = () => {
    setMode("create");
    setForm(EMPTY);
    setError("");
    setOpen(true);
  };

  const openEdit = (u: User) => {
    setMode("edit");
    setForm({
      id: u.id,
      email: u.email,
      password: "",
      name: u.name,
      role: u.role === "admin" ? "Admin" : u.role === "officer" ? "Officer" : "User",
      divisions: u.divisions || [],
    });
    setError("");
    setOpen(true);
  };

  const [saving, setSaving] = useState(false);

  const save = async () => {
    setError("");
    if (!form.name.trim() || !form.email.trim()) {
      setError("Name and email are required.");
      return;
    }
    if (
      (form.role === "Officer" || form.role === "User") &&
      form.divisions.length === 0
    ) {
      setError("At least one Law & Order Division is required for User and Officer accounts.");
      return;
    }
    const role = form.role.toLowerCase() as Role;
    setSaving(true);
    try {
      if (mode === "create") {
        if (!form.password.trim()) {
          setError("Password is required for new users.");
          return;
        }
        const res = await createUser({
          email: form.email,
          password: form.password,
          name: form.name,
          role,
          divisions: form.divisions,
        });
        if (!res.ok) return setError(res.error || "Failed to create user.");
      } else if (form.id) {
        const patch: Partial<User> = {
          name: form.name,
          role,
          divisions: form.divisions,
        };
        const res = await updateUser(form.id, patch);
        if (!res.ok) return setError(res.error || "Failed to update user.");
        if (form.password.trim()) {
          const pwRes = await resetUserPassword(form.id, form.password);
          if (!pwRes.ok)
            return setError(pwRes.error || "User saved, but password reset failed.");
        }
      }
      setOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const stats = {
    total: users.length,
    active: users.filter((u) => u.active).length,
    admins: users.filter((u) => u.role === "admin").length,
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800">User Management</h2>
          <p className="text-sm text-slate-500">
            Create and manage investigation officer accounts
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {tab === "users" && (
            <>
              <Button
                variant="outline"
                onClick={() => {
                  setClearPassword("");
                  setClearError("");
                  setClearOpen(true);
                }}
              >
                <Database size={17} /> Clear All Reports
              </Button>
              <Button onClick={openCreate}>
                <UserPlus size={17} /> Add User
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-slate-200">
        <button
          onClick={() => setTab("users")}
          className={cn(
            "flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-semibold transition-colors",
            tab === "users"
              ? "border-gov-600 text-gov-700"
              : "border-transparent text-slate-500 hover:text-slate-700"
          )}
        >
          <UsersIcon size={16} /> Users
        </button>
        <button
          onClick={() => setTab("recycle")}
          className={cn(
            "flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-semibold transition-colors",
            tab === "recycle"
              ? "border-gov-600 text-gov-700"
              : "border-transparent text-slate-500 hover:text-slate-700"
          )}
        >
          <Trash2 size={16} /> Recycle Bin
          {deletedReports.length > 0 && (
            <Badge tone={tab === "recycle" ? "blue" : "gray"} className="ml-0.5">
              {deletedReports.length}
            </Badge>
          )}
        </button>
      </div>

      {tab === "recycle" ? (
        <RecycleBin />
      ) : (
        <>
      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total Users" value={stats.total} icon={UsersIcon} accent="gov" />
        <StatCard label="Active Users" value={stats.active} icon={CheckCircle2} accent="emerald" />
        <StatCard label="Administrators" value={stats.admins} icon={ShieldCheck} accent="violet" />
      </div>

      {/* Table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">L&amp;O Division</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-slate-800">
                    {u.name}
                    {current?.id === u.id && (
                      <span className="ml-2 text-xs font-normal text-slate-400">
                        (you)
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{u.email}</td>
                  <td className="px-4 py-3">
                    <Badge
                      tone={
                        u.role === "admin"
                          ? "violet"
                          : u.role === "officer"
                          ? "amber"
                          : "blue"
                      }
                    >
                      {u.role === "admin" ? "Admin" : u.role === "officer" ? "Officer" : "User"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {u.divisions && u.divisions.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {u.divisions.map((d) => (
                          <span
                            key={d}
                            className="inline-block rounded-md bg-gov-50 px-1.5 py-0.5 text-xs font-medium text-gov-700 ring-1 ring-inset ring-gov-200"
                          >
                            {d}
                          </span>
                        ))}
                      </div>
                    ) : (
                      "-"
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={u.active ? "green" : "red"}>
                      {u.active ? "Active" : "Inactive"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-slate-500">
                    {formatDate(u.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        title="Edit"
                        onClick={() => openEdit(u)}
                        className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-gov-700"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        title={u.active ? "Deactivate" : "Activate"}
                        disabled={current?.id === u.id}
                        onClick={() => toggleUserActive(u.id)}
                        className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-amber-600 disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        <Power size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
        </>
      )}

      {/* Modal */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-elevated animate-fade-in">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-800">
                {mode === "create" ? "Add New User" : "Edit User"}
              </h3>
              <button
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            {error && (
              <div className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                <XCircle size={16} className="mt-0.5 shrink-0" />
                {error}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <Label className="mb-1" required>
                  Full Name
                </Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. SI Anil Reddy"
                />
              </div>
              <div>
                <Label className="mb-1" required>
                  Email
                </Label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="officer@rtam.gov.in"
                  disabled={mode === "edit"}
                />
                {mode === "edit" && (
                  <p className="mt-1 text-xs text-slate-400">
                    Email can't be changed here — manage it in the Supabase
                    dashboard if needed.
                  </p>
                )}
              </div>
              <div>
                <Label className="mb-1" required={mode === "create"}>
                  Password{" "}
                  {mode === "edit" && (
                    <span className="font-normal text-slate-400">
                      (leave blank to keep current password)
                    </span>
                  )}
                </Label>
                <Input
                  type="text"
                  preserveCase
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="password"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="mb-1">Role</Label>
                  <Select
                    options={["User", "Officer", "Admin"]}
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                  />
                </div>
                <div>
                  <Label className="mb-1">Law &amp; Order Division(s)</Label>
                  <MultiSelect
                    options={LO_DIVISIONS}
                    value={form.divisions}
                    onChange={(divisions) => setForm({ ...form, divisions })}
                    placeholder="Select one or more divisions"
                  />
                </div>
              </div>
              {form.divisions.length > 0 && (
                <p className="mt-1.5 text-xs text-slate-500">
                  Assigned: {form.divisions.join(", ")}
                </p>
              )}
              {form.role === "Officer" && (
                <p className="mt-2 text-xs text-slate-400">
                  Officer accounts are read-only: they can view reports filed
                  under any of their assigned Law &amp; Order Division(s), but
                  cannot create, edit, or delete reports.
                </p>
              )}
              {form.role === "User" && (
                <p className="mt-2 text-xs text-slate-400">
                  User accounts can view and edit any report filed under any
                  of their assigned Law &amp; Order Division(s) — not only
                  reports they personally created.
                </p>
              )}
            </div>

            <div className="mt-6 flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button className="flex-1" onClick={save} disabled={saving}>
                {saving
                  ? "Saving..."
                  : mode === "create"
                  ? "Create User"
                  : "Save Changes"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {clearOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
            onClick={() => !clearing && setClearOpen(false)}
          />
          <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-elevated animate-fade-in">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-800">Clear All Reports</h3>
              <button
                onClick={() => !clearing && setClearOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <p>
                This permanently deletes <strong>every accident report</strong> in
                the database. Officer accounts are not affected. This action
                cannot be undone.
              </p>
            </div>

            {clearError && (
              <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
                {clearError}
              </div>
            )}

            <Label className="mb-1">
              Enter your password to confirm ({current?.email})
            </Label>
            <Input
              type="password"
              value={clearPassword}
              onChange={(e) => setClearPassword(e.target.value)}
              placeholder="Your account password"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter") handleConfirmClearReports();
              }}
            />

            <div className="mt-6 flex gap-2">
              <Button
                variant="outline"
                className="flex-1"
                disabled={clearing}
                onClick={() => setClearOpen(false)}
              >
                Cancel
              </Button>
              <Button
                className="flex-1 !bg-red-600 hover:!bg-red-700"
                disabled={clearing}
                onClick={handleConfirmClearReports}
              >
                {clearing ? "Verifying..." : "Delete All Reports"}
              </Button>
            </div>
          </div>
        </div>
      )}

      <p className="flex items-center gap-1.5 text-xs text-slate-400">
        <AlertCircle size={13} />
        Accounts are managed by Supabase Auth — passwords are hashed and
        never exposed to the browser.
      </p>
    </div>
  );
}
