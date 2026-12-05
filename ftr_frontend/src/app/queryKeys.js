export const privateScopeFor = (session) =>
  session?.scope || `${session?.user?._id || session?.user?.id || "anonymous"}:anonymous`;

export const privateKeys = (scope) => ({
  root: ["private", scope],
  trips: {
    all: ["private", scope, "trips"],
    adminList: ["private", scope, "trips", "admin-list"],
    driverList: ["private", scope, "trips", "driver-list"],
    detail: (id) => ["private", scope, "trips", "detail", id],
  },
  fleet: {
    trucks: ["private", scope, "fleet", "trucks"],
    truckDetail: (id) => ["private", scope, "fleet", "truck-detail", id],
    trailers: ["private", scope, "fleet", "trailers"],
  },
  maintenance: {
    all: ["private", scope, "maintenance"],
    records: ["private", scope, "maintenance", "records"],
    detail: (id) => ["private", scope, "maintenance", "detail", id],
    rules: ["private", scope, "maintenance", "rules"],
    check: (resourceType, resourceId) => ["private", scope, "maintenance", "check", resourceType, resourceId],
  },
  tires: {
    all: ["private", scope, "tires"],
    byTruck: (truckId) => ["private", scope, "tires", "by-truck", truckId],
    detail: (id) => ["private", scope, "tires", "detail", id],
  },
  reports: { all: ["private", scope, "reports"] },
  analytics: {
    all: ["private", scope, "analytics"],
    eco: ["private", scope, "analytics", "eco-performance"],
    tireHealth: ["private", scope, "analytics", "tire-health"],
    financial: (params) => ["private", scope, "analytics", "financial-esg", params],
    utilization: ["private", scope, "analytics", "utilization-trends"],
  },
});

export const clearPrivateQueries = async (queryClient, scope) => {
  const isPrivate = (query) => query.queryKey[0] === "private" && (!scope || query.queryKey[1] === scope);
  await queryClient.cancelQueries({ predicate: isPrivate });
  queryClient.removeQueries({ predicate: isPrivate });
};
