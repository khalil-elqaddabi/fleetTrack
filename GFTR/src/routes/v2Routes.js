const express = require("express");
const analyticsRoutes = require("./analyticsRoutes");
const authMiddleware = require("../middlewares/authMiddleware");
const trajetController = require("../controllers/trajetController");

const router = express.Router();

/**
 * @swagger
 * /api/v2/trips/{id}/mission-order-url:
 *   get:
 *     summary: Get a 15-minute signed mission-order download URL
 *     tags: [Mission Orders v2]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Presigned URL and lifetime in seconds
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               required: [success, url, expiresIn]
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 url: { type: string, format: uri }
 *                 expiresIn: { type: integer, example: 900 }
 *       401: { description: Missing or invalid JWT }
 *       403: { description: Not an Admin or assigned Chauffeur }
 *       404: { description: Trip not found }
 *       502: { description: Storage unavailable }
 */
router.use("/analytics", analyticsRoutes);
router.get(
  "/trips/:id/mission-order-url",
  authMiddleware,
  trajetController.getMissionOrderUrl,
);

module.exports = router;
