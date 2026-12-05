
const path = require("path");
const swaggerJsdoc = require("swagger-jsdoc");

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Fleet Transport Management API",
      version: "2.0.0",
      description:
        "FleetTrackPRO API. Legacy and v1 paths remain available; analytics and signed mission-order links are exposed under v2.",
    },
    servers: [
      {
        url: "http://localhost:5000",
        description: "Local Docker API",
      },
    ],
    tags: [
      { name: "Authentication" },
      { name: "Users" },
      { name: "Camions" },
      { name: "Remorques" },
      { name: "Pneus" },
      { name: "Trajets" },
      { name: "Maintenances" },
      { name: "Maintenance Rules" },
      { name: "Analytics v2" },
      { name: "Mission Orders v2" },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
      schemas: {
        Error: {
          type: "object",
          properties: {
            success: { type: "boolean", example: false },
            message: { type: "string", example: "Resource not found" },
          },
        },
      },
    },
  },
  apis: [path.join(__dirname, "../routes/*.js")],
};

module.exports = swaggerJsdoc(options);
