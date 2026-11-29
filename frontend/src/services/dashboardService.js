import { apiGet } from "./api";

export const getDashboardOverview = () => apiGet("/dashboard/overview/");
export const getHealthSystems = () => apiGet("/health-systems/");
