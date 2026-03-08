import { parseStringPromise } from "xml2js";
import PQueue from "p-queue";
import type { Db } from "../db/connection.js";
import type { BggSearchResult, BggGameDetail } from "@shooptrax/shared";

const BGG_API_BASE = "https://boardgamegeek.com/xmlapi2";

// Rate-limit BGG requests: max 2 concurrent, no burst
const queue = new PQueue({ concurrency: 2, interval: 1000, intervalCap: 2 });

// Cache TTLs
const SEARCH_TTL_MS = 24 * 60 * 60 * 1000;      // 24 hours
const DETAIL_TTL_MS = 7 * 24 * 60 * 60 * 1000;   // 7 days

let _db: Db | null = null;

export function initBggProxy(db: Db): void {
  _db = db;
}

function getDb(): Db {
  if (!_db) throw new Error("BGG proxy not initialized");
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

async function fetchXml(url: string): Promise<unknown> {
  return queue.add(async () => {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`BGG API error: ${response.status} ${response.statusText}`);
    const text = await response.text();
    return parseStringPromise(text, { explicitArray: false, mergeAttrs: true });
  });
}

export async function bggSearch(query: string): Promise<BggSearchResult[]> {
  const cacheKey = `search:${query.toLowerCase().trim()}`;
  const cached = getCached(cacheKey);
  if (cached) return cached as BggSearchResult[];

  const url = `${BGG_API_BASE}/search?query=${encodeURIComponent(query)}&type=boardgame,boardgameexpansion`;
  const parsed = await fetchXml(url) as { items?: { item?: unknown | unknown[] } };

  const items = parsed?.items?.item;
  if (!items) return [];

  const itemArray = Array.isArray(items) ? items : [items];

  const results: BggSearchResult[] = itemArray
    .map((item: { id?: string; type?: string; name?: { value?: string }; yearpublished?: { value?: string } }) => ({
      bgg_id: String(item.id ?? ""),
      title: item.name?.value ?? "",
      year: item.yearpublished?.value ? parseInt(item.yearpublished.value, 10) : null,
      type: item.type ?? "boardgame",
    }))
    .filter((r) => r.bgg_id && r.title);

  setCache(cacheKey, results, SEARCH_TTL_MS);
  return results;
}

export async function bggGameDetail(bggId: string): Promise<BggGameDetail | null> {
  const cacheKey = `game:${bggId}`;
  const cached = getCached(cacheKey);
  if (cached) return cached as BggGameDetail;

  const url = `${BGG_API_BASE}/thing?id=${bggId}&stats=1`;
  const parsed = await fetchXml(url) as { items?: { item?: unknown | unknown[] } };

  const rawItem = parsed?.items?.item;
  if (!rawItem) return null;

  // Handle single vs array (single ID request always single, but be safe)
  const item = Array.isArray(rawItem) ? rawItem[0] : rawItem;
  if (!item) return null;

  // Extract primary name — can be string or object with value
  const names = Array.isArray(item.name) ? item.name : item.name ? [item.name] : [];
  const primaryName = names.find((n: { type?: string; value?: string }) => n.type === "primary");
  const title = primaryName?.value ?? names[0]?.value ?? "";

  // Extract stats
  const ratings = item.statistics?.ratings;
  const avgRating = ratings?.average?.value ? parseFloat(ratings.average.value) : null;

  // Extract BGG rank
  let bggRank: number | null = null;
  const ranks = ratings?.ranks?.rank;
  if (ranks) {
    const rankArray = Array.isArray(ranks) ? ranks : [ranks];
    const boardgameRank = rankArray.find(
      (r: { name?: string; value?: string }) => r.name === "boardgame"
    );
    if (boardgameRank?.value && boardgameRank.value !== "Not Ranked") {
      bggRank = parseInt(boardgameRank.value, 10);
    }
  }

  // Extract links by type
  const links = Array.isArray(item.link) ? item.link : item.link ? [item.link] : [];
  const categories = links
    .filter((l: { type?: string; value?: string }) => l.type === "boardgamecategory")
    .map((l: { value?: string }) => l.value ?? "");
  const mechanics = links
    .filter((l: { type?: string; value?: string }) => l.type === "boardgamemechanic")
    .map((l: { value?: string }) => l.value ?? "");
  const designers = links
    .filter((l: { type?: string; value?: string }) => l.type === "boardgamedesigner")
    .map((l: { value?: string }) => l.value ?? "");

  const detail: BggGameDetail = {
    bgg_id: bggId,
    title,
    description: item.description ?? "",
    year: item.yearpublished?.value ? parseInt(item.yearpublished.value, 10) : null,
    min_players: item.minplayers?.value ? parseInt(item.minplayers.value, 10) : null,
    max_players: item.maxplayers?.value ? parseInt(item.maxplayers.value, 10) : null,
    playing_time: item.playingtime?.value ? parseInt(item.playingtime.value, 10) : null,
    avg_rating: avgRating,
    bgg_rank: bggRank,
    thumbnail_url: item.thumbnail ?? null,
    image_url: item.image ?? null,
    categories,
    mechanics,
    designers,
  };

  setCache(cacheKey, detail, DETAIL_TTL_MS);
  return detail;
}
