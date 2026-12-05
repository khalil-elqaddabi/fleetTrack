import { apiRequest } from "../api/api";

export function getTrucks(token, options = {}) {
  return apiRequest("/api/camions", { token, ...options });
}

export function getTruck(id, token, options = {}) {
  return apiRequest(`/api/camions/${encodeURIComponent(id)}`, { token, ...options });
}

export function getTruckCount(token, options = {}) {
  return apiRequest("/api/camions/count", { token, ...options });
}

export function createTruck(truck, token) {
  return apiRequest("/api/camions", { method: "POST", token, body: JSON.stringify(truck) });
}

export function updateTruck(id, truck, token) {
  return apiRequest(`/api/camions/${id}`, { method: "PUT", token, body: JSON.stringify(truck) });
}

export function deleteTruck(id, token) {
  return apiRequest(`/api/camions/${id}`, { method: "DELETE", token });
}

export function getTrips(token, options = {}) {
  return apiRequest("/api/trajets", { token, ...options });
}

export function getMyTrips(token, options = {}) {
  return apiRequest("/api/trajets/mes-trajets", { token, ...options });
}

export function getRemorques(token, options = {}) {
  return apiRequest("/api/remorques", { token, ...options });
}

export function getRemorque(id, token, options = {}) {
  return apiRequest(`/api/remorques/${id}`, { token, ...options });
}

export function createRemorque(remorque, token) {
  return apiRequest("/api/remorques", { method: "POST", token, body: JSON.stringify(remorque) });
}

export function updateRemorque(id, remorque, token) {
  return apiRequest(`/api/remorques/${id}`, { method: "PUT", token, body: JSON.stringify(remorque) });
}

export function getTrajet(id, token, options = {}) {
  return apiRequest(`/api/trajets/${id}`, { token, ...options });
}

export function createTrajet(trajet, token) {
  return apiRequest("/api/trajets", { method: "POST", token, body: JSON.stringify(trajet) });
}

export function updateTrajet(id, trajet, token) {
  return apiRequest(`/api/trajets/${id}`, { method: "PUT", token, body: JSON.stringify(trajet) });
}

export function updateTrajetStatus(id, status, token) {
  return apiRequest(`/api/trajets/${id}/status`, { method: "PATCH", token, body: JSON.stringify({ status }) });
}

export function getMaintenances(token, options = {}) {
  return apiRequest("/api/maintenances", { token, ...options });
}
