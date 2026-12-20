// app.js

const express = require("express");
const helmet = require("helmet");
const compression = require("compression");
const cors = require("cors");
const swaggerUi = require("swagger-ui-express");
const YAML = require("yaml");
const fs = require("fs");
const path = require("path");
const config = require("./config");
const routes = require("./routes");
const { corsOrigin } = require("./utils/http/corsOrigin");

// The API process needs adapters registered for endListing on delete.
require("./services/marketplace/registerAdapters").registerAdapters();
const { requestLogger, errorLogger } = require("./middlewares/logging");
const notFound = require("./middlewares/notFound");
const errorHandler = require("./middlewares/errorHandler");
const requestId = require("./middlewares/requestId");
const uploadHeaders = require("./middlewares/uploadHeaders");
const { UPLOAD_CACHE } = require("./constants/upload.constants");

const app = express();

// NOTE: private hops only (no spoofed req.ip); add public proxies' ranges.
app.set("trust proxy", "loopback, uniquelocal");

// Core middlewares
app.use(requestId);
app.use(helmet());
app.use(
  cors({
    origin: corsOrigin,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Tenant-Slug", "X-Chat-Token"],
    // Lets the dashboard name a download as the server does.
    exposedHeaders: ["Content-Disposition"],
    credentials: true,
  })
);
app.use(express.json({
  limit: "1mb",
  verify: (_req, _res, buf) => { _req.rawBody = buf; },
}));
app.use(express.urlencoded({ extended: true }));
app.use(compression());

app.use("/uploads", uploadHeaders, express.static(config.uploads.dir, UPLOAD_CACHE));

// Auto logging (request/response)
app.use(requestLogger);

// Routes
app.use("/api/v1", routes);

// The full API map helps an attacker more than a customer.
if (config.env !== "production") {
  const spec = YAML.parse(fs.readFileSync(path.join(__dirname, "../docs/openapi.yaml"), "utf8"));
  app.use("/docs", swaggerUi.serve, swaggerUi.setup(spec));
  app.get("/docs.json", (_req, res) => res.json(spec));
}

// 404 & error handling
app.use(notFound);
app.use(errorLogger); // logs stack traces with winston
app.use(errorHandler);

module.exports = app;
