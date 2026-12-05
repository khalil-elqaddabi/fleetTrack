const userRoutes = require("./userRoutes");
const camionRoutes = require("./camionRoutes");
const remorqueRoutes = require("./remorqueRoutes");
const trajetRoutes = require("./trajetRoutes");

const routes = (router) =>
  router.stack
    .filter((layer) => layer.route)
    .map((layer) => `${Object.keys(layer.route.methods).join(",").toUpperCase()} ${layer.route.path}`);

describe("v1 route compatibility", () => {
  test("retains user management and chauffeur count routes", () => {
    expect(routes(userRoutes)).toEqual([
      "GET /",
      "POST /chauffeurs",
      "PATCH /:id/status",
      "GET /chauffeurs/count",
    ]);
  });

  test("retains the Admin truck count and existing truck operations", () => {
    expect(routes(camionRoutes)).toContain("GET /count");
    expect(routes(camionRoutes)).toContain("POST /");
    expect(routes(camionRoutes)).toContain("PUT /:id");
    expect(routes(camionRoutes)).toContain("DELETE /:id");
  });

  test("retains trailer, trip status, mileage and direct PDF routes", () => {
    expect(routes(remorqueRoutes)).toEqual(expect.arrayContaining(["GET /", "GET /:id", "POST /", "PUT /:id", "DELETE /:id"]));
    expect(routes(trajetRoutes)).toEqual(expect.arrayContaining([
      "GET /:id",
      "PATCH /:id/status",
      "PUT /:id/mileage-fuel",
      "GET /:id/pdf",
      "GET /mes-trajets",
    ]));
  });
});
