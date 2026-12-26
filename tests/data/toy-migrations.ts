/// <reference types="node" />
// A toy schema and its migrations, to prove how SQLite and the migrator behave when a migration
// rebuilds a table (T002, RF-145). This file holds no test calls. The toy folder is a scratch
// project in a temporary directory with the same layout as the real one (`src/data/migrations/`):
// `tests/support/test-database.ts` resolves its migrations folder against the working directory,
// so a test that calls `enterProject(root)` makes `createTestDatabase()` and
// `migrateTestDatabase(db)` run the toy migrations. `leaveProject()` goes back.
//
// The schema: `parent`, `child` (cascades from `parent`) and `grandchild` (cascades from `child`),
// the shape of `matches`, `call_up_entries` and `marks`.
import { sql } from "drizzle-orm";
import {
  createProject,
  entry,
  journalText,
  removeFolders,
} from "../scripts/bundle-migrations-fixtures";
import type { Db } from "./schema-fixtures";

import { writeFileSync } from "node:fs";
import { join } from "node:path";

const BREAKPOINT = "\n--> statement-breakpoint\n";
const FOLDER = "src/data/migrations";

/** Migration 0000 of the toy schema. */
export const TOY_BASE = [
  "CREATE TABLE `parent` (\n\t`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,\n\t`name` text NOT NULL\n);",
  "CREATE TABLE `child` (\n\t`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,\n\t`parent_id` integer NOT NULL,\n\t`label` text NOT NULL,\n\tFOREIGN KEY (`parent_id`) REFERENCES `parent`(`id`) ON UPDATE no action ON DELETE cascade\n);",
  "CREATE TABLE `grandchild` (\n\t`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,\n\t`child_id` integer NOT NULL,\n\t`label` text NOT NULL,\n\tFOREIGN KEY (`child_id`) REFERENCES `child`(`id`) ON UPDATE no action ON DELETE cascade\n);",
].join(BREAKPOINT);

/**
 * A migration that rebuilds `parent` the way drizzle-kit does it (a new table, a copy, a drop and
 * a rename), with its own `PRAGMA foreign_keys` lines unless `off` or `on` is false.
 */
export function rebuildParent(lines: { off?: boolean; on?: boolean } = {}) {
  const { off = true, on = true } = lines;
  return [
    ...(off ? ["PRAGMA foreign_keys=OFF;"] : []),
    "CREATE TABLE `__new_parent` (\n\t`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,\n\t`name` text NOT NULL,\n\t`note` text\n);",
    "INSERT INTO `__new_parent`(`id`, `name`) SELECT `id`, `name` FROM `parent`;",
    "DROP TABLE `parent`;",
    "ALTER TABLE `__new_parent` RENAME TO `parent`;",
    ...(on ? ["PRAGMA foreign_keys=ON;"] : []),
  ].join(BREAKPOINT);
}

/** A migration whose second statement is not SQL: the first one must not stay. */
export const BROKEN =
  "CREATE TABLE `later` (`id` integer PRIMARY KEY NOT NULL);" +
  `${BREAKPOINT}THIS IS NOT SQL;`;

function filesOf(migrations: string[]): Record<string, string> {
  const entries = migrations.map((_, idx) =>
    entry(idx, `${String(idx).padStart(4, "0")}_toy`),
  );
  return {
    [`${FOLDER}/meta/_journal.json`]: journalText(entries),
    ...Object.fromEntries(
      migrations.map((text, idx) => [
        `${FOLDER}/${entries[idx]?.tag}.sql`,
        text,
      ]),
    ),
  };
}

/** A scratch project whose migrations folder holds `migrations`, in order. */
export function toyProject(migrations: string[]): string {
  return createProject(filesOf(migrations));
}

/** Writes more (or the same) migrations in the project, as a new release of the app would. */
export function setToyMigrations(root: string, migrations: string[]): void {
  for (const [path, text] of Object.entries(filesOf(migrations))) {
    writeFileSync(join(root, path), text);
  }
}

let originalDirectory: string | undefined;

/** Makes `root` the working directory, which is where the test helpers look for migrations. */
export function enterProject(root: string): void {
  originalDirectory ??= process.cwd();
  process.chdir(root);
}

/** Goes back to the working directory the test started in and removes the scratch projects. */
export function leaveProject(): void {
  if (originalDirectory) process.chdir(originalDirectory);
  originalDirectory = undefined;
  removeFolders();
}

type Row = Record<string, unknown>;

/** Every row of the three tables, by ID. `parent` is read by `id` and `name`, as it is rebuilt. */
export function readToy(db: Db): {
  parent: Row[];
  child: Row[];
  grandchild: Row[];
} {
  return {
    parent: db.all(sql`select id, name from parent order by id`),
    child: db.all(sql`select * from child order by id`),
    grandchild: db.all(sql`select * from grandchild order by id`),
  };
}

/** Two parents, five children (three and two) and four grandchildren. */
export function seedToy(db: Db): void {
  db.run(sql`insert into parent (id, name) values (1, 'A'), (2, 'B')`);
  db.run(
    sql`insert into child (id, parent_id, label) values
      (1, 1, 'a1'), (2, 1, 'a2'), (3, 1, 'a3'), (4, 2, 'b1'), (5, 2, 'b2')`,
  );
  db.run(
    sql`insert into grandchild (id, child_id, label) values
      (1, 1, 'g1'), (2, 1, 'g2'), (3, 4, 'g3'), (4, 5, 'g4')`,
  );
}

export function foreignKeysState(db: Db): number {
  return db.all<{ foreign_keys: number }>(sql`pragma foreign_keys`)[0]
    ?.foreign_keys as number;
}

export function appliedToyMigrations(db: Db): number {
  return db.all<{ total: number }>(
    sql`select count(*) as total from __drizzle_migrations`,
  )[0]?.total as number;
}
