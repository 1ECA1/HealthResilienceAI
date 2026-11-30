
import { apiRequest } from "./api";

export async function runPolicySimulation(policyInputs) {
  return apiRequest("/analytics/policy-simulation/", {
    method: "POST",
    body: JSON.stringify(policyInputs),
  });
}
