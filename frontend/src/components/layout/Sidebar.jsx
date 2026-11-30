import { NavLink } from "react-router-dom";
import {
  Activity,
  BedDouble,
  BrainCircuit,
  Building2,
  HeartPulse,
  LayoutDashboard,
  ShieldCheck,
  Users,
  Lightbulb,
  Leaf,
  X,
  FileText,
  Database,
  UserCog,
  SlidersHorizontal,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

const links = [
  { label: "Overview", to: "/", icon: LayoutDashboard },
  { label: "Capacity Analytics", to: "/capacity", icon: BedDouble },
  { label: "Workforce Intelligence", to: "/workforce", icon: Users },
  { label: "Recovery Analytics", to: "/recovery", icon: Activity },
  { label: "Policy Simulation", to: "/policy", icon: SlidersHorizontal },
  { label: "AI Predictions", to: "/predictions", icon: BrainCircuit },
  { label: "System Comparison", to: "/comparison", icon: Building2 },
  { label: "AI Insights", to: "/insights", icon: Lightbulb },
  { label: "Reports Centre", to: "/reports", icon: FileText },
  { label: "Sustainability & Waste", to: "/sustainability", icon: Leaf },
];

export default function Sidebar({ mobileOpen, onClose }) {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === "super_admin";

  const visibleLinks = [
    ...links,
    ...(isSuperAdmin
      ? [
          { label: "User Management", to: "/users", icon: UserCog },
          { label: "Data Update Centre", to: "/data-imports", icon: Database },
        ]
      : []),
  ];

  return (
    <>
      {mobileOpen && (
        <button
          aria-label="Close navigation overlay"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-slate-950 transition-transform lg:w-64 lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-5 py-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-600 p-2.5 text-white">
              <HeartPulse size={24} />
            </div>

            <div>
              <h1 className="text-lg font-bold tracking-tight text-white">
                HealthResilience
              </h1>
              <p className="text-xs text-slate-400">
                AI Intelligence Platform
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-slate-300 lg:hidden"
            aria-label="Close menu"
          >
            <X size={21} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 pt-5">
          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Workspace
          </p>

          <nav className="space-y-1">
            {visibleLinks.map(({ label, to, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === "/"}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
                    isActive
                      ? "bg-blue-600 text-white shadow-lg shadow-blue-950/20"
                      : "text-slate-400 hover:bg-slate-800 hover:text-white"
                  }`
                }
              >
                <Icon size={19} />
                {label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="p-5">
          <div className="rounded-xl border border-slate-700 bg-slate-800 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <ShieldCheck size={17} className="text-emerald-400" />
              Platform status
            </div>

            <p className="mt-2 text-xs text-slate-400">
              AI analytics environment
            </p>

            <div className="mt-3 flex items-center gap-2 text-xs text-emerald-400">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Development mode
            </div>
          </div>

          <p className="mt-5 text-center text-xs text-slate-500">
            HealthResilience AI © 2026
          </p>
        </div>
      </aside>
    </>
  );
}
