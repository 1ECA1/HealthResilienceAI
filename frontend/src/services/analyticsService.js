import { apiGet } from "./api";

export const getCapacityAnalytics = () => apiGet("/analytics/capacity/");

export const getRecoveryAnalytics = () => apiGet("/analytics/recovery/");

export const getSystemComparison = (systemIds) => {
  const ids = systemIds.join(",");
  return apiGet(`/analytics/comparison/?system_ids=${ids}`);
};

export const getInsightsOverview = () => apiGet("/analytics/insights/");

export const getPandemicShockRecovery = () =>
  apiGet("/analytics/shock-recovery/");