import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "../components/layout/Sidebar";
import Topbar from "../components/layout/Topbar";
import Loading from "../components/common/Loading";
import ErrorMessage from "../components/common/ErrorMessage";
import useDashboard from "../hooks/useDashboard";

export default function DashboardLayout() {
  const [mobileMenu, setMobileMenu] = useState(false);
  const dashboard = useDashboard();

  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar mobileOpen={mobileMenu} onClose={() => setMobileMenu(false)} />
      <main className="min-h-screen lg:ml-64">
        <Topbar onMenuClick={() => setMobileMenu(true)} onRefresh={dashboard.refresh} loading={dashboard.loading} />
        <div className="mx-auto max-w-[1600px] space-y-7 p-5 md:p-8">
          <ErrorMessage message={dashboard.error} />
          {dashboard.loading ? <Loading /> : <Outlet context={dashboard} />}
          <footer className="border-t border-slate-200 py-5 text-center text-xs text-slate-400">
            HealthResilience AI · Healthcare Capacity and Resource Intelligence Platform
            <br />Synthetic dataset · Experimental AI analytics · Not for clinical decision-making
          </footer>
        </div>
      </main>
    </div>
  );
}
