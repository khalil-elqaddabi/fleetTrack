import { apiRequest } from "../../api/api";

export const listTires = (token, options = {}) => apiRequest("/api/pneus", { token, ...options });
export const createTire = (body, token) => apiRequest("/api/pneus", { method: "POST", token, body: JSON.stringify(body) });
export const updateTire = (id, body, token) => apiRequest(`/api/pneus/${encodeURIComponent(id)}`, { method: "PUT", token, body: JSON.stringify(body) });
export const updateTireMileage = (id, currentMileage, token) => apiRequest(`/api/pneus/${encodeURIComponent(id)}/mileage`, { method: "PUT", token, body: JSON.stringify({ currentMileage }) });
export const deleteTire = (id, token) => apiRequest(`/api/pneus/${encodeURIComponent(id)}`, { method: "DELETE", token });
