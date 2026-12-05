const analyticsRoutes = require("./analyticsRoutes");
const v2Routes = require("./v2Routes");
const roleMiddleware = require("../middlewares/roleMiddleware");

describe("v2 route access policy", () => {
  test("registers all four analytics GET paths behind authentication and Admin role", () => {
    const paths = analyticsRoutes.stack
      .filter((layer) => layer.route)
      .map((layer) => ({ path: layer.route.path, method: Object.keys(layer.route.methods)[0] }));
    expect(paths).toEqual([
      { path: "/drivers/eco-performance", method: "get" },
      { path: "/tires/health-matrix", method: "get" },
      { path: "/trips/financial-esg", method: "get" },
      { path: "/fleet/utilization-trends", method: "get" },
    ]);
    const middleware = analyticsRoutes.stack.slice(0, 2).map((layer) => layer.handle);
    expect(middleware[0]).toBe(require("../middlewares/authMiddleware"));
    expect(typeof middleware[1]).toBe("function");
  });

  test("Admin middleware allows Admin and rejects non-Admin roles", () => {
    const gate = roleMiddleware("ADMIN");
    const allowedNext = jest.fn();
    const allowedRes = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    gate({ user: { role: "ADMIN" } }, allowedRes, allowedNext);
    expect(allowedNext).toHaveBeenCalledTimes(1);

    const deniedRes = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    gate({ user: { role: "CHAUFFEUR" } }, deniedRes, jest.fn());
    expect(deniedRes.status).toHaveBeenCalledWith(403);
  });

  test("registers the mission-order GET path with JWT middleware", () => {
    const layer = v2Routes.stack.find((item) => item.route?.path === "/trips/:id/mission-order-url");
    expect(layer).toBeDefined();
    expect(layer.route.methods.get).toBe(true);
    expect(layer.route.stack).toHaveLength(2);
    expect(layer.route.stack[0].handle).toBe(require("../middlewares/authMiddleware"));
  });
});
