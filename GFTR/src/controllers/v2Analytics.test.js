jest.mock("../models/Trajet", () => ({ aggregate: jest.fn() }));
jest.mock("../models/Pneu", () => ({ aggregate: jest.fn() }));
jest.mock("../models/Camion", () => ({ countDocuments: jest.fn() }));
const Trajet = require("../models/Trajet");
const Pneu = require("../models/Pneu");
const Camion = require("../models/Camion");
const service = require("../services/analyticsService");
const controller = require("./analyticsController");

describe("v2 analytics service", () => {
  beforeEach(() => jest.clearAllMocks());

  test("returns empty eco and tire aggregates as empty arrays", async () => {
    Trajet.aggregate.mockResolvedValueOnce([]);
    Pneu.aggregate.mockResolvedValueOnce([]);
    await expect(service.getDriversEcoPerformance()).resolves.toEqual([]);
    await expect(service.getTiresHealthMatrix()).resolves.toEqual([]);
    expect(Trajet.aggregate).toHaveBeenCalledTimes(1);
    expect(Pneu.aggregate).toHaveBeenCalledTimes(1);
  });

  test("reports financial data gaps and only aggregates stored fuel/distance", async () => {
    Trajet.aggregate.mockResolvedValueOnce([{ totalTrips: 2, totalDistance: 240, totalFuelConsumed: 80, co2TonnesEstimate: 0.214 }]);
    const result = await service.getTripsFinancialESG({ startDate: "2026-01-01", endDate: "2026-01-31" });
    expect(result.financialMetricsAvailable).toBe(false);
    expect(result.data[0]).toEqual(expect.objectContaining({ totalDistance: 240, totalFuelConsumed: 80 }));
    expect(result.data[0]).not.toHaveProperty("cost");
    expect(result.data[0]).not.toHaveProperty("profitability");
    const pipeline = Trajet.aggregate.mock.calls[0][0];
    expect(pipeline[0].$match.plannedStartDate).toEqual({
      $gte: new Date("2026-01-01T00:00:00.000Z"),
      $lte: new Date("2026-01-31T23:59:59.999Z"),
    });
  });

  test("uses stored fleet/trip records and never writes maintenance estimates", async () => {
    Camion.countDocuments.mockResolvedValueOnce(2);
    Trajet.aggregate.mockResolvedValueOnce([{ _id: "2026-01", plannedMissionHours: 48, completedTrips: 3 }]);
    const result = await service.getFleetUtilizationTrends();
    expect(result[0]).toEqual(expect.objectContaining({
      fleetSize: 2,
      plannedMissionHours: 48,
      scheduledUtilizationPercent: expect.any(Number),
      maintenanceHours: null,
      maintenanceHoursAvailable: false,
    }));
    expect(Camion.countDocuments).toHaveBeenCalledWith({ isArchived: false });
    expect(Trajet.aggregate).toHaveBeenCalledTimes(1);
  });

  test("rejects invalid financial date ranges before querying", async () => {
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    const next = jest.fn();
    await controller.getTripsFinancialESG({ query: { startDate: "2026-02-01", endDate: "2026-01-01" } }, res, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400 }));
    expect(Trajet.aggregate).not.toHaveBeenCalled();
  });
});
