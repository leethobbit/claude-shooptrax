import type { Db } from "../db/connection.js";
import { SYNC_ALLOWED_TABLES, type SyncQueueItem, type SyncError } from "@shooptrax/shared";

const ALLOWED_TABLES = new Set<string>(SYNC_ALLOWED_TABLES);

const ALLOWED_COLUMNS: Record<string, Set<string>> = {
  collection: new Set(["id", "game_id", "status", "added_at", "updated_at", "synced_at"]),
  players: new Set(["id", "name", "created_at", "updated_at", "synced_at"]),
  plays: new Set(["id", "game_id", "played_at", "duration_minutes", "location", "notes", "created_at", "updated_at", "synced_at"]),
  play_participants: new Set(["id", "play_id", "player_id", "score", "is_winner"]),
};

export function processSyncOperations(
  db: Db,
  operations: SyncQueueItem[]
): { processed: number; errors: SyncError[] } {
  let processed = 0;
  const errors: SyncError[] = [];

  db.exec("BEGIN");
  try {
    for (const op of operations) {
      try {
        // Security: validate table name against allowlist
        if (!ALLOWED_TABLES.has(op.table_name)) {
          throw new Error(`Table '${op.table_name}' is not allowed`);
        }

        const payload = op.payload as Record<string, unknown>;
        const table = op.table_name;

        if (op.operation === "INSERT") {
          applyInsert(db, table, payload);
        } else if (op.operation === "UPDATE") {
          applyUpdate(db, table, payload, op.record_id);
        } else if (op.operation === "DELETE") {
          applyDelete(db, table, op.record_id);
        }

        processed++;
      } catch (err) {
        errors.push({
          record_id: op.record_id,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  return { processed, errors };
}

function applyInsert(db: Db, table: string, payload: Record<string, unknown>): void {
  const allowedCols = ALLOWED_COLUMNS[table];
  const keys = Object.keys(payload).filter((k) => allowedCols?.has(k));
  if (keys.length === 0) throw new Error("Empty payload for INSERT");

  const cols = keys.join(", ");
  const placeholders = keys.map(() => "?").join(", ");
  const values = keys.map((k) => serializeValue(payload[k]));

  db.prepare(`INSERT OR REPLACE INTO ${table} (${cols}) VALUES (${placeholders})`).run(...values);
}

function applyUpdate(
  db: Db,
  table: string,
  payload: Record<string, unknown>,
  recordId: string
): void {
  const allowedCols = ALLOWED_COLUMNS[table];
  const keys = Object.keys(payload).filter((k) => k !== "id" && allowedCols?.has(k));
  if (keys.length === 0) return; // Nothing to update

  const setClause = keys.map((k) => `${k} = ?`).join(", ");
  const values = keys.map((k) => serializeValue(payload[k]));

  db.prepare(`UPDATE ${table} SET ${setClause} WHERE id = ?`).run(...values, recordId);
}

function applyDelete(db: Db, table: string, recordId: string): void {
  // Treat missing row as success (idempotent)
  db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(recordId);
}

function serializeValue(value: unknown): string | number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "boolean") return value ? 1 : 0;
  if (typeof value === "number") return value;
  if (typeof value === "string") return value;
  return JSON.stringify(value);
}
