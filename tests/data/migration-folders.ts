/// <reference types="node" />
// Helpers of the two migration guards of ADR-011 decision 2 (T004, RF-145): reading a migrations
// folder, and building scratch copies of the real one for the negative controls. A scratch copy
// is a temporary project made by `createProjectFromRealMigrations`, so the real folder is only
// read (S13): every control asks `scratchMigrations()` for its folder, which checks that it is not
// the real one. This file holds no test calls.
import { createHash, randomUUID } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import {
  MIGRATIONS,
  REAL_MIGRATIONS,
  createProjectFromRealMigrations,
  journalText,
  snapshot,
  type JournalEntry,
} from "../scripts/bundle-migrations-fixtures";

export {
  REAL_MIGRATIONS,
  removeFolders,
} from "../scripts/bundle-migrations-fixtures";

/** The comment drizzle-kit 0.31 writes as the only line of an empty `--custom` migration. */
export const HEADER = "-- Custom SQL migration file, put your code below! --";
/** The marker of ADR-011 decision 2: the first line after the header of a data migration. */
export const MARKER = "-- Data migration (ADR-011): only INSERT and UPDATE.";
export const BREAKPOINT = "--> statement-breakpoint";

export const GENERATED_COLUMN = "ALTER TABLE `players` ADD `nickname` text;";
export const GENERATED_INDEX =
  "CREATE INDEX `players_name_idx` ON `players` (`name`);";

export interface MigrationSnapshot {
  id: string;
  prevId: string;
  tables: Record<
    string,
    { columns: Record<string, unknown>; indexes: Record<string, unknown> }
  >;
  [key: string]: unknown;
}

/** A value that the test knows is there, without a non-null assertion. */
export function required<T>(value: T | undefined): T {
  if (value === undefined) throw new Error("a value the test needs is missing");
  return value;
}

export function sha256(content: string | Buffer): string {
  return createHash("sha256").update(content).digest("hex");
}

export function snapshotName(idx: number): string {
  return `${String(idx).padStart(4, "0")}_snapshot.json`;
}

export function readJournal(folder: string): { entries: JournalEntry[] } {
  return JSON.parse(
    readFileSync(join(folder, "meta/_journal.json"), "utf8"),
  ) as { entries: JournalEntry[] };
}

export function writeJournal(folder: string, entries: JournalEntry[]): void {
  writeFileSync(join(folder, "meta/_journal.json"), journalText(entries));
}

/** The SHA-256 of every file under `folder` (the bundle and the snapshots too), by relative path. */
export function digestOf(folder: string): Record<string, string> {
  return Object.fromEntries(
    Object.entries(snapshot(folder)).map(([name, text]) => [
      name,
      sha256(text),
    ]),
  );
}

/** A scratch copy of the real migrations folder (journal, SQL and snapshots, no bundle). */
export function scratchMigrations(): string {
  const folder = join(createProjectFromRealMigrations(), MIGRATIONS);
  expect(folder).not.toBe(REAL_MIGRATIONS);
  expect(relative(REAL_MIGRATIONS, folder).startsWith("..")).toBe(true);
  return folder;
}

/** The statements of a data migration: one blank-line-separated chunk per breakpoint. */
export function dataSql(...statements: string[]): string {
  return [HEADER, MARKER, statements.join(`\n${BREAKPOINT}\n`)].join("\n");
}

/**
 * Adds one migration after the last one, as drizzle-kit does: a journal entry, the `.sql` file and a
 * snapshot that is a copy of the previous one (new `id`, `prevId` = the previous `id`). `--custom`
 * keeps the tables as they were; `column` and `index` change the tables as `generate` would.
 * Returns the tag.
 */
export function addMigration(
  folder: string,
  sql: string,
  change: "none" | "column" | "index" = "none",
): string {
  const { entries } = readJournal(folder);
  const last = required(entries[entries.length - 1]);
  const idx = last.idx + 1;
  const tag = `${String(idx).padStart(4, "0")}_scratch_${change}`;
  const previous = JSON.parse(
    readFileSync(join(folder, "meta", snapshotName(last.idx)), "utf8"),
  ) as MigrationSnapshot;
  const next: MigrationSnapshot = structuredClone(previous);
  next.prevId = previous.id;
  next.id = randomUUID();
  if (change === "column") {
    required(next.tables.players).columns.nickname = {
      name: "nickname",
      type: "text",
      primaryKey: false,
      notNull: false,
      autoincrement: false,
    };
  }
  if (change === "index") {
    required(next.tables.players).indexes.players_name_idx = {
      name: "players_name_idx",
      columns: ["name"],
      isUnique: false,
    };
  }
  writeFileSync(join(folder, `${tag}.sql`), sql);
  writeFileSync(
    join(folder, "meta", snapshotName(idx)),
    JSON.stringify(next, null, 2),
  );
  writeJournal(folder, [
    ...entries,
    { ...last, idx, tag, when: last.when + 1000 },
  ]);
  return tag;
}
