
import {
  Menu,
  RefreshCw,
  LogOut,
  LogIn,
  UserCircle,
} from "lucide-react";

import { useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "../../context/AuthContext";

const pageInfo = {
  "/": [
    "Healthcare overview",
    "Monitor healthcare capacity, performance and resilience.",
  ],
  "/capacity": [
    "Capacity Analytics",
    "Explore healthcare capacity and service pressure.",
  ],
  "/workforce": [
    "Workforce Intelligence",
    "Understand workforce availability and pressure.",
  ],
  "/recovery": [
    "Recovery Analytics",
    "Explore healthcare performance across pandemic phases.",
  ],
  "/policy": [
    "Policy Simulation",
    "Explore potential healthcare policy scenarios.",
  ],
  "/predictions": [
    "AI Predictions",
    "Generate experimental ICU occupancy forecasts.",
  ],
  "/comparison": [
    "System Comparison",
    "Compare countries and healthcare systems.",
  ],
  "/insights": [
    "AI Insights Centre",
    "Explore analytical findings and recommendations.",
  ],
  "/reports": [
    "Reports Centre",
    "Generate and download platform reports.",
  ],
  "/sustainability": [
    "Sustainability Centre",
    "Monitor healthcare resource use and sustainability.",
  ],
  "/users": [
    "User Management",
    "Manage platform accounts, roles and organizations.",
  ],
  "/data-imports": [
    "Data Update Centre",
    "Validate and import healthcare datasets.",
  ],
};

export default function Topbar({
  onMenuClick,
  onRefresh,
  loading,
}) {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const { user, logout } = useAuth();

  const [loggingOut, setLoggingOut] = useState(false);

  const [title, subtitle] = pageInfo[pathname] || pageInfo["/"];

  async function handleLogout() {
    setLoggingOut(true);

    try {
      await logout();
      navigate("/", { replace: true });
    } finally {
      setLoggingOut(false);
    }
  }

  const roleName = user?.role
    ?.split("_")
    .map(
      (word) => word.charAt(0).toUpperCase() + word.slice(1)
    )
    .join(" ");

  return (
    <header className="sticky top-0 z-30 flex min-h-20 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur md:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          onClick={onMenuClick}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
          aria-label="Open navigation"
        >
          <Menu size={22} />
        </button>

        <div className="min-w-0">
          <h2 className="truncate text-lg font-bold text-slate-900">
            {title}
          </h2>

          <p className="hidden text-xs text-slate-500 sm:block">
            {subtitle}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <div className="hidden items-center gap-2 rounded-full bg-amber-50 px-3 py-2 text-xs font-medium text-amber-700 xl:flex">
          <span className="h-2 w-2 rounded-full bg-amber-500" />
          Synthetic dataset
        </div>

        <button
          onClick={onRefresh}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          <span className="hidden sm:inline">Refresh</span>
        </button>

        {user ? (
          <>
            <div className="hidden items-center gap-2 border-l border-slate-200 pl-3 sm:flex">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-blue-700">
                <UserCircle size={21} />
              </div>

              <div className="hidden max-w-32 lg:block">
                <p className="truncate text-xs font-semibold text-slate-800">
                  {user.username || "User"}
                </p>

                <p className="truncate text-[11px] text-slate-500">
                  {roleName || "Account"}
                </p>
              </div>
            </div>

            <button
              onClick={handleLogout}
              disabled={loggingOut}
              title="Sign out"
              className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
            >
              <LogOut size={16} />

              <span className="hidden sm:inline">
                {loggingOut ? "Signing out..." : "Logout"}
              </span>
            </button>
          </>
        ) : (
  <button
    onClick={() => navigate("/login")}
    className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
  >
    <LogIn size={16} />
    Login
  </button>
)}
      </div>
    </header>
  );
}
