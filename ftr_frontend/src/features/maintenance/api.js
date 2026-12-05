import { apiRequest } from "../../api/api";

export const listMaintenances = (token, options = {}) => apiRequest("/api/maintenances", { token, ...options });
export const createMaintenance = (body, token) => apiRequest("/api/maintenances", { method: "POST", token, body: JSON.stringify(body) });
export const updateMaintenance = (id, body, token) => apiRequest(`/api/maintenances/${encodeURIComponent(id)}`, { method: "PUT", token, body: JSON.stringify(body) });
export const deleteMaintenance = (id, token) => apiRequest(`/api/maintenances/${encodeURIComponent(id)}`, { method: "DELETE", token });
export const listMaintenanceRules = (token, options = {}) => apiRequest("/api/maintenance-rules", { token, ...options });
export const createMaintenanceRule = (body, token) => apiRequest("/api/maintenance-rules", { method: "POST", token, body: JSON.stringify(body) });
export const updateMaintenanceRule = (id, body, token) => apiRequest(`/api/maintenance-rules/${encodeURIComponent(id)}`, { method: "PUT", token, body: JSON.stringify(body) });
export const deleteMaintenanceRule = (id, token) => apiRequest(`/api/maintenance-rules/${encodeURIComponent(id)}`, { method: "DELETE", token });
export const checkMaintenanceRule = (resourceType, resourceId, token, options = {}) => apiRequest(`/api/maintenance-rules/check/${encodeURIComponent(resourceType)}/${encodeURIComponent(resourceId)}`, { token, ...options });
