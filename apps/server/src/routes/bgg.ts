import type { FastifyInstance } from "fastify";
import { bggSearch, bggGameDetail } from "../services/bgg-proxy.js";

export async function bggRoutes(app: FastifyInstance): Promise<void> {
  app.get<{ Querystring: { q?: string } }>("/bgg/search", async (request, reply) => {
    const { q } = request.query;

    if (!q || q.trim().length < 2) {
      reply.code(400).send({ error: "Query must be at least 2 characters" });
      return;
    }

    const results = await bggSearch(q.trim());
    reply.send({ results });
  });

  app.get<{ Params: { bggId: string } }>("/bgg/game/:bggId", async (request, reply) => {
    const detail = await bggGameDetail(request.params.bggId);

    if (!detail) {
      reply.code(404).send({ error: "Game not found on BGG" });
      return;
    }

    reply.send(detail);
  });
}
