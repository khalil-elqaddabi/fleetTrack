import { queryOptions } from "@tanstack/react-query";
import { privateKeys } from "../../app/queryKeys";
import { getAdminTrips, getDriverTrips, getTrip } from "./api";

export const tripsQuery = (scope, role, token) => queryOptions({
  queryKey: role === "ADMIN" ? privateKeys(scope).trips.adminList : privateKeys(scope).trips.driverList,
  queryFn: ({ signal }) => role === "ADMIN" ? getAdminTrips(token, { signal }) : getDriverTrips(token, { signal }),
  enabled: Boolean(scope && token),
});
export const tripDetailQuery = (scope, id, token) => queryOptions({
  queryKey: privateKeys(scope).trips.detail(id),
  queryFn: ({ signal }) => getTrip(id, token, { signal }),
  enabled: Boolean(scope && id && token),
});
