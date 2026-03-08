import type { FastifyInstance } from "fastify";
import { getDb } from "../db/connection.js";
import { LogPlayInputSchema, PlayerSchema } from "@shooptrax/shared";
import { z } from "zod";
import { v4 as uuidv4 } from "uuid";

const CreatePlayerBodySchema = PlayerSchema.pick({
  id: true,
  name: true,
  created_at: true,
  updated_at: true,
});

export async function playsRoutes(app: FastifyInstance): Promise<void> {
  app.get<{
    Querystring: { game_id?: string; limit?: string };
  }>("/plays", async (request, reply) => {
    const { game_id, limit = "50" } = request.query;
    const db = getDb();
    const lim = Math.min(parseInt(limit, 10) || 50, 200);

    const playsQuery = game_id
      ? `SELECT p.*, g.title AS game_title, g.thumbnail_url AS game_thumbnail_url
         FROM plays p
         JOIN games g ON g.id = p.game_id
         WHERE p.game_id = ?
         ORDER BY p.played_at DESC
         LIMIT ?`
      : `SELECT p.*, g.title AS game_title, g.thumbnail_url AS game_thumbnail_url
         FROM plays p
         JOIN games g ON g.id = p.game_id
         ORDER BY p.played_at DESC
         LIMIT ?`;

    const playRows = game_id
      ? (db.prepare(playsQuery).all(game_id, lim) as Record<string, unknown>[])
      : (db.prepare(playsQuery).all(lim) as Record<string, unknown>[]);

    const playIds = playRows.map((r) => r["id"] as string);
    const participants =
      playIds.length > 0
        ? (db
            .prepare(
              `SELECT pp.*, pl.name AS player_name
               FROM play_participants pp
               JOIN players pl ON pl.id = pp.player_id
               WHERE pp.play_id IN (${playIds.map(() => "?").join(",")})`
            )
            .all(...(playIds as string[])) as Record<string, unknown>[])
        : [];

    const participantsByPlay = new Map<string, unknown[]>();
    for (const p of participants) {
      const playId = p["play_id"] as string;
      if (!participantsByPlay.has(playId)) participantsByPlay.set(playId, []);
      participantsByPlay.get(playId)!.push({
        ...p,
        is_winner: p["is_winner"] === 1,
      });
    }

    const plays = playRows.map((p) => ({
      ...p,
      participants: participantsByPlay.get(p["id"] as string) ?? [],
    }));

    reply.send({ plays });
  });

  app.post("/plays", async (request, reply) => {
    const parseResult = LogPlayInputSchema.safeParse(request.body);
    if (!parseResult.success) {
      reply.code(400).send({ error: "Invalid request body", details: parseResult.error.flatten() });
      return;
    }

    const input = parseResult.data;
    const db = getDb();
    const now = new Date().toISOString();
    const playId = uuidv4();

    db.exec("BEGIN");
    try {
      db.prepare(
        `INSERT INTO plays (id, game_id, played_at, duration_minutes, location, notes, created_at, updated_at, synced_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        playId,
        input.game_id,
        input.played_at,
        input.duration_minutes,
        input.location,
        input.notes,
        now,
        now,
        now
      );

      for (const p of input.participants) {
        db.prepare(
          `INSERT INTO play_participants (id, play_id, player_id, score, is_winner)
           VALUES (?, ?, ?, ?, ?)`
        ).run(uuidv4(), playId, p.player_id, p.score, p.is_winner ? 1 : 0);
      }

      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    reply.code(201).send({ id: playId });
  });

  app.get("/players", async (_request, reply) => {
    const db = getDb();
    const rows = db.prepare("SELECT * FROM players ORDER BY name").all();
    reply.send({ players: rows });
  });

  app.post("/players", async (request, reply) => {
    const parseResult = CreatePlayerBodySchema.safeParse(request.body);
    if (!parseResult.success) {
      reply.code(400).send({ error: "Invalid request body", details: parseResult.error.flatten() });
      return;
    }

    const { id, name, created_at, updated_at } = parseResult.data;
    const db = getDb();
    const now = new Date().toISOString();

    db.prepare(
      `INSERT OR IGNORE INTO players (id, name, created_at, updated_at, synced_at)
       VALUES (?, ?, ?, ?, ?)`
    ).run(id, name, created_at, updated_at, now);

    reply.code(201).send({ id });
  });
}
