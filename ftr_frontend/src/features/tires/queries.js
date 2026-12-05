import { queryOptions } from "@tanstack/react-query";
import { privateKeys } from "../../app/queryKeys";
import { listTires } from "./api";

const belongsToTruck = (tire, truckId) => String(tire.camionId?._id || tire.camionId || "") === String(truckId);
export const tiresForTruckQuery = (scope, truckId, token) => queryOptions({
  queryKey: privateKeys(scope).tires.byTruck(truckId),
  queryFn: async ({ signal }) => {
    const result = await listTires(token, { signal });
    return { ...result, pneus: (result.pneus || []).filter((tire) => belongsToTruck(tire, truckId)) };
  },
  enabled: Boolean(scope && truckId && token),
});
