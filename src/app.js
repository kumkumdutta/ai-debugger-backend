import Fastify from "fastify";
import cors from "@fastify/cors";
import swagger from "@fastify/swagger";
import swaggerUI from "@fastify/swagger-ui";
import dotenv from "dotenv";

import {
  analyzeError,
  getErrors,
  getErrorStats,
} from "./modules/error/error.controller.js";
import { connectDB } from "./config/db.js";

dotenv.config();

const app = Fastify({ logger: true });

// plugins
await app.register(cors, { origin: true });

await app.register(swagger, {
  openapi: {
    info: {
      title: "AI Debugger API",
      version: "1.0.0",
    },
    servers: [{ url: "http://localhost:3000" }],
  },
});

await app.register(swaggerUI, {
  routePrefix: "/docs",
});

// health check
app.get("/health", async () => ({ status: "ok" }));

// routes
app.post("/analyze-error", analyzeError);
app.get("/errors", getErrors);
app.get("/errors/stats", getErrorStats);

// start
const start = async () => {
  try {
    await connectDB();
    await app.listen({ port: process.env.PORT || 3000 });
    console.log("Server running 🚀");
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();