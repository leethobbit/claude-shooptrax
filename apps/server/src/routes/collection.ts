import type { FastifyInstance } from "fastify";
import { getDb } from "../db/connection.js";
import { CollectionStatusSchema } from "@shooptrax/shared";
import { z } from "zod";

const AddCollectionBodySchema = z.object({
  id: z.string().uuid(),
  game_id: z.string().uuid(),
  status: CollectionStatusSchema,
  added_at: z.string().datetime(),
  updated_at: z.string().datetime(),
});

export async function collectionRoutes(app: FastifyInstance): Promise<void> {
  app.get("/collection", async (_request, reply) => {
    const db = getDb();
    const rows = db
      .prepare(
        `SELECT c.id, c.game_id, c.status, c.added_at, c.updated_at, c.synced_at,
                g.title AS game_title, g.bgg_id AS game_bgg_id, g.year AS game_year,
                g.thumbnail_url AS game_thumbnail_url, g.avg_rating AS game_avg_rating,
                g.bgg_rank AS game_bgg_rank
         FROM collection c
         JOIN games g ON g.id = c.game_id
         ORDER BY c.added_at DESC`
      )
      .all();

    reply.send({ entries: rows });
  });

  app.post("/collection", async (request, reply) => {
    const parseResult = AddCollectionBodySchema.safeParse(request.body);
    if (!parseResult.success) {
      reply.code(400).send({ error: "Invalid request body", details: parseResult.error.flatten() });
      return;
    }

    const { id, game_id, status, added_at, updated_at } = parseResult.data;
    const db = getDb();
    const now = new Date().toISOString();

    db.prepare(
      `INSERT OR REPLACE INTO collection (id, game_id, status, added_at, updated_at, synced_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(id, game_id, status, added_at, updated_at, now);

    reply.code(201).send({ id });
  });

  app.delete<{ Params: { id: string } }>("/collection/:id", async (request, reply) => {
    const db = getDb();
    db.prepare("DELETE FROM collection WHERE id = ?").run(request.params.id);
    reply.code(204).send();
  });
}
