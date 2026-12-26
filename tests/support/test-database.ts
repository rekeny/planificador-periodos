import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import * as schema from "@/data/schema";
import type { AppDatabase } from "@/data/database-types";

const MIGRATIONS_FOLDER = "src/data/migrations";

type BetterSqliteDatabase = ReturnType<typeof drizzle<typeof schema>>;

function clientOf(db: AppDatabase): Database.Database {
  return (db as BetterSqliteDatabase).$client;
}

function runMigrations(db: AppDatabase): void {
  migrate(db as BetterSqliteDatabase, { migrationsFolder: MIGRATIONS_FOLDER });
}

/**
 * Runs the real SQL migration files with foreign keys off, as the app does (RF-145), and leaves
 * foreign keys in the state it found them, even when a migration throws. Running it again does
 * nothing.
 */
export function migrateTestDatabase(db: AppDatabase): void {
  const client = clientOf(db);
  const found = client.pragma("foreign_keys", { simple: true });
  client.pragma("foreign_keys = OFF");
  try {
    runMigrations(db);
  } finally {
    client.pragma(`foreign_keys = ${found === 1 ? "ON" : "OFF"}`);
  }
}

/**
 * Negative control only (RF-145): migrates with foreign keys on, the way that loses rows when a
 * migration rebuilds a table, and leaves them on.
 */
export function migrateWithForeignKeysOn(db: AppDatabase): void {
  clientOf(db).pragma("foreign_keys = ON");
  runMigrations(db);
}

/** A new in-memory database, migrated, with foreign keys on (as the app opens it). */
export function createTestDatabase(): AppDatabase {
  const sqlite = new Database(":memory:");
  sqlite.pragma("foreign_keys = ON");
  const db = drizzle(sqlite, { schema });
  migrateTestDatabase(db);
  return db;
}
