import { queryOptions } from "@tanstack/react-query";
import { privateKeys } from "../../app/queryKeys";
import { getEcoPerformance, getFinancialEsg, getTireHealth, getUtilizationTrends } from "./api";

export const ecoQuery = (scope, token) => queryOptions({ queryKey: privateKeys(scope).analytics.eco, queryFn: ({ signal }) => getEcoPerformance(token, { signal }), enabled: Boolean(scope && token) });
export const tiresQuery = (scope, token) => queryOptions({ queryKey: privateKeys(scope).analytics.tireHealth, queryFn: ({ signal }) => getTireHealth(token, { signal }), enabled: Boolean(scope && token) });
export const financialQuery = (scope, token, filters) => {
  const params = Object.fromEntries(Object.entries(filters || {}).filter(([, value]) => Boolean(value)));
  return queryOptions({ queryKey: privateKeys(scope).analytics.financial(params), queryFn: ({ signal }) => getFinancialEsg(token, params, { signal }), enabled: Boolean(scope && token) });
};
export const utilizationQuery = (scope, token) => queryOptions({ queryKey: privateKeys(scope).analytics.utilization, queryFn: ({ signal }) => getUtilizationTrends(token, { signal }), enabled: Boolean(scope && token) });
