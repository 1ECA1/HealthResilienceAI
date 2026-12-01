
import { apiGet, apiRequest } from "./api";

const endpoints = {
  resources: "/sustainability/resources/",
  waste: "/sustainability/waste/",
  inventory: "/sustainability/inventory/",
  medicineConsumption: "/sustainability/medicine-consumption/",
};

function getEndpoint(type) {
  const endpoint = endpoints[type];

  if (!endpoint) {
    throw new Error("Invalid sustainability record type.");
  }

  return endpoint;
}

function buildQuery(filters = {}) {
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

  return query ? `?${query}` : "";
}

function normalizeRecords(response) {
  if (Array.isArray(response)) {
    return response;
  }

  if (Array.isArray(response?.results)) {
    return response.results;
  }

  if (Array.isArray(response?.value)) {
    return response.value;
  }

  return [];
}

export async function getSustainabilityRecords(filters = {}) {
  const query = buildQuery(filters);

  const [resources, waste, inventory] = await Promise.all([
    apiGet(`${endpoints.resources}${query}`),
    apiGet(`${endpoints.waste}${query}`),
    apiGet(`${endpoints.inventory}${query}`),
  ]);

  return {
    resources: normalizeRecords(resources),
    waste: normalizeRecords(waste),
    inventory: normalizeRecords(inventory),
  };
}

export async function saveSustainabilityRecord(
  type,
  payload,
  recordId = null
) {
  const endpoint = getEndpoint(type);
  const url = recordId ? `${endpoint}${recordId}/` : endpoint;

  return apiRequest(url, {
    method: recordId ? "PATCH" : "POST",
    body: JSON.stringify(payload),
  });
}

export async function deleteSustainabilityRecord(type, recordId) {
  const endpoint = getEndpoint(type);

  return apiRequest(`${endpoint}${recordId}/`, {
    method: "DELETE",
  });
}

export async function getMedicineStockoutForecast(filters = {}) {
  const params = new URLSearchParams();

  if (filters.system_id) {
    params.set("system_id", filters.system_id);
  }

  if (filters.month) {
    params.set("month", filters.month);
  }

  const query = params.toString();

  return apiGet(
    `/sustainability/predictions/medicine-stockouts/${query ? `?${query}` : ""}`
  );
}

export async function getMedicineConsumptionRecords(filters = {}) {
  const params = new URLSearchParams();

  if (filters.system_id) {
    params.set("system_id", filters.system_id);
  }

  if (filters.year) {
    params.set("year", filters.year);
  }

  if (filters.month) {
    params.set("month", filters.month);
  }

  const query = params.toString();

  const response = await apiGet(
    `${endpoints.medicineConsumption}${query ? `?${query}` : ""}`
  );

  return normalizeRecords(response);
}

export async function saveMedicineConsumptionRecord(payload, recordId = null) {
  const url = recordId
    ? `${endpoints.medicineConsumption}${recordId}/`
    : endpoints.medicineConsumption;

  return apiRequest(url, {
    method: recordId ? "PATCH" : "POST",
    body: JSON.stringify(payload),
  });
}

export async function deleteMedicineConsumptionRecord(recordId) {
  return apiRequest(`${endpoints.medicineConsumption}${recordId}/`, {
    method: "DELETE",
  });
}