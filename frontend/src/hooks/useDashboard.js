import { useCallback, useEffect, useState } from "react";
import { getDashboardOverview, getHealthSystems } from "../services/dashboardService";
import { getCapacityAnalytics, getRecoveryAnalytics } from "../services/analyticsService";
import { getArray } from "../utils/data";

export default function useDashboard() {
  const [overview, setOverview] = useState(null);
  const [systems, setSystems] = useState([]);
  const [capacity, setCapacity] = useState(null);
  const [recovery, setRecovery] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [overviewData, systemsData, capacityData, recoveryData] = await Promise.all([
        getDashboardOverview(),
        getHealthSystems(),
        getCapacityAnalytics(),
        getRecoveryAnalytics(),
      ]);
      const systemRows = getArray(systemsData);
      setOverview(overviewData);
      setSystems(systemRows);
      setCapacity(capacityData);
      setRecovery(recoveryData);
    } catch (err) {
      console.error("Dashboard data loading failed:", err);
      setError("Unable to load dashboard data. Check that the Django API is running and accessible.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { overview, systems, capacity, recovery, loading, error, refresh };
}
