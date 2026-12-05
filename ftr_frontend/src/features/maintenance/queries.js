import { queryOptions } from "@tanstack/react-query";
import { privateKeys } from "../../app/queryKeys";
import { listMaintenances, listMaintenanceRules, checkMaintenanceRule } from "./api";

export const maintenanceQuery = (scope, token) => queryOptions({ queryKey: privateKeys(scope).maintenance.records, queryFn: ({ signal }) => listMaintenances(token, { signal }), enabled: Boolean(scope && token) });
export const maintenanceRulesQuery = (scope, token) => queryOptions({ queryKey: privateKeys(scope).maintenance.rules, queryFn: ({ signal }) => listMaintenanceRules(token, { signal }), enabled: Boolean(scope && token) });
export const maintenanceCheckQuery = (scope, resourceType, resourceId, token) => queryOptions({ queryKey: privateKeys(scope).maintenance.check(resourceType, resourceId), queryFn: ({ signal }) => checkMaintenanceRule(resourceType, resourceId, token, { signal }), enabled: Boolean(scope && resourceType && resourceId && token) });
