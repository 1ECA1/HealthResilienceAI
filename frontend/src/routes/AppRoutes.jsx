
import { Navigate, Route, Routes } from "react-router-dom";

import DashboardLayout from "../layouts/DashboardLayout";
import ProtectedRoute from "../components/auth/ProtectedRoute";
import RoleRoute from "../components/auth/RoleRoute";

import Login from "../pages/Auth/Login";
import Overview from "../pages/Dashboard/Overview";
import CapacityAnalytics from "../pages/Capacity/CapacityAnalytics";
import WorkforceIntelligence from "../pages/Workforce/WorkforceIntelligence";
import RecoveryAnalytics from "../pages/Recovery/RecoveryAnalytics";
import PredictionCenter from "../pages/Predictions/PredictionCenter";
import SystemComparison from "../pages/Comparison/SystemComparison";
import InsightsCentre from "../pages/Insights/InsightsCentre";
import ReportsCentre from "../pages/Reports/ReportsCentre";
import DataUpdateCentre from "../pages/DataImports/DataUpdateCentre";
import PolicySimulation from "../pages/Policy/PolicySimulation";
import NotFound from "../pages/NotFound";
import UserManagement from "../pages/Users/UserManagement";
import SustainabilityCentre from "../pages/Sustainability/SustainabilityCentre";

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      {/* Public dashboard routes */}
      <Route element={<DashboardLayout />}>
        <Route index element={<Overview />} />
        <Route path="capacity" element={<CapacityAnalytics />} />
        <Route path="workforce" element={<WorkforceIntelligence />} />
        <Route path="recovery" element={<RecoveryAnalytics />} />
        <Route path="policy" element={<PolicySimulation />} />
        <Route path="predictions" element={<PredictionCenter />} />
        <Route path="comparison" element={<SystemComparison />} />
        <Route path="insights" element={<InsightsCentre />} />
        <Route path="reports" element={<ReportsCentre />} />
        <Route path="sustainability" element={<SustainabilityCentre />} />

        {/* Protected administrative routes */}
        <Route element={<ProtectedRoute />}>
          <Route element={<RoleRoute allowedRoles={["super_admin"]} />}>
            <Route path="users" element={<UserManagement />} />
            <Route path="data-imports" element={<DataUpdateCentre />} />
          </Route>
        </Route>
      </Route>

      <Route path="home" element={<Navigate to="/" replace />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
