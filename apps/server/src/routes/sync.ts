import type { FastifyInstance } from "fastify";
import { getDb } from "../db/connection.js";
import { processSyncOperations } from "../services/sync-processor.js";
import { SyncRequestSchema } from "@shooptrax/shared";

export async function syncRoutes(app: FastifyInstance): Promise<void> {
  app.post("/sync", async (request, reply) => {
    const parseResult = SyncRequestSchema.safeParse(request.body);
    if (!parseResult.success) {
      reply.code(400).send({ error: "Invalid request body", details: parseResult.error.flatten() });
      return;
    }

    const { operations } = parseResult.data;
    const db = getDb();
    const result = processSyncOperations(db, operations);

    reply.send(result);
  });

  app.get("/backup", async (_request, reply) => {
    const db = getDb();

    const collection = db.prepare("SELECT * FROM collection").all();
    const players = db.prepare("SELECT * FROM players").all();
    const plays = db.prepare("SELECT * FROM plays ORDER BY played_at DESC").all();
    const play_participants = db.prepare("SELECT * FROM play_participants").all();

    reply.send({
      exported_at: new Date().toISOString(),
      collection,
      players,
      plays,
      play_participants,
    });
  });
}
