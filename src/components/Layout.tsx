import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  FilePlus2,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, adminOnly: false, hideForOfficer: false },
  { to: "/reports/new", label: "New Report", icon: FilePlus2, adminOnly: false, hideForOfficer: true },
  { to: "/reports", label: "Reports", icon: ListChecks, adminOnly: false, hideForOfficer: false },
  { to: "/users", label: "User Management", icon: Users, adminOnly: true, hideForOfficer: false },
];

function Brand() {
  return (
    <div className="flex items-center gap-3 px-5 py-5">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-saffron-500 shadow-sm">
        <ShieldCheck className="text-white" size={24} />
      </div>
      <div className="leading-tight">
        <p className="text-lg font-extrabold tracking-wide text-white">
          RTAM CELL
        </p>
        <p className="text-[11px] font-medium text-gov-200">
          Accident Monitoring
        </p>
      </div>
    </div>
  );
}

function NavItems({ onNavigate }: { onNavigate?: () => void }) {
  const { isAdmin, isOfficer } = useAuth();
  return (
    <nav className="flex-1 space-y-1 px-3 py-2">
      {NAV.filter((n) => (!n.adminOnly || isAdmin) && (!n.hideForOfficer || !isOfficer)).map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === "/reports"}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              isActive
                ? "bg-white/10 text-white shadow-sm"
                : "text-gov-100 hover:bg-white/5 hover:text-white"
            )
          }
        >
          <item.icon size={19} />
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-gov-800 lg:flex">
        <Brand />
        <div className="mx-3 h-px bg-white/10" />
        <NavItems />
        <UserFooter onLogout={handleLogout} name={user?.name} role={user?.role} divisions={user?.divisions} />
      </aside>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col bg-gov-800 shadow-2xl animate-fade-in">
            <div className="flex items-center justify-between">
              <Brand />
              <button
                onClick={() => setOpen(false)}
                className="mr-3 rounded-lg p-2 text-gov-100 hover:bg-white/10"
                aria-label="Close menu"
              >
                <X size={20} />
              </button>
            </div>
            <div className="mx-3 h-px bg-white/10" />
            <NavItems onNavigate={() => setOpen(false)} />
            <UserFooter onLogout={handleLogout} name={user?.name} role={user?.role} divisions={user?.divisions} />
          </aside>
        </div>
      )}

      {/* Main column */}
      <div className="lg:pl-64">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6">
          <button
            onClick={() => setOpen(true)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            aria-label="Open menu"
          >
            <Menu size={22} />
          </button>
          <div className="flex flex-1 items-center justify-between">
            <div>
              <h1 className="text-sm font-bold text-slate-800 sm:text-base">
                Road Traffic Accident Monitoring Cell
              </h1>
              <p className="hidden text-xs text-slate-500 sm:block">
                Accident Investigation &amp; Reporting System
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="hidden text-right sm:block">
                <p className="text-sm font-semibold text-slate-700">
                  {user?.name}
                </p>
                <p className="text-xs capitalize text-slate-400">
                  {user?.role} {user?.divisions && user.divisions.length > 0 ? `· ${user.divisions.join(", ")}` : ""}
                </p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gov-700 text-sm font-bold text-white">
                {user?.name?.charAt(0).toUpperCase()}
              </div>
            </div>
          </div>
        </header>

        <main className="animate-fade-in p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function UserFooter({
  onLogout,
  name,
  role,
  divisions,
}: {
  onLogout: () => void;
  name?: string;
  role?: string;
  divisions?: string[];
}) {
  return (
    <div className="border-t border-white/10 p-3">
      <div className="mb-2 rounded-lg bg-white/5 px-3 py-2">
        <p className="truncate text-sm font-semibold text-white">{name}</p>
        <p className="truncate text-xs capitalize text-gov-200">
          {role} {divisions && divisions.length > 0 ? `· ${divisions.join(", ")}` : ""}
        </p>
      </div>
      <button
        onClick={onLogout}
        className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-gov-100 transition-colors hover:bg-red-500/20 hover:text-white"
      >
        <LogOut size={18} />
        Sign out
      </button>
    </div>
  );
}
