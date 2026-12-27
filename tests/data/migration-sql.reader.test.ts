/// <reference types="node" />
// T003 (RF-011, RF-082): the schema tests read `sqlite_master` of a migrated database, not the
// SQL files, and these tests show that the reading is real. S4: three scratch databases made from
// the plan's SQL with a column, a cascade and an index less fail the same assertions that
// `migration-sql.test.ts` makes on the real schema (the helpers `expectColumn`, `expectCascade`
// and `expectIndex` are those assertions). S5-S7: the reader copes with how SQLite stores text.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { sql } from "drizzle-orm";
import { createTestDatabase } from "../support/test-database";
import {
  columnsOf,
  constraintsOf,
  expectCascade,
  expectColumn,
  expectIndex,
  readSchema,
  schemaFrom,
  tableBody,
} from "./migration-sql";
import {
  PLAN_SQL,
  replacing,
  scratchSchema,
  without,
} from "./migration-sql-scratch";

const NUMBER_COLUMN = "\t`number` text NOT NULL,\n";
const MARKS_CASCADE =
  "REFERENCES `call_up_entries`(`id`) ON UPDATE no action ON DELETE cascade";
const TEAM_INDEX =
  "CREATE INDEX `matches_team_id_idx` ON `matches` (`team_id`);";

const assertColumn = (schemaSql: string) =>
  expectColumn(schemaSql, "players", "number", "text", "required", "");
const assertCascade = (schemaSql: string) =>
  expectCascade(schemaSql, "marks", "call_up_entry_id", "call_up_entries");
const assertIndex = (schemaSql: string) =>
  expectIndex(schemaSql, "matches", "team_id");

describe("schema reader, the reading is real (S4)", () => {
  it("RF-011 RF-082: the plan's SQL passes the three assertions the controls use, so a control fails for its own reason", () => {
    const plan = scratchSchema(PLAN_SQL).sql;

    expect(() => assertColumn(plan)).not.toThrow();
    expect(() => assertCascade(plan)).not.toThrow();
    expect(() => assertIndex(plan)).not.toThrow();
  });

  it("RF-011 RF-082: a database without the column players.number fails the column assertion", () => {
    const scratch = scratchSchema(without(PLAN_SQL, NUMBER_COLUMN));

    expect(() => assertColumn(scratch.sql)).toThrow();
  });

  it("RF-011 RF-082: a database whose foreign key of marks lacks ON DELETE CASCADE fails the cascade assertion", () => {
    const scratch = scratchSchema(
      replacing(
        PLAN_SQL,
        MARKS_CASCADE,
        "REFERENCES `call_up_entries`(`id`) ON UPDATE no action ON DELETE no action",
      ),
    );

    expect(() => assertCascade(scratch.sql)).toThrow();
  });

  it("RF-011 RF-082: a database without matches_team_id_idx fails the index assertion, and the other index is still read", () => {
    const scratch = scratchSchema(without(PLAN_SQL, TEAM_INDEX));

    expect(() => assertIndex(scratch.sql)).toThrow();
    expect(() =>
      expectIndex(scratch.sql, "matches", "date,time"),
    ).not.toThrow();
    expect(scratch.indexes).not.toContain("matches_team_id_idx");
  });
});

describe("schema reader, one table never takes the body of another (S5)", () => {
  const OTHERS = [
    "CREATE TABLE `__new_players` (\n\t`id` integer PRIMARY KEY NOT NULL,\n\t`fresh` text\n);",
    "CREATE TABLE `players_old` (\n\t`id` integer PRIMARY KEY NOT NULL,\n\t`stale` text\n);",
    "CREATE TABLE `players` (\n\t`id` integer PRIMARY KEY NOT NULL,\n\t`name` text NOT NULL,\n\t`number` text NOT NULL\n);",
  ].join("\n");

  it("RF-011 RF-082: players, players_old and __new_players each give their own columns", () => {
    const { sql: text } = scratchSchema(OTHERS);

    expect([...columnsOf(text, "players").keys()]).toEqual([
      "id",
      "name",
      "number",
    ]);
    expect([...columnsOf(text, "players_old").keys()]).toEqual(["id", "stale"]);
    expect([...columnsOf(text, "__new_players").keys()]).toEqual([
      "id",
      "fresh",
    ]);
  });

  it("RF-011 RF-082: a table that is not there gives undefined, and no columns", () => {
    const { sql: text } = scratchSchema(OTHERS);

    expect(tableBody(text, "player")).toBeUndefined();
    expect(tableBody(text, "teams")).toBeUndefined();
    expect(columnsOf(text, "teams").size).toBe(0);
  });
});

describe("schema reader, how SQLite stores the text (S6, S7)", () => {
  const REBUILT = [
    "CREATE TABLE `teams` (\n\t`id` integer PRIMARY KEY NOT NULL\n);",
    "CREATE TABLE `players` (\n\t`id` integer PRIMARY KEY NOT NULL,\n\t`team_id` integer NOT NULL,\n\t`number` text NOT NULL\n);",
    [
      "CREATE TABLE `__new_players` (",
      "\t`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,",
      "\t`name` text NOT NULL,",
      "\t`team_id` integer NOT NULL,",
      "\tFOREIGN KEY (`team_id`) REFERENCES `teams`(`id`) ON UPDATE no action ON DELETE cascade,",
      '\tCONSTRAINT "players_name_check" CHECK("__new_players"."name" <> \'\')',
      ");",
    ].join("\n"),
    "INSERT INTO `__new_players`(`id`, `team_id`, `name`) SELECT `id`, `team_id`, `number` FROM `players`;",
    "DROP TABLE `players`;",
    "ALTER TABLE `__new_players` RENAME TO `players`;",
  ].join("\n");

  it("RF-011 RF-082: a table made by a rebuild is stored with its name in double quotes and no final ';', and the reader finds its columns, key, foreign key and check", () => {
    const { sql: text, tables } = scratchSchema(REBUILT);

    expect(text).toContain('CREATE TABLE "players" (');
    expect(text).not.toContain("__new_players");
    expect(text).not.toContain(";;");
    expect(tables).toEqual(["players", "teams"]);
    expect([...columnsOf(text, "players").keys()]).toEqual([
      "id",
      "name",
      "team_id",
    ]);
    expect(columnsOf(text, "players").get("id")).toMatch(
      /^integer primary key autoincrement\b/,
    );
    expectCascade(text, "players", "team_id", "teams");
    expect(constraintsOf(text, "players")).toContainEqual(
      expect.stringMatching(
        /^constraintplayers_name_checkcheck\(.*name<>''\)$/,
      ),
    );
  });

  it("RF-011 RF-082: a statement stored with or without a final ';' ends with exactly one", () => {
    const { sql: text } = schemaFrom([
      { type: "table", name: "a", sql: "CREATE TABLE a (x integer)" },
      { type: "table", name: "b", sql: "CREATE TABLE b (y integer);\n" },
    ]);

    expect(text).toBe(
      "CREATE TABLE a (x integer);\nCREATE TABLE b (y integer);",
    );
    expect(tableBody(text, "b")).toBe("y integer");
  });

  it("RF-011 RF-082: the indexes SQLite makes by itself have no SQL and are skipped without error", () => {
    const only = schemaFrom([
      { type: "index", name: "sqlite_autoindex_marks_1", sql: null },
      {
        type: "table",
        name: "sqlite_sequence",
        sql: "CREATE TABLE sqlite_sequence(name,seq)",
      },
    ]);

    expect(only).toEqual({ sql: "", tables: [], indexes: [] });
  });

  it("RF-011 RF-082: on the migrated database the composite key of marks makes such an index, and the reader leaves it out and reads the three indexes of the plan", () => {
    const db = createTestDatabase();
    const made = db.all(
      sql`select name from sqlite_master where name like 'sqlite_autoindex%' and sql is null`,
    );
    const schema = readSchema(db);

    expect(made.length).toBeGreaterThan(0);
    expect(schema.indexes).toEqual(
      expect.arrayContaining([
        "call_up_entries_match_id_player_id_unique",
        "matches_date_time_idx",
        "matches_team_id_idx",
      ]),
    );
    expect(schema.indexes.filter((name) => name.startsWith("sqlite_"))).toEqual(
      [],
    );
    expect(schema.sql).not.toMatch(/sqlite_|__drizzle_migrations|null;/);
    expect(schema.tables).not.toContain("__drizzle_migrations");
  });
});

describe("schema reader, its own file (S13)", () => {
  it("RF-011 RF-082: tests/data/migration-sql.ts imports no better-sqlite3 and gets its database from createTestDatabase", () => {
    const text = readFileSync(join(__dirname, "migration-sql.ts"), "utf8");

    expect(text).not.toMatch(/better-sqlite3/);
    expect(text).toMatch(/createTestDatabase/);
  });
});
