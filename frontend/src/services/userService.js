import { apiRequest } from "./api";

export function getUsers() {
  return apiRequest("/accounts/users/");
}

export function getOrganizations() {
  return apiRequest("/accounts/organizations/");
}

export function createUser(userData) {
  return apiRequest("/accounts/users/", {
    method: "POST",
    body: JSON.stringify(userData),
  });
}

export function updateUserStatus(userId, isActive) {
  return apiRequest(`/accounts/users/${userId}/`, {
    method: "PATCH",
    body: JSON.stringify({ is_active: isActive }),
  });
}

export function createOrganization(organizationData) {
  return apiRequest("/accounts/organizations/", {
    method: "POST",
    body: JSON.stringify(organizationData),
  });
}

export function updateUser(userId, userData) {
  return apiRequest(`/accounts/users/${userId}/`, {
    method: "PATCH",
    body: JSON.stringify(userData),
  });
}

export function getHealthSystems() {
  return apiRequest("/accounts/health-systems/");
}

export function getOrganizationHealthSystems(organizationId) {
  return apiRequest(
    `/accounts/organizations/${organizationId}/health-systems/`
  );
}

export function assignHealthSystem(organizationId, healthSystemId) {
  return apiRequest(
    `/accounts/organizations/${organizationId}/health-systems/`,
    {
      method: "POST",
      body: JSON.stringify({
        health_system: healthSystemId,
      }),
    }
  );
}

export function removeHealthSystemAccess(assignmentId) {
  return apiRequest(
    `/accounts/health-system-access/${assignmentId}/`,
    {
      method: "DELETE",
    }
  );
}