/// <reference types="node" />
// T010 (RF-085, RF-145): what goes wrong with the upgrade, and that it does not. The negative
// control (S6) runs the same upgrade with foreign keys on, the way that loses rows, and asserts
// the loss, so the upgrade tests would see the danger; then a failure halfway through the app's
// own start-up (S9, S10) leaves the file at the first schema with every row, and the next launch
// migrates (S11). The migrations are the real ones; only the failing bundles are built here.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { sql } from "drizzle-orm";
import {
  keptOf,
  readKept,
  readPre004,
  seedPre004,
} from "../support/pre-004-database";
import type { Pre004Rows } from "../support/pre-004-database";
import {
  createTestDatabaseAtFirstSchema,
  migrateTestDatabase,
  migrateWithForeignKeysOn,
} from "../support/test-database";
import {
  BUNDLE_AT_FIRST_SCHEMA,
  BUNDLE_THAT_FAILS,
  REAL_BUNDLE,
  REAL_MIGRATION_COUNT,
  launchApp,
} from "./database-fixtures";
import type { Bundle } from "./database-fixtures";
import { sqliteDouble } from "./expo-sqlite-double";
import { expectedMemberships, membershipsOf } from "./memberships-upgrade";

jest.mock("expo-sqlite", () => jest.requireActual("./expo-sqlite-double"));

beforeEach(() => sqliteDouble.reset());

const BREAKPOINT = "--> statement-breakpoint";
const FIVE_TABLES = ["call_up_entries", "marks", "matches", "players", "teams"];

/** A phone that ran the app of before spec 004 and holds the data of `seedPre004`. */
async function seededFirstLaunch(): Promise<Pre004Rows> {
  const first = launchApp(BUNDLE_AT_FIRST_SCHEMA);
  await first.data.openAppDatabase();
  return seedPre004(first.data.getDatabase());
}

/** The file as it is now: its tables, how many migrations it recorded and every row it holds. */
async function stateOfTheFile() {
  const tables = sqliteDouble.tablesOnDisk();
  const applied = sqliteDouble.appliedMigrations();
  const again = launchApp(BUNDLE_AT_FIRST_SCHEMA);
  await again.data.openAppDatabase();
  return { tables, applied, rows: readPre004(again.data.getDatabase()) };
}

/** The real bundle with the last statement of 0003 replaced by text that is not SQL. */
function bundleWithBrokenRebuild(): Bundle {
  const statements = REAL_BUNDLE.migrations.m0003?.split(BREAKPOINT) ?? [];
  expect(statements.at(-1)?.trim()).toBe("PRAGMA foreign_keys=ON;");
  expect(statements.some((s) => s.includes("DROP TABLE `players`"))).toBe(true);
  return {
    journal: REAL_BUNDLE.journal,
    migrations: {
      ...REAL_BUNDLE.migrations,
      m0003: [...statements.slice(0, -1), "\nTHIS IS NOT SQL;"].join(
        BREAKPOINT,
      ),
    },
  };
}

describe("the upgrade with foreign keys on (the negative control)", () => {
  // S6
  it("RF-145: with foreign keys on, DROP TABLE players deletes the call-up entries, the marks and the memberships that 0002 copied; teams, matches and players stay", () => {
    const db = createTestDatabaseAtFirstSchema();
    const rows = seedPre004(db);
    expect(rows.callUpEntries.length).toBeGreaterThan(0);
    expect(rows.marks.length).toBeGreaterThan(0);

    migrateWithForeignKeysOn(db);

    const kept = keptOf(rows);
    expect(readKept(db)).toEqual({
      ...kept,
      callUpEntries: [],
      marks: [],
    });
    expect(membershipsOf(db)).toEqual([]);
  });

  // S6, the contrast: the same data with the way the app and `migrateTestDatabase` run them.
  it("RF-145: with foreign keys off, the same data loses nothing: the memberships are there and the call-ups and marks are as written", () => {
    const db = createTestDatabaseAtFirstSchema();
    const rows = seedPre004(db);

    migrateTestDatabase(db);

    expect(readKept(db)).toEqual(keptOf(rows));
    expect(membershipsOf(db)).toEqual(expectedMemberships(rows));
  });
});

describe("a failure halfway through the upgrade", () => {
  // S9
  it("RF-085 RF-145: a launch with one migration more that fails rejects and leaves the file at the first schema with every row as written", async () => {
    const rows = await seededFirstLaunch();

    const failing = launchApp(BUNDLE_THAT_FAILS);
    await expect(failing.data.openAppDatabase()).rejects.toThrow();

    expect(await stateOfTheFile()).toEqual({
      tables: FIVE_TABLES,
      applied: 1,
      rows,
    });
  });

  // S10
  it("RF-085 RF-145: a failure inside 0003, after its DROP TABLE players, rolls the three migrations back: the first schema, every row, no __new_players", async () => {
    const rows = await seededFirstLaunch();

    const failing = launchApp(bundleWithBrokenRebuild());
    await expect(failing.data.openAppDatabase()).rejects.toThrow();

    expect(await stateOfTheFile()).toEqual({
      tables: FIVE_TABLES,
      applied: 1,
      rows,
    });
  });

  // S11
  it.each([
    ["a migration more that fails", () => BUNDLE_THAT_FAILS],
    ["a rebuild that fails in 0003", bundleWithBrokenRebuild],
  ])(
    "RF-085 RF-145: after %s, initializeDatabase rejected and the next launch with the real bundle migrates: memberships as the players, every row as written, foreign keys on",
    async (_name, failingBundle) => {
      const rows = await seededFirstLaunch();
      const failing = launchApp(failingBundle());
      await expect(failing.ready.initializeDatabase()).rejects.toThrow();

      const retry = launchApp();
      await expect(retry.ready.initializeDatabase()).resolves.toBeUndefined();

      const db = retry.data.getDatabase();
      expect(sqliteDouble.appliedMigrations()).toBe(REAL_MIGRATION_COUNT);
      expect(readKept(db)).toEqual(keptOf(rows));
      expect(membershipsOf(db)).toEqual(expectedMemberships(rows));
      expect(db.all(sql`pragma foreign_keys`)).toEqual([{ foreign_keys: 1 }]);
      expect(db.all(sql`pragma foreign_key_check`)).toEqual([]);
    },
  );

  // S11, the retry of the start-up screen: the same process, the cause gone.
  it("RF-085 RF-145: in one launch, initializeDatabase rejects while 0003 fails and resolves on the retry once it works, with the same rows", async () => {
    const rows = await seededFirstLaunch();
    const broken = bundleWithBrokenRebuild();
    const launch = launchApp(broken);
    await expect(launch.ready.initializeDatabase()).rejects.toThrow();
    expect(sqliteDouble.appliedMigrations()).toBe(1);

    broken.migrations.m0003 = REAL_BUNDLE.migrations.m0003 ?? "";
    await expect(launch.ready.initializeDatabase()).resolves.toBeUndefined();

    expect(sqliteDouble.appliedMigrations()).toBe(REAL_MIGRATION_COUNT);
    expect(membershipsOf(launch.data.getDatabase())).toEqual(
      expectedMemberships(rows),
    );
  });
});

describe("the files of this task", () => {
  const read = (file: string) =>
    readFileSync(join(__dirname, "..", "..", file), "utf8");

  // S12
  it.each([
    ["tests/support/pre-004-arbitraries.ts", ["./pre-004-rows", "fast-check"]],
    [
      "tests/support/pre-004-world-seed.ts",
      ["./pre-004-arbitraries", "@/data/database-types", "drizzle-orm"],
    ],
  ])(
    "RF-145: %s imports nothing from the schema or a repository and builds no SQL by joining values",
    (file, allowed) => {
      const text = read(file);
      const imports = [...text.matchAll(/from\s+["']([^"']+)["']/g)].map(
        (m) => m[1],
      );

      expect([...new Set(imports)].sort()).toEqual(allowed);
      const code = text
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/^\s*\/\/.*$/gm, "");
      expect(code).not.toMatch(/[Rr]epository|@\/data\/schema|sql\.raw/);
    },
  );
});
