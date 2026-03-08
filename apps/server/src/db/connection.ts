import { DatabaseSync } from "node:sqlite";
import path from "path";
import fs from "fs";

export type Db = DatabaseSync;

let _db: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (!_db) {
    const dbPath = process.env["DB_PATH"] ?? path.join("data", "shooptrax.db");

    // Ensure the data directory exists
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    _db = new DatabaseSync(dbPath);
    _db.exec("PRAGMA journal_mode = WAL");
    _db.exec("PRAGMA synchronous = NORMAL");
    _db.exec("PRAGMA cache_size = -64000");
    _db.exec("PRAGMA temp_store = MEMORY");
    _db.exec("PRAGMA foreign_keys = ON");
  }
  return _db;
}

export function closeDb(): void {
  if (_db) {
    _db.close();
    _db = null;
  }
}
