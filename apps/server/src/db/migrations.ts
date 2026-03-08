import type { Db } from "./connection.js";

const migrations: Array<{ version: number; sql: string }> = [
  {
    version: 1,
    sql: `
      CREATE TABLE IF NOT EXISTS games (
        id TEXT PRIMARY KEY,
        bgg_id TEXT UNIQUE NOT NULL,
        title TEXT NOT NULL,
        description TEXT,
        year INTEGER,
        geek_rating REAL,
        avg_rating REAL,
        voters INTEGER,
        bgg_rank INTEGER,
        thumbnail_url TEXT,
        bgg_link TEXT,
        source TEXT NOT NULL DEFAULT 'csv'
      );

      CREATE INDEX IF NOT EXISTS idx_games_bgg_id ON games(bgg_id);
      CREATE INDEX IF NOT EXISTS idx_games_title ON games(title COLLATE NOCASE);
      CREATE INDEX IF NOT EXISTS idx_games_rank ON games(bgg_rank);

      CREATE VIRTUAL TABLE IF NOT EXISTS games_fts USING fts5(
        title,
        description,
        content='games',
        content_rowid='rowid'
      );

      CREATE TRIGGER IF NOT EXISTS games_fts_insert AFTER INSERT ON games BEGIN
        INSERT INTO games_fts(rowid, title, description) VALUES (new.rowid, new.title, new.description);
      END;

      CREATE TRIGGER IF NOT EXISTS games_fts_delete BEFORE DELETE ON games BEGIN
        INSERT INTO games_fts(games_fts, rowid, title, description) VALUES ('delete', old.rowid, old.title, old.description);
      END;

      CREATE TABLE IF NOT EXISTS collection (
        id TEXT PRIMARY KEY,
        game_id TEXT NOT NULL REFERENCES games(id),
        status TEXT NOT NULL CHECK(status IN ('owned','wishlist','played_only')),
        added_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        synced_at TEXT
      );

      CREATE INDEX IF NOT EXISTS idx_collection_game_id ON collection(game_id);

      CREATE TABLE IF NOT EXISTS players (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        synced_at TEXT
      );

      CREATE TABLE IF NOT EXISTS plays (
        id TEXT PRIMARY KEY,
        game_id TEXT NOT NULL REFERENCES games(id),
        played_at TEXT NOT NULL,
        duration_minutes INTEGER,
        location TEXT,
        notes TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        synced_at TEXT
      );

      CREATE INDEX IF NOT EXISTS idx_plays_game_id ON plays(game_id);
      CREATE INDEX IF NOT EXISTS idx_plays_played_at ON plays(played_at DESC);

      CREATE TABLE IF NOT EXISTS play_participants (
        id TEXT PRIMARY KEY,
        play_id TEXT NOT NULL REFERENCES plays(id) ON DELETE CASCADE,
        player_id TEXT NOT NULL REFERENCES players(id),
        score REAL,
        is_winner INTEGER NOT NULL DEFAULT 0
      );

      CREATE INDEX IF NOT EXISTS idx_play_participants_play_id ON play_participants(play_id);

      CREATE TABLE IF NOT EXISTS sync_queue (
        id TEXT PRIMARY KEY,
        operation TEXT NOT NULL CHECK(operation IN ('INSERT','UPDATE','DELETE')),
        table_name TEXT NOT NULL,
        record_id TEXT NOT NULL,
        payload TEXT NOT NULL,
        created_at TEXT NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0,
        last_error TEXT
      );

      CREATE TABLE IF NOT EXISTS bgg_cache (
        cache_key TEXT PRIMARY KEY,
        response_json TEXT NOT NULL,
        cached_at TEXT NOT NULL,
        expires_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS catalog_meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
    `,
  },
];

export function runMigrations(db: Db): void {
  const row = db.prepare("PRAGMA user_version").get() as { user_version: number } | undefined;
  const currentVersion = row?.user_version ?? 0;
  const pending = migrations.filter((m) => m.version > currentVersion);

  if (pending.length === 0) return;

  console.log(`Running ${pending.length} database migration(s)...`);

  for (const migration of pending) {
    db.exec(migration.sql);
    db.exec(`PRAGMA user_version = ${migration.version}`);
    console.log(`  Migration ${migration.version} applied.`);
  }
}
