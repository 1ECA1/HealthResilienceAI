import { apiGet } from "./api";

export const getIcuPrediction = (systemId) =>
  apiGet(`/predictions/icu/${encodeURIComponent(systemId)}/`);
