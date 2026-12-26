/// <reference types="node" />
// T005 (RF-145, RF-146): the guard of the codes of before spec 004. A database at the first schema
// is seeded with `seedPre004` and upgraded with every migration that exists at that moment; the
// QR code of each team that `readTeamShare` then gives must be, character by character, the one
// frozen in `tests/support/pre-004-team-codes.ts` (written from today's app, never regenerated).
// Because it upgrades before it reads, the guard holds unchanged from this task to T010, also when
// T008 makes `listPlayers` read `memberships`. The upgrade runs on two paths: the test database
// (`migrateTestDatabase`) and the app's own, two launches of the `expo-sqlite` double.
import { sql } from "drizzle-orm";
import type { AppDatabase } from "@/data/database-types";
import { readTeamShare } from "@/state/team-share";
import { keptOf, readKept, seedPre004 } from "../support/pre-004-database";
import type { Pre004Rows } from "../support/pre-004-database";
import { PRE_004_TEAM_CODES } from "../support/pre-004-team-codes";
import {
  createTestDatabaseAtFirstSchema,
  migrateTestDatabase,
} from "../support/test-database";
import {
  BUNDLE_AT_FIRST_SCHEMA,
  REAL_MIGRATION_COUNT,
  launchApp,
} from "./database-fixtures";
import { sqliteDouble } from "./expo-sqlite-double";

jest.mock("expo-sqlite", () => jest.requireActual("./expo-sqlite-double"));

beforeEach(() => sqliteDouble.reset());

/** The code of every team, by team ID: its text, or the kind of view when it is not a code. */
function codesOf(db: AppDatabase, rows: Pre004Rows): Record<number, string> {
  return Object.fromEntries(
    rows.teams.map(({ id }) => {
      const view = readTeamShare(db, id);
      return [id, view.kind === "code" ? view.text : `no code: ${view.kind}`];
    }),
  );
}

/** What must hold after any upgrade: the frozen codes, the rows, foreign keys on and no stray row. */
function expectUnchanged(db: AppDatabase, rows: Pre004Rows): void {
  expect(codesOf(db, rows)).toEqual(PRE_004_TEAM_CODES);
  expect(db.all(sql`pragma foreign_key_check`)).toEqual([]);
  expect(db.all(sql`pragma foreign_keys`)).toEqual([{ foreign_keys: 1 }]);
  expect(readKept(db)).toEqual(keptOf(rows));
}

async function upgradeThroughTheApp(): Promise<{
  rows: Pre004Rows;
  db: AppDatabase;
}> {
  const first = launchApp(BUNDLE_AT_FIRST_SCHEMA);
  await first.data.openAppDatabase();
  const rows = seedPre004(first.data.getDatabase());
  const second = launchApp();
  await second.data.openAppDatabase();
  return { rows, db: second.data.getDatabase() };
}

describe("the codes of the teams of before spec 004 after the upgrade", () => {
  // S5
  it("RF-146 RF-145: on the test database, seeded at the first schema and upgraded with every migration, each team's code is the frozen one", () => {
    const db = createTestDatabaseAtFirstSchema();
    const rows = seedPre004(db);

    migrateTestDatabase(db);

    expectUnchanged(db, rows);
  });

  // S6
  it("RF-146 RF-145: through the app, a first launch at the first schema seeded and a second launch with the real bundle give the frozen codes", async () => {
    const { rows, db } = await upgradeThroughTheApp();

    expect(sqliteDouble.appliedMigrations()).toBe(REAL_MIGRATION_COUNT);
    expectUnchanged(db, rows);
  });

  // S12
  it("RF-146 RF-145: a third launch with the real bundle migrates nothing more and gives the same codes", async () => {
    const { rows } = await upgradeThroughTheApp();
    const applied = sqliteDouble.appliedMigrations();

    const third = launchApp();
    await third.data.openAppDatabase();

    expect(sqliteDouble.appliedMigrations()).toBe(applied);
    expect(applied).toBe(REAL_MIGRATION_COUNT);
    expectUnchanged(third.data.getDatabase(), rows);
  });
});
