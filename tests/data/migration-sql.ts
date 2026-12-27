/// <reference types="node" />
// Helpers of the tests that read the SQL of src/data/migrations (T027, T003). This file holds no
// test calls. There are two readings. `readSql` reads the text of the `.sql` files, for the tests
// that are about the files. `readSchema` reads `sqlite_master` of a database that every migration
// has run on, for the tests that are about the tables: once a migration rebuilds a table, the file
// text no longer says what the tables are. The text is read at run time and normalised, so the
// tests do not depend on the spacing or the quoting style that drizzle-kit writes.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { sql } from "drizzle-orm";
import type { AppDatabase } from "@/data/database-types";
import { REAL_MIGRATIONS } from "../scripts/bundle-migrations-fixtures";
import { createTestDatabase } from "../support/test-database";

export const TABLES = [
  "teams",
  "players",
  "matches",
  "call_up_entries",
  "marks",
  "memberships",
] as const;

/** The text of every `.sql` file of the migration folder, in file order; "" if there is none. */
export function readSql(): string {
  if (!existsSync(REAL_MIGRATIONS)) return "";
  return readdirSync(REAL_MIGRATIONS)
    .filter((name) => name.endsWith(".sql"))
    .sort()
    .map((name) => readFileSync(join(REAL_MIGRATIONS, name), "utf8"))
    .join("\n");
}

/** One row of `sqlite_master`; `sql` is null for the indexes SQLite makes by itself. */
export interface SchemaRow {
  type: string;
  name: string;
  sql: string | null;
}

/** What a migrated database says about its tables, as the SQL helpers below read it. */
export interface Schema {
  /** The `CREATE TABLE` and `CREATE INDEX` text of every table and index, each ending in `;`. */
  sql: string;
  /** The names of the tables of the app, sorted. */
  tables: string[];
  /** The names of the indexes of the app that have SQL, sorted. */
  indexes: string[];
}

/**
 * The tables and indexes the app made, from rows of `sqlite_master`: SQLite's own tables
 * (`sqlite_sequence`), its own indexes (`sqlite_autoindex_*`, whose `sql` is null) and Drizzle's
 * journal table are left out. SQLite stores the text of a statement without its `;`, and writes
 * the name of a table that was renamed in double quotes (`CREATE TABLE "players"`).
 */
export function schemaFrom(rows: SchemaRow[]): Schema {
  const own = rows.filter(
    (row) =>
      row.sql !== null &&
      !row.name.startsWith("sqlite_") &&
      row.name !== "__drizzle_migrations",
  );
  const names = (type: string) =>
    own
      .filter((row) => row.type === type)
      .map((row) => row.name)
      .sort();
  return {
    sql: own
      .filter((row) => row.type === "table" || row.type === "index")
      .map((row) => `${(row.sql ?? "").trim().replace(/;+$/, "")};`)
      .join("\n"),
    tables: names("table"),
    indexes: names("index"),
  };
}

/** The schema of `db`, a database every migration has run on (a new test database by default). */
export function readSchema(db: AppDatabase = createTestDatabase()): Schema {
  return schemaFrom(
    db.all(
      sql`select type, name, sql from sqlite_master order by rowid`,
    ) as SchemaRow[],
  );
}

/** Lower case, without quotes, backticks or any whitespace: `CHECK("a" IN (1, 2))` is `check(ain(1,2))`. */
export function squash(text: string): string {
  return text.toLowerCase().replace(/[`"\s]/g, "");
}

/** The body of `CREATE TABLE <name> (...)`, as written; undefined when the table is not created. */
export function tableBody(sql: string, name: string): string | undefined {
  const match = new RegExp(
    `CREATE TABLE [\`"]?${name}[\`"]? \\(([\\s\\S]*?)\\n?\\);`,
    "i",
  ).exec(sql);
  return match?.[1];
}

/** The items of a table body, split at the commas that are not inside parentheses. */
export function tableItems(body: string): string[] {
  const items: string[] = [];
  let depth = 0;
  let current = "";
  for (const character of body) {
    if (character === "(") depth += 1;
    if (character === ")") depth -= 1;
    if (character === "," && depth === 0) {
      items.push(current.trim());
      current = "";
    } else {
      current += character;
    }
  }
  items.push(current.trim());
  return items.filter((item) => item !== "");
}

const NOT_COLUMNS = /^(primary key|foreign key|constraint|unique|check)/i;

/** The column definitions of a table, by column name, normalised with `squash`-free spacing. */
export function columnsOf(sql: string, table: string): Map<string, string> {
  const columns = new Map<string, string>();
  for (const item of tableItems(tableBody(sql, table) ?? "")) {
    if (NOT_COLUMNS.test(item)) continue;
    const [name = "", ...rest] = item.replace(/[`"]/g, "").split(/\s+/);
    columns.set(name, rest.join(" ").toLowerCase());
  }
  return columns;
}

/** The whole body of a table, squashed; "" when the table is not created. */
export function squashedTable(sql: string, table: string): string {
  return squash(tableBody(sql, table) ?? "");
}

/** The table-level items (keys, foreign keys, checks), squashed. */
export function constraintsOf(sql: string, table: string): string[] {
  return tableItems(tableBody(sql, table) ?? "")
    .filter((item) => NOT_COLUMNS.test(item))
    .map(squash);
}

/** The assertion of the column tests: a column has its planned type, nullability and default. */
export function expectColumn(
  schemaSql: string,
  table: string,
  column: string,
  type: string,
  nullability: "required" | "optional",
  defaultValue: string,
): void {
  const definition = columnsOf(schemaSql, table).get(column);

  expect(definition).toBeDefined();
  expect(definition).toMatch(new RegExp(`^${type}\\b`));
  if (nullability === "required")
    expect(definition).toMatch(/not null|primary key/);
  else expect(definition).not.toMatch(/not null|primary key/);
  if (defaultValue) {
    expect(definition).toMatch(new RegExp(`default ${defaultValue}\\b`));
  }
}

/** The assertion of the cascade tests: a foreign key references its parent and deletes with it. */
export function expectCascade(
  schemaSql: string,
  table: string,
  column: string,
  parent: string,
): void {
  const body = squashedTable(schemaSql, table);

  expect(body).toMatch(
    new RegExp(
      `(foreignkey\\(${column}\\)|${column}[^,]*?)references${parent}\\(id\\)[^,]*?ondeletecascade`,
    ),
  );
}

/** The assertion of the index tests: an index of the plan exists on these columns of the table. */
export function expectIndex(
  schemaSql: string,
  table: string,
  columns: string,
): void {
  expect(squash(schemaSql)).toMatch(
    new RegExp(`createindex[^;]*on${table}\\(${columns}\\)`),
  );
}
