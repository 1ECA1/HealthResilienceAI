import { apiRequest } from "./api";

const TOKEN_KEY = "healthresilience_token";

export async function loginUser(credentials) {
  const data = await apiRequest("/accounts/login/", {
    method: "POST",
    body: JSON.stringify(credentials),
  });

  localStorage.setItem(TOKEN_KEY, data.token);

  return data.user;
}

export async function getCurrentUser() {
  return apiRequest("/accounts/me/");
}

export async function logoutUser() {
  try {
    await apiRequest("/accounts/logout/", {
      method: "POST",
    });
  } finally {
    localStorage.removeItem(TOKEN_KEY);
  }
}