const analyticsService = require("../services/analyticsService");

const wrap = (handler) => async (req, res, next) => {
  try {
    const result = await handler(req);
    return res.status(200).json({ success: true, ...result });
  } catch (error) {
    return next(error);
  }
};

const getDriversEcoPerformance = wrap(async () => {
  const data = await analyticsService.getDriversEcoPerformance();
  return {
    count: data.length,
    data,
    scoreFormula: "clamp(100 - ((averageConsumptionLPer100Km - 30) * 2.5), 0, 100)",
    scoreAssumptions: "30 L/100 km is the reference consumption; 2.5 score points are deducted per L/100 km above the reference. This is a heuristic, not a certified driving score.",
  };
});

const getTiresHealthMatrix = wrap(async () => {
  const data = await analyticsService.getTiresHealthMatrix();
  return {
    count: data.length,
    data,
    measurementNote: "Wear percentage is derived from recorded currentMileage, installationMileage, and wearThreshold. No wear-life projection is calculated.",
  };
});

const getTripsFinancialESG = wrap(async (req) => {
  const { startDate, endDate } = req.query;
  const isValidDate = (value) =>
    !value ||
    (/^\d{4}-\d{2}-\d{2}$/.test(value) &&
      !Number.isNaN(Date.parse(value)) &&
      new Date(value).toISOString().slice(0, 10) === value);

  if (!isValidDate(startDate) || !isValidDate(endDate)) {
    const error = new Error("startDate and endDate must be valid dates in YYYY-MM-DD format");
    error.statusCode = 400;
    throw error;
  }
  if (startDate && endDate && startDate > endDate) {
    const error = new Error("startDate must be before or equal to endDate");
    error.statusCode = 400;
    throw error;
  }
  return analyticsService.getTripsFinancialESG({ startDate, endDate });
});

const getFleetUtilizationTrends = wrap(async () => {
  const data = await analyticsService.getFleetUtilizationTrends();
  return {
    count: data.length,
    data,
    metricNote: "Scheduled utilization uses planned trip hours divided by calendar fleet hours. Maintenance duration is unavailable because the Maintenance schema records dates and mileage, not service duration.",
  };
});

module.exports = {
  getDriversEcoPerformance,
  getTiresHealthMatrix,
  getTripsFinancialESG,
  getFleetUtilizationTrends,
};
