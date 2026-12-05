const express = require("express");
const analyticsController = require("../controllers/analyticsController");
const authMiddleware = require("../middlewares/authMiddleware");
const roleMiddleware = require("../middlewares/roleMiddleware");

const router = express.Router();
router.use(authMiddleware, roleMiddleware("ADMIN"));

/**
 * @swagger
 * /api/v2/analytics/drivers/eco-performance:
 *   get:
 *     summary: Aggregate recorded completed-trip fuel performance by driver
 *     description: ecoScore is a heuristic clamp(100 - ((L/100km - 30) * 2.5), 0, 100); 30 L/100km and 2.5 points are explicit assumptions, not a certified score.
 *     tags: [Analytics v2]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Aggregated driver performance, count and formula assumptions }
 *       401: { description: Missing or invalid JWT }
 *       403: { description: Admin role required }
 *       500: { description: Aggregation failure }
 */
router.get("/drivers/eco-performance", analyticsController.getDriversEcoPerformance);
/**
 * @swagger
 * /api/v2/analytics/tires/health-matrix:
 *   get:
 *     summary: Derive tire wear from recorded tire mileage and thresholds
 *     description: Returns measured-field-derived wear only; no remaining-life projection is made.
 *     tags: [Analytics v2]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Tire wear matrix }
 *       401: { description: Missing or invalid JWT }
 *       403: { description: Admin role required }
 */
router.get("/tires/health-matrix", analyticsController.getTiresHealthMatrix);
/**
 * @swagger
 * /api/v2/analytics/trips/financial-esg:
 *   get:
 *     summary: Aggregate recorded trip distance, fuel and estimated CO2
 *     description: Cost and profitability are explicitly unavailable because no cost or revenue fields exist in the current data model.
 *     tags: [Analytics v2]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: startDate
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: endDate
 *         schema: { type: string, format: date }
 *     responses:
 *       200: { description: Trip aggregates, financial availability and emissions estimate note }
 *       400: { description: Invalid date or startDate after endDate }
 *       401: { description: Missing or invalid JWT }
 *       403: { description: Admin role required }
 */
router.get("/trips/financial-esg", analyticsController.getTripsFinancialESG);
/**
 * @swagger
 * /api/v2/analytics/fleet/utilization-trends:
 *   get:
 *     summary: Report monthly scheduled trip utilization
 *     description: Uses planned trip hours and fleet calendar hours. Maintenance duration is unavailable; this read performs no writes.
 *     tags: [Analytics v2]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Monthly scheduled utilization and maintenance availability }
 *       401: { description: Missing or invalid JWT }
 *       403: { description: Admin role required }
 */
router.get("/fleet/utilization-trends", analyticsController.getFleetUtilizationTrends);

module.exports = router;
