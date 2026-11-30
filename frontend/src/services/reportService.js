
import { getAuthToken } from "./api";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api";

const sustainabilityExports = {
  pdf: {
    path: "/sustainability/exports/pdf/",
    filename: "healthresilience_sustainability_report.pdf",
  },
  resources: {
    path: "/sustainability/exports/resources.csv",
    filename: "healthresilience_sustainability_resources.csv",
  },
  waste: {
    path: "/sustainability/exports/waste.csv",
    filename: "healthresilience_sustainability_waste.csv",
  },
  inventory: {
    path: "/sustainability/exports/inventory.csv",
    filename: "healthresilience_sustainability_inventory.csv",
  },
};

async function downloadFile(path) {
  const token = getAuthToken();

  const headers = {};

  if (token) {
    headers.Authorization = `Token ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "GET",
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));

    throw new Error(
      errorData.error ||
      errorData.detail ||
      `Download failed. Server returned ${response.status}.`
    );
  }

  return response.blob();
}

export async function downloadReport(reportType) {
  return downloadFile(`/reports/${encodeURIComponent(reportType)}/`);
}

export async function downloadSustainabilityExport(
  exportType,
  filters = {}
) {
  const exportConfig = sustainabilityExports[exportType];

  if (!exportConfig) {
    throw new Error("Invalid sustainability export type.");
  }

  const params = new URLSearchParams();

  if (filters.system_id) {
    params.set("system_id", filters.system_id);
  }

  if (filters.year) {
    params.set("year", filters.year);
  }

  if (filters.quarter) {
    params.set("quarter", filters.quarter);
  }

  const query = params.toString();
  const path = query
    ? `${exportConfig.path}?${query}`
    : exportConfig.path;

  const blob = await downloadFile(path);

  return {
    blob,
    filename: exportConfig.filename,
  };
}
