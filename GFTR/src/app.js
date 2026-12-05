const express = require("express");
const errorHandler = require("./middlewares/errorHandler");
const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./config/swagger");
const cors = require("cors");
const apiVersionMiddleware = require("./middlewares/apiVersionMiddleware");
const v1Routes = require("./routes/v1Routes");
const v2Routes = require("./routes/v2Routes");

const app = express();
app.use(
  cors({
    origin: "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);
app.use(express.json());
app.use("/api/v1", apiVersionMiddleware("1.0.0"), v1Routes);
app.use("/api/v2", apiVersionMiddleware("2.0.0"), v2Routes);
// Keep the original paths and response contracts for existing clients.
app.use("/api", apiVersionMiddleware("1.0.0"), v1Routes);
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.get("/", (req, res) => {
  res.json({
    message: "fleet Management API is running",
  });
});
app.use(errorHandler);
// app.use("/api/test", testRoutes);

module.exports = app;
