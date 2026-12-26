// T006 (RF-131, RF-145): the upgrade of memberships, boundaries and repeats: teams with no players,
// all players deactivated or one player, an empty database, a large one, a new install, and the
// migrations run again (the data migration runs once, because the journal says so). Like
// `migration-memberships.test.ts`, it never names `players.team_id` or `players.is_active` after
// the upgrade, so it holds unchanged once T009 drops them.
import { sql } from "drizzle-orm";
import { keptOf, readKept, readPre004 } from "../support/pre-004-database";
import {
  createTestDatabase,
  createTestDatabaseAtFirstSchema,
  migrateTestDatabase,
} from "../support/test-database";
import {
  REAL_BUNDLE,
  REAL_MIGRATION_COUNT,
  launchApp,
} from "./database-fixtures";
import { sqliteDouble } from "./expo-sqlite-double";
import {
  SIX_TABLES,
  expectedMemberships,
  membershipsOf,
  seedLarge,
  seedTeams,
  upgradeOnTestDatabase,
  upgradeThroughTheApp,
} from "./memberships-upgrade";
import { membershipCount, userTables } from "./schema-fixtures";

jest.mock("expo-sqlite", () => jest.requireActual("./expo-sqlite-double"));

beforeEach(() => sqliteDouble.reset());

describe("the upgrade, boundaries and repeats", () => {
  // S8
  it("RF-131 RF-145: a team with no players gets no membership, a team whose players are all deactivated gets inactive memberships, and a team with one player gets one", () => {
    const db = createTestDatabaseAtFirstSchema();
    seedTeams(db, [
      { id: 1, players: [] },
      {
        id: 2,
        players: [
          ["Ana", "1", 0],
          ["Bea", "2", 0],
          ["Cris", "3", 0],
        ],
      },
      { id: 3, players: [["Dani", "4", 1]] },
    ]);

    migrateTestDatabase(db);

    expect(membershipsOf(db)).toEqual([
      { team_id: 2, player_id: 1, is_active: 0 },
      { team_id: 2, player_id: 2, is_active: 0 },
      { team_id: 2, player_id: 3, is_active: 0 },
      { team_id: 3, player_id: 4, is_active: 1 },
    ]);
  });

  // S8
  it("RF-145: an empty database upgrades with no error, has the six tables and no membership", () => {
    const db = createTestDatabaseAtFirstSchema();

    migrateTestDatabase(db);

    expect(userTables(db)).toEqual(SIX_TABLES);
    expect(membershipCount(db)).toBe(0);
  });

  // S9
  it("RF-145: a database with 1,000 players, 300 matches, their call-up entries and marks upgrades with every row kept and 1,000 memberships", () => {
    const db = createTestDatabaseAtFirstSchema();
    seedLarge(db);
    const before = readPre004(db);
    expect(before.players).toHaveLength(1000);
    expect(before.matches).toHaveLength(300);
    expect(before.callUpEntries).toHaveLength(900);
    expect(before.marks).toHaveLength(1800);

    migrateTestDatabase(db);

    expect(readKept(db)).toEqual(keptOf(before));
    expect(membershipsOf(db)).toEqual(expectedMemberships(before));
    expect(membershipCount(db)).toBe(1000);
    expect(db.all(sql`pragma foreign_key_check`)).toEqual([]);
  });

  // S6
  it("RF-145: a new install runs the three migrations, has the six tables and no membership", async () => {
    expect(
      REAL_BUNDLE.journal.entries.slice(0, 3).map((e) => e.tag.slice(0, 4)),
    ).toEqual(["0000", "0001", "0002"]);

    const { data } = launchApp();
    await data.openAppDatabase();

    expect(sqliteDouble.appliedMigrations()).toBe(REAL_MIGRATION_COUNT);
    expect(userTables(data.getDatabase())).toEqual(SIX_TABLES);
    expect(membershipCount(data.getDatabase())).toBe(0);
    const test = createTestDatabase();
    expect(userTables(test)).toEqual(SIX_TABLES);
    expect(membershipCount(test)).toBe(0);
  });

  // S14
  it("RF-145: migrating the test database again adds no membership: a membership taken out after the upgrade is not written back", () => {
    const { db } = upgradeOnTestDatabase();
    const before = membershipsOf(db);
    const applied = db.all(sql`select * from __drizzle_migrations`);
    db.run(sql`delete from memberships where player_id = ${1}`);

    migrateTestDatabase(db);

    expect(membershipsOf(db)).toEqual(before.filter((m) => m.player_id !== 1));
    expect(db.all(sql`select * from __drizzle_migrations`)).toEqual(applied);
  });

  // S14
  it("RF-145: a third launch with the real bundle adds no membership and applies no migration", async () => {
    const { rows } = await upgradeThroughTheApp();
    const applied = sqliteDouble.appliedMigrations();
    expect(applied).toBe(REAL_MIGRATION_COUNT);

    const third = launchApp();
    await third.data.openAppDatabase();

    expect(sqliteDouble.appliedMigrations()).toBe(applied);
    expect(membershipsOf(third.data.getDatabase())).toEqual(
      expectedMemberships(rows),
    );
  });
});
