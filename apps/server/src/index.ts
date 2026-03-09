import "dotenv/config";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import Fastify from "fastify";
import cors from "@fastify/cors";
import fastifyStatic from "@fastify/static";
import { getDb, closeDb } from "./db/connection.js";
import { runMigrations } from "./db/migrations.js";
import { seedCatalog } from "./db/seed-catalog.js";
import { initBggProxy } from "./services/bgg-proxy.js";
import { initUpcLookup } from "./services/upc-lookup.js";
import { apiKeyAuth } from "./middleware/auth.js";
import { healthRoutes } from "./routes/health.js";
import { gamesRoutes } from "./routes/games.js";
import { bggRoutes } from "./routes/bgg.js";
import { syncRoutes } from "./routes/sync.js";
import { collectionRoutes } from "./routes/collection.js";
import { playsRoutes } from "./routes/plays.js";
import { statsRoutes } from "./routes/stats.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const PORT = parseInt(process.env["SERVER_PORT"] ?? "3000", 10);
const CSV_PATH = process.env["CSV_PATH"] ?? "./data/boardgames.csv";

async function main(): Promise<void> {
  // Initialize database
  const db = getDb();
  runMigrations(db);
  initBggProxy(db);
  initUpcLookup(db);

  // Seed game catalog from CSV (idempotent)
  await seedCatalog(db, CSV_PATH);

  // Create Fastify server
  const app = Fastify({
    logger: {
      level: process.env["NODE_ENV"] === "production" ? "info" : "debug",
    },
  });

  await app.register(cors, {
    origin: true, // Allow all origins for personal home server use
  });

  // Serve PWA static files (before auth, so the app shell is always accessible)
  const publicDir = path.join(__dirname, "../public");
  await app.register(fastifyStatic, {
    root: publicDir,
    prefix: "/",
    decorateReply: false,
    wildcard: false,
  });

  // Public route (no auth)
  await app.register(healthRoutes);

  // Protected routes — scoped so auth hook only applies to these
  await app.register(async (protectedApp) => {
    protectedApp.addHook("onRequest", apiKeyAuth);
    await protectedApp.register(gamesRoutes);
    await protectedApp.register(bggRoutes);
    await protectedApp.register(syncRoutes);
    await protectedApp.register(collectionRoutes);
    await protectedApp.register(playsRoutes);
    await protectedApp.register(statsRoutes);
  });

  // SPA fallback — serve index.html for any unmatched non-API route
  app.setNotFoundHandler((request, reply) => {
    // API routes that aren't found should return 404 JSON, not the SPA
    if (request.url.startsWith("/api/") || request.url.startsWith("/health") ||
        request.url.startsWith("/games") || request.url.startsWith("/bgg") ||
        request.url.startsWith("/sync") || request.url.startsWith("/backup") ||
        request.url.startsWith("/collection") || request.url.startsWith("/plays") ||
        request.url.startsWith("/players") || request.url.startsWith("/stats")) {
      reply.code(404).send({ error: "Not found" });
      return;
    }
    // For all other routes, try to serve the SPA shell
    const indexPath = path.join(__dirname, "../public/index.html");
    if (!fs.existsSync(indexPath)) {
      reply.code(503).send({ error: "Web UI not built. Run: pnpm --filter @shooptrax/web build" });
      return;
    }
    reply.sendFile("index.html");
  });

  // Graceful shutdown
  const shutdown = async (): Promise<void> => {
    await app.close();
    closeDb();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  await app.listen({ port: PORT, host: "0.0.0.0" });
  console.log(`Shooptrax server running on port ${PORT}`);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
