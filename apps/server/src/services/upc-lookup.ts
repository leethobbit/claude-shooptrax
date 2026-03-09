import type { Db } from "../db/connection.js";

const BARCODE_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

let _db: Db | null = null;

export function initUpcLookup(db: Db): void {
  _db = db;
}

function getDb(): Db {
  if (!_db) throw new Error("UPC lookup not initialized");
  return _db;
}

function getCached(key: string): unknown | null {
  const db = getDb();
  const row = db
    .prepare("SELECT response_json, expires_at FROM bgg_cache WHERE cache_key = ?")
    .get(key) as { response_json: string; expires_at: string } | undefined;

  if (!row) return null;
  if (new Date(row.expires_at) < new Date()) {
    db.prepare("DELETE FROM bgg_cache WHERE cache_key = ?").run(key);
    return null;
  }
  return JSON.parse(row.response_json);
}

function setCache(key: string, data: unknown, ttlMs: number): void {
  const db = getDb();
  const now = new Date();
  const expires = new Date(now.getTime() + ttlMs);
  db.prepare(`
    INSERT OR REPLACE INTO bgg_cache (cache_key, response_json, cached_at, expires_at)
    VALUES (?, ?, ?, ?)
  `).run(key, JSON.stringify(data), now.toISOString(), expires.toISOString());
}

export async function upcLookup(upc: string): Promise<string | null> {
  const cacheKey = `barcode:${upc}`;
  const cached = getCached(cacheKey);
  if (cached) return cached as string;

  const res = await fetch(`https://api.upcitemdb.com/prod/trial/lookup?upc=${upc}`);
  if (!res.ok) return null;

  const data = await res.json() as { items?: { title?: string }[] };
  const title = data.items?.[0]?.title ?? null;
  if (title) setCache(cacheKey, title, BARCODE_TTL_MS);
  return title;
}
