import { apiRequest } from "../api/api";

export function getChauffeursCount(token, options = {}) {
  return apiRequest("/api/users/chauffeurs/count", { token, ...options });
}

export function getUsers(token, options = {}) {
  return apiRequest("/api/users", { token, ...options });
}

export function createChauffeur(user, token) {
  return apiRequest("/api/users/chauffeurs", {
    method: "POST",
    token,
    body: JSON.stringify(user),
  });
}

export function updateChauffeurStatus(id, isActive, token) {
  return apiRequest(`/api/users/${id}/status`, {
    method: "PATCH",
    token,
    body: JSON.stringify({ isActive }),
  });
}
