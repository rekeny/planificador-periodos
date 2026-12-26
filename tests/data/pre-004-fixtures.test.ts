/// <reference types="node" />
// T005 (RF-145, RF-146, E-122): the fixture of before spec 004 has tests of its own. The database
// at the first schema (from the test helper and from a first launch of the app), what `seedPre004`
// writes and returns, the census of the kinds of row it must hold, and the rules of its source.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { sql } from "drizzle-orm";
import type { AppDatabase } from "@/data/database-types";
import {
  pre004Rows,
  readPre004,
  seedPre004,
} from "../support/pre-004-database";
import {
  createTestDatabaseAtFirstSchema,
  migrateTestDatabase,
} from "../support/test-database";
import {
  entry,
  createProjectFromRealMigrations,
  MIGRATIONS,
  REAL_MIGRATIONS,
  removeFolders,
} from "../scripts/bundle-migrations-fixtures";
import {
  BUNDLE_AT_FIRST_SCHEMA,
  REAL_BUNDLE,
  bundlesAfter,
  firstSchemaOf,
  launchApp,
} from "./database-fixtures";
import { sqliteDouble } from "./expo-sqlite-double";
import { enterProject, leaveProject } from "./toy-migrations";

jest.mock("expo-sqlite", () => jest.requireActual("./expo-sqlite-double"));

const ROOT = join(__dirname, "..", "..");
const FIVE_TABLES = ["call_up_entries", "marks", "matches", "players", "teams"];

beforeEach(() => sqliteDouble.reset());
afterEach(() => {
  leaveProject();
  removeFolders();
});

function tablesOf(db: AppDatabase): string[] {
  return db
    .all<{ name: string }>(
      sql`select name from sqlite_master where type = 'table' and name not like 'sqlite_%' and name not like '%drizzle%' order by name`,
    )
    .map((row) => row.name);
}

function columnsOf(db: AppDatabase, table: string): string[] {
  return db
    .all<{ name: string }>(sql`select name from pragma_table_info(${table})`)
    .map((row) => row.name);
}

function applied(db: AppDatabase): number {
  return db.all<{ n: number }>(
    sql`select count(*) as n from __drizzle_migrations`,
  )[0]?.n as number;
}

describe("the database at the first schema", () => {
  // S1
  it("RF-145: createTestDatabaseAtFirstSchema gives the five tables of 0000, players with team_id and is_active, no memberships, one journal row and foreign keys on", () => {
    const db = createTestDatabaseAtFirstSchema();

    expect(tablesOf(db)).toEqual(FIVE_TABLES);
    expect(columnsOf(db, "players")).toEqual(
      expect.arrayContaining(["team_id", "is_active"]),
    );
    expect(applied(db)).toBe(1);
    expect(db.all(sql`pragma foreign_keys`)).toEqual([{ foreign_keys: 1 }]);
  });

  // S1: the cut journal, put to the test before a second migration exists.
  it("RF-145: it runs the first migration only, when the folder has more, and migrateTestDatabase then runs the rest", () => {
    const root = createProjectFromRealMigrations();
    const journalFile = join(root, MIGRATIONS, "meta/_journal.json");
    const journal = JSON.parse(readFileSync(journalFile, "utf8"));
    const last = journal.entries[journal.entries.length - 1];
    const tag = `${String(journal.entries.length).padStart(4, "0")}_scratch_extra`;
    const later = {
      ...entry(journal.entries.length, tag),
      when: last.when + 1000,
    };
    journal.entries.push(later);
    writeFileSync(journalFile, JSON.stringify(journal));
    writeFileSync(
      join(root, MIGRATIONS, `${tag}.sql`),
      "CREATE TABLE `scratch_extra` (`id` integer PRIMARY KEY NOT NULL);",
    );
    enterProject(root);

    const db = createTestDatabaseAtFirstSchema();
    expect(tablesOf(db)).toEqual(FIVE_TABLES);
    expect(applied(db)).toBe(1);

    migrateTestDatabase(db);
    expect(tablesOf(db)).toEqual(
      [...FIVE_TABLES, "memberships", "scratch_extra"].sort(),
    );
    expect(applied(db)).toBe(REAL_BUNDLE.journal.entries.length + 1);
  });

  // S2
  it("RF-145: BUNDLE_AT_FIRST_SCHEMA has the real first entry and m0000 only, and a first launch with it creates the five tables", async () => {
    const [first] = REAL_BUNDLE.journal.entries;
    const sqlFile = readFileSync(
      join(REAL_MIGRATIONS, `${first?.tag}.sql`),
      "utf8",
    );

    expect(BUNDLE_AT_FIRST_SCHEMA.journal.entries).toEqual([first]);
    expect(Object.keys(BUNDLE_AT_FIRST_SCHEMA.migrations)).toEqual(["m0000"]);
    expect(BUNDLE_AT_FIRST_SCHEMA.migrations.m0000).toBe(sqlFile);

    await launchApp(BUNDLE_AT_FIRST_SCHEMA).data.openAppDatabase();
    expect(sqliteDouble.tablesOnDisk()).toEqual(FIVE_TABLES);
    expect(sqliteDouble.appliedMigrations()).toBe(1);
  });

  it("RF-145: firstSchemaOf cuts any bundle to its entry 0 and m0000, and a bundle of one is the same", () => {
    const bigger = bundlesAfter(REAL_BUNDLE).withOneMore;
    const cut = firstSchemaOf(bigger);

    expect(bigger.journal.entries.length).toBeGreaterThan(1);
    expect(cut.journal.entries).toEqual(bigger.journal.entries.slice(0, 1));
    expect(Object.keys(cut.migrations)).toEqual(["m0000"]);
    expect(firstSchemaOf(cut)).toEqual(cut);
  });
});

describe("what seedPre004 writes", () => {
  // S3
  it("RF-145 RF-146: it returns every row it wrote, and each of the five tables reads back as exactly those rows", () => {
    const db = createTestDatabaseAtFirstSchema();

    const rows = seedPre004(db);

    expect(readPre004(db)).toEqual(rows);
    expect(rows).toEqual(pre004Rows());
  });
});

describe("the sources of the fixture", () => {
  const read = (file: string) => readFileSync(join(ROOT, file), "utf8");
  const importsOf = (file: string) =>
    [...read(file).matchAll(/from\s+["']([^"']+)["']/g)].map((m) => m[1]);

  // S14
  it("RF-145: pre-004-database.ts imports no schema and no repository, calls no repository and builds no SQL by joining values", () => {
    const text = read("tests/support/pre-004-database.ts");

    expect(
      [...new Set(importsOf("tests/support/pre-004-database.ts"))].sort(),
    ).toEqual(["./pre-004-rows", "@/data/database-types", "drizzle-orm"]);
    const code = text
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/^\s*\/\/.*$/gm, "");
    expect(code).not.toMatch(/[Rr]epository|@\/data\/schema/);
    expect(code).not.toMatch(/sql\.raw|\.join\(|\+\s*["'`]|["'`]\s*\+/);
    // Every value in a SQL template is a column of a row, never built text.
    const values = [...text.matchAll(/\$\{([^}]*)\}/g)].map((m) => m[1]);
    expect(values.length).toBeGreaterThan(0);
    expect(values.filter((v) => !/^r\.[a-z_]+$/.test(v ?? ""))).toEqual([]);
  });

  it("RF-145 RF-146: the files of the rows and the codes import nothing from src/", () => {
    expect(importsOf("tests/support/pre-004-team-codes.ts")).toEqual([]);
    expect(importsOf("tests/support/pre-004-matches.ts")).toEqual([
      "./pre-004-rows",
    ]);
    expect(importsOf("tests/support/pre-004-rows.ts")).toEqual([
      "./pre-004-matches",
    ]);
  });
});
