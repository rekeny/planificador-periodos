import Database from "better-sqlite3";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import * as schema from "@/data/schema";
import type { AppDatabase } from "@/data/database-types";

const MIGRATIONS_FOLDER = "src/data/migrations";

type BetterSqliteDatabase = ReturnType<typeof drizzle<typeof schema>>;

function clientOf(db: AppDatabase): Database.Database {
  return (db as BetterSqliteDatabase).$client;
}

function runMigrations(db: AppDatabase, folder = MIGRATIONS_FOLDER): void {
  migrate(db as BetterSqliteDatabase, { migrationsFolder: folder });
}

function migrateWithForeignKeysOff(db: AppDatabase, folder: string): void {
  const client = clientOf(db);
  const found = client.pragma("foreign_keys", { simple: true });
  client.pragma("foreign_keys = OFF");
  try {
    runMigrations(db, folder);
  } finally {
    client.pragma(`foreign_keys = ${found === 1 ? "ON" : "OFF"}`);
  }
}

/**
 * Runs the real SQL migration files with foreign keys off, as the app does (RF-145), and leaves
 * foreign keys in the state it found them, even when a migration throws. Running it again does
 * nothing.
 */
export function migrateTestDatabase(db: AppDatabase): void {
  migrateWithForeignKeysOff(db, MIGRATIONS_FOLDER);
}

/**
 * Negative control only (RF-145): migrates with foreign keys on, the way that loses rows when a
 * migration rebuilds a table, and leaves them on.
 */
export function migrateWithForeignKeysOn(db: AppDatabase): void {
  clientOf(db).pragma("foreign_keys = ON");
  runMigrations(db);
}

function openEmptyDatabase(): AppDatabase {
  const sqlite = new Database(":memory:");
  sqlite.pragma("foreign_keys = ON");
  return drizzle(sqlite, { schema });
}

/** A new in-memory database, migrated, with foreign keys on (as the app opens it). */
export function createTestDatabase(): AppDatabase {
  const db = openEmptyDatabase();
  migrateTestDatabase(db);
  return db;
}

/**
 * A temporary copy of the migrations folder whose journal keeps entry 0 only (and its SQL file):
 * the app as it was before spec 004 (RF-145).
 */
function firstSchemaFolder(): string {
  const folder = mkdtempSync(join(tmpdir(), "first-schema-"));
  mkdirSync(join(folder, "meta"));
  const journalFile = join(MIGRATIONS_FOLDER, "meta", "_journal.json");
  const journal = JSON.parse(readFileSync(journalFile, "utf8")) as {
    entries: { tag: string }[];
  };
  const [first] = journal.entries;
  if (first === undefined) throw new Error("the journal has no entry 0");
  writeFileSync(
    join(folder, "meta", "_journal.json"),
    JSON.stringify({ ...journal, entries: [first] }),
  );
  cpSync(
    join(MIGRATIONS_FOLDER, `${first.tag}.sql`),
    join(folder, `${first.tag}.sql`),
  );
  return folder;
}

/**
 * A new in-memory database at the first schema only (migration 0000: the five tables of specs
 * 001-003, `players` with `team_id` and `is_active`), with foreign keys on, to be seeded by
 * `seedPre004` and upgraded with `migrateTestDatabase` (RF-145, RF-146).
 */
export function createTestDatabaseAtFirstSchema(): AppDatabase {
  const db = openEmptyDatabase();
  const folder = firstSchemaFolder();
  try {
    migrateWithForeignKeysOff(db, folder);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
  return db;
}
