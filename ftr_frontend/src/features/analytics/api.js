import { apiRequest } from "../../api/api";

export const getEcoPerformance = (token, options = {}) => apiRequest("/api/v2/analytics/drivers/eco-performance", { token, ...options });
export const getTireHealth = (token, options = {}) => apiRequest("/api/v2/analytics/tires/health-matrix", { token, ...options });
export const getFinancialEsg = (token, filters = {}, options = {}) => {
  const params = new URLSearchParams();
  if (filters.startDate) params.set("startDate", filters.startDate);
  if (filters.endDate) params.set("endDate", filters.endDate);
  const query = params.size ? `?${params}` : "";
  return apiRequest(`/api/v2/analytics/trips/financial-esg${query}`, { token, ...options });
};
export const getUtilizationTrends = (token, options = {}) => apiRequest("/api/v2/analytics/fleet/utilization-trends", { token, ...options });
