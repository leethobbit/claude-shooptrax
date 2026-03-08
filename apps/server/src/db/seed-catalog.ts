import { createReadStream, statSync, existsSync } from "fs";
import { parse } from "csv-parse";
import { v5 as uuidv5 } from "uuid";
import type { Db } from "./connection.js";

// Stable UUID namespace for deterministic game IDs
const BGG_UUID_NAMESPACE = "6ba7b810-9dad-11d1-80b4-00c04fd430c8";

interface CsvRow {
  Rank: string;
  Game_Id: string;
  Title: string;
  Description: string;
  Year: string;
  GeekRating: string;
  AvgRating: string;
  Voters: string;
  Link: string;
  Thumbnail: string;
}

function parseNullableInt(value: string): number | null {
  if (!value || value.trim() === "") return null;
  const n = parseInt(value, 10);
  return isNaN(n) ? null : n;
}

function parseNullableFloat(value: string): number | null {
  if (!value || value.trim() === "") return null;
  const n = parseFloat(value);
  return isNaN(n) ? null : n;
}

export async function seedCatalog(db: Db, csvPath: string): Promise<void> {
  if (!existsSync(csvPath)) {
    console.warn(`CSV not found at ${csvPath}, skipping catalog seed.`);
    return;
  }

  // Check mtime for idempotency — skip if this exact file was already imported
  const mtime = statSync(csvPath).mtimeMs.toString();
  const existing = db.prepare("SELECT value FROM catalog_meta WHERE key = ?").get("csv_mtime") as
    | { value: string }
    | undefined;
  // node:sqlite returns the value directly, not wrapped

  if (existing?.value === mtime) {
    const countRow = db.prepare("SELECT COUNT(*) as count FROM games").get() as { count: bigint };
    console.log(`Catalog already seeded (${countRow.count} games). Skipping.`);
    return;
  }

  console.log("Seeding game catalog from CSV...");
  const startTime = Date.now();

  // Fast write mode for bulk import
  db.exec("PRAGMA synchronous = OFF");
  db.exec("PRAGMA journal_mode = MEMORY");

  // Drop FTS table to avoid per-row trigger overhead during bulk insert
  // We'll rebuild it at the end
  db.exec("DROP TABLE IF EXISTS games_fts");
  // Drop triggers too since they reference the now-dropped FTS table
  db.exec("DROP TRIGGER IF EXISTS games_fts_insert");
  db.exec("DROP TRIGGER IF EXISTS games_fts_delete");

  const insertGame = db.prepare(`
    INSERT OR IGNORE INTO games
    (id, bgg_id, title, description, year, geek_rating, avg_rating, voters, bgg_rank, thumbnail_url, bgg_link, source)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'csv')
  `);

  const beginStmt = db.prepare("BEGIN");
  const commitStmt = db.prepare("COMMIT");

  function insertBatch(rows: CsvRow[]): void {
    beginStmt.run();
    for (const row of rows) {
      insertGame.run(
        uuidv5(row.Game_Id, BGG_UUID_NAMESPACE),
        row.Game_Id,
        row.Title,
        row.Description || null,
        parseNullableInt(row.Year),
        parseNullableFloat(row.GeekRating),
        parseNullableFloat(row.AvgRating),
        parseNullableInt(row.Voters),
        parseNullableInt(row.Rank),
        row.Thumbnail || null,
        row.Link || null
      );
    }
    commitStmt.run();
  }

  let batch: CsvRow[] = [];
  let total = 0;

  await new Promise<void>((resolve, reject) => {
    const parser = parse({
      columns: true,
      skip_empty_lines: true,
      bom: true,
      trim: true,
    });

    parser.on("readable", () => {
      let record: CsvRow;
      while ((record = parser.read() as CsvRow) !== null) {
        batch.push(record);
        if (batch.length >= 1000) {
          insertBatch(batch);
          total += batch.length;
          batch = [];
          if (total % 20000 === 0) {
            process.stdout.write(`  ...${total.toLocaleString()} games imported\r`);
          }
        }
      }
    });

    parser.on("error", reject);

    parser.on("end", () => {
      if (batch.length > 0) {
        insertBatch(batch);
        total += batch.length;
      }
      resolve();
    });

    createReadStream(csvPath).pipe(parser);
  });

  // Restore WAL mode before FTS rebuild (which needs WAL for content table reads)
  db.exec("PRAGMA journal_mode = WAL");
  db.exec("PRAGMA synchronous = NORMAL");

  // Recreate FTS table and rebuild index from all imported games
  console.log(`\n  Rebuilding FTS index for ${total.toLocaleString()} games...`);
  db.exec(`
    CREATE VIRTUAL TABLE IF NOT EXISTS games_fts USING fts5(
      title,
      description,
      content='games',
      content_rowid='rowid'
    );
    INSERT INTO games_fts(games_fts) VALUES('rebuild');
  `);

  // Recreate triggers for future inserts
  db.exec(`
    CREATE TRIGGER IF NOT EXISTS games_fts_insert AFTER INSERT ON games BEGIN
      INSERT INTO games_fts(rowid, title, description) VALUES (new.rowid, new.title, new.description);
    END;

    CREATE TRIGGER IF NOT EXISTS games_fts_delete BEFORE DELETE ON games BEGIN
      INSERT INTO games_fts(games_fts, rowid, title, description) VALUES ('delete', old.rowid, old.title, old.description);
    END;
  `);

  // Record mtime so next boot skips this
  db.prepare("INSERT OR REPLACE INTO catalog_meta (key, value) VALUES ('csv_mtime', ?)").run(mtime);

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`Catalog seeded: ${total.toLocaleString()} games in ${elapsed}s`);
}
