import type { FastifyInstance } from "fastify";
import { getDb } from "../db/connection.js";

export async function healthRoutes(app: FastifyInstance): Promise<void> {
  app.get("/health", async (_request, reply) => {
    const db = getDb();
    const row = db.prepare("SELECT COUNT(*) as count FROM games").get() as { count: bigint };
    const syncRow = db.prepare("SELECT COUNT(*) as count FROM sync_queue").get() as { count: bigint };

    reply.send({
      status: "ok",
      catalog_size: Number(row.count),
      pending_sync: Number(syncRow.count),
    });
  });
}
