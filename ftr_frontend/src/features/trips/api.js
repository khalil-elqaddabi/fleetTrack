import { apiRequest } from "../../api/api";

export const getMissionOrderUrl = (id, token, options = {}) =>
  apiRequest(`/api/v2/trips/${encodeURIComponent(id)}/mission-order-url`, { token, ...options });
export const submitMissionReport = (id, report, token) =>
  apiRequest(`/api/trajets/${encodeURIComponent(id)}/mileage-fuel`, {
    method: "PUT",
    token,
    body: JSON.stringify({
      departureMileage: Number(report.startKm),
      arrivalMileage: Number(report.endKm),
      fuelConsumed: Number(report.fuelLitres),
      ...(report.note ? { remarks: report.note } : {}),
    }),
  });

export const getTrip = (id, token, options = {}) =>
  apiRequest(`/api/trajets/${encodeURIComponent(id)}`, { token, ...options });
export const getAdminTrips = (token, options = {}) => apiRequest("/api/trajets", { token, ...options });
export const getDriverTrips = (token, options = {}) => apiRequest("/api/trajets/mes-trajets", { token, ...options });
export const changeTripStatus = (id, status, token) => apiRequest(`/api/trajets/${encodeURIComponent(id)}/status`, { method: "PATCH", token, body: JSON.stringify({ status }) });
