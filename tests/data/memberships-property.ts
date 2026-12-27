// Helpers of the property tests of the upgrade (T010, RF-145, RF-146, E-122): a random old database
// upgraded on the two paths of T005, and the check of everything the upgrade must keep. This file
// holds no test calls. A test that uses the app path registers the `expo-sqlite` double.
import { sql } from "drizzle-orm";
import type { AppDatabase } from "@/data/database-types";
import { encodeTeamCode } from "@/domain/team-code";
import { readTeamShare } from "@/state/team-share";
import { seedWorld } from "../support/pre-004-world-seed";
import type { Pre004World } from "../support/pre-004-arbitraries";
import { keptOf, readKept } from "../support/pre-004-database";
import {
  createTestDatabaseAtFirstSchema,
  migrateTestDatabase,
} from "../support/test-database";
import { BUNDLE_AT_FIRST_SCHEMA, launchApp } from "./database-fixtures";
import { sqliteDouble } from "./expo-sqlite-double";
import { expectedMemberships, membershipsOf } from "./memberships-upgrade";

/** Path A: a database at the first schema, seeded with the world, then `migrateTestDatabase`. */
export function upgradeWorld(world: Pre004World): AppDatabase {
  const db = createTestDatabaseAtFirstSchema();
  seedWorld(db, world);
  migrateTestDatabase(db);
  return db;
}

/** Path B: a fresh phone, a first launch at the first schema, seeded, and a second with the real bundle. */
export async function upgradeWorldThroughTheApp(
  world: Pre004World,
): Promise<AppDatabase> {
  sqliteDouble.reset();
  const first = launchApp(BUNDLE_AT_FIRST_SCHEMA);
  await first.data.openAppDatabase();
  seedWorld(first.data.getDatabase(), world);
  const second = launchApp();
  await second.data.openAppDatabase();
  return second.data.getDatabase();
}

/** The code a team gave before spec 004: from the rows written, players in ID order (RF-146). */
function codeBefore(world: Pre004World, teamId: number): string {
  const team = world.kept.teams.find((t) => t.id === teamId);
  if (!team) throw new Error(`no team ${teamId}`);
  const encoding = encodeTeamCode({
    name: team.name,
    category: team.category,
    defaultFormat: team.default_format as 4 | 6 | 8,
    players: world.kept.players
      .filter((p) => p.team_id === teamId)
      .map((p) => ({
        name: p.name,
        number: p.number,
        isActive: p.is_active === 1,
      })),
  });
  return encoding.kind === "code" ? encoding.text : "too large";
}

/**
 * Everything RF-145 and RF-146 ask of an upgrade: every row kept (players by `id`, `name` and
 * `number`), one membership per old player with its team and state, no broken reference, foreign
 * keys on and each team's code the one it had.
 */
export function expectUpgraded(db: AppDatabase, world: Pre004World): void {
  expect(readKept(db)).toEqual(keptOf(world.kept));
  expect(membershipsOf(db)).toEqual(expectedMemberships(world.kept));
  expect(db.all(sql`pragma foreign_key_check`)).toEqual([]);
  expect(db.all(sql`pragma foreign_keys`)).toEqual([{ foreign_keys: 1 }]);
  for (const { id } of world.kept.teams) {
    const view = readTeamShare(db, id);
    expect(view.kind === "code" ? view.text : "too large").toBe(
      codeBefore(world, id),
    );
  }
}
