import type { FastifyInstance } from "fastify";
import { getDb } from "../db/connection.js";

export async function statsRoutes(app: FastifyInstance): Promise<void> {
  app.get("/stats", async (_request, reply) => {
    const db = getDb();

    const totalPlays = (db.prepare("SELECT COUNT(*) AS count FROM plays").get() as { count: number }).count;

    const totalOwned = (
      db.prepare("SELECT COUNT(*) AS count FROM collection WHERE status = 'owned'").get() as { count: number }
    ).count;

    const topGames = db
      .prepare(
        `SELECT p.game_id, g.title, COUNT(*) AS play_count, MAX(p.played_at) AS last_played
         FROM plays p
         JOIN games g ON g.id = p.game_id
         GROUP BY p.game_id
         ORDER BY play_count DESC
         LIMIT 20`
      )
      .all();

    const playerStats = db
      .prepare(
        `SELECT pl.id AS player_id, pl.name,
                COUNT(pp.id) AS play_count,
                SUM(CASE WHEN pp.is_winner = 1 THEN 1 ELSE 0 END) AS win_count
         FROM players pl
         LEFT JOIN play_participants pp ON pp.player_id = pl.id
         GROUP BY pl.id
         ORDER BY play_count DESC`
      )
      .all() as Array<{ player_id: string; name: string; play_count: number; win_count: number }>;

    const playerStatsWithRate = playerStats.map((p) => ({
      ...p,
      win_rate: p.play_count > 0 ? Math.round((p.win_count / p.play_count) * 100) : 0,
    }));

    reply.send({
      total_plays: totalPlays,
      total_owned: totalOwned,
      top_games: topGames,
      player_stats: playerStatsWithRate,
    });
  });
}
