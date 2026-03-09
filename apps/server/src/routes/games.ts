import type { FastifyInstance } from "fastify";
import { getDb } from "../db/connection.js";
import { bggSearch } from "../services/bgg-proxy.js";
import { upcLookup } from "../services/upc-lookup.js";

export async function gamesRoutes(app: FastifyInstance): Promise<void> {
  app.get<{
    Querystring: { q?: string; limit?: string; offset?: string };
  }>("/games/search", async (request, reply) => {
    const { q, limit = "20", offset = "0" } = request.query;

    if (!q || q.trim().length < 2) {
      reply.code(400).send({ error: "Query must be at least 2 characters" });
      return;
    }

    const db = getDb();
    const lim = Math.min(parseInt(limit, 10) || 20, 100);
    const off = parseInt(offset, 10) || 0;

    const rows = db
      .prepare(`
        SELECT g.id, g.bgg_id, g.title, g.year, g.avg_rating, g.bgg_rank, g.thumbnail_url
        FROM games_fts fts
        JOIN games g ON g.rowid = fts.rowid
        WHERE games_fts MATCH ?
        ORDER BY fts.rank
        LIMIT ? OFFSET ?
      `)
      .all(`${q}*`, lim, off);

    reply.send({ results: rows, query: q });
  });

  app.get<{
    Querystring: { sort?: string; limit?: string; offset?: string };
  }>("/games/browse", async (request, reply) => {
    const { sort = "rank", limit = "20", offset = "0" } = request.query;
    const db = getDb();
    const lim = Math.min(parseInt(limit, 10) || 20, 100);
    const off = parseInt(offset, 10) || 0;

    const orderBy = sort === "rating" ? "avg_rating DESC NULLS LAST" : "bgg_rank ASC NULLS LAST";

    const rows = db
      .prepare(`
        SELECT id, bgg_id, title, year, avg_rating, bgg_rank, thumbnail_url
        FROM games
        WHERE bgg_rank IS NOT NULL
        ORDER BY ${orderBy}
        LIMIT ? OFFSET ?
      `)
      .all(lim, off);

    reply.send({ results: rows });
  });

  app.get<{ Params: { bggId: string } }>("/games/:bggId", async (request, reply) => {
    const db = getDb();
    const row = db.prepare("SELECT * FROM games WHERE bgg_id = ?").get(request.params.bggId);

    if (!row) {
      reply.code(404).send({ error: "Game not found" });
      return;
    }

    reply.send(row);
  });

  app.get<{ Params: { upc: string } }>("/games/barcode/:upc", async (request, reply) => {
    const { upc } = request.params;
    if (!/^\d{8,14}$/.test(upc)) {
      reply.code(400).send({ error: "Invalid barcode format" });
      return;
    }
    const productName = await upcLookup(upc);
    if (!productName) {
      reply.send({ results: [], productName: null });
      return;
    }
    const results = await bggSearch(productName);
    reply.send({ results, productName });
  });
}
