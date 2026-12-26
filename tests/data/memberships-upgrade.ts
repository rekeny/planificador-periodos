// Helpers of the upgrade tests of T006 (RF-131, RF-145, E-122): the old data upgraded on the two
// paths of T005, raw seeds for the boundary cases, and a reading of `memberships`. This file holds no
// test calls. It never names `players.team_id` or `players.is_active` after the upgrade, so the tests
// that use it hold unchanged once T009 drops those columns. The test file that uses the second path
// registers the `expo-sqlite` double (`jest.mock("expo-sqlite", ...)`).
import { sql } from "drizzle-orm";
import type { AppDatabase } from "@/data/database-types";
import { seedPre004 } from "../support/pre-004-database";
import type { Pre004Rows } from "../support/pre-004-database";
import {
  createTestDatabaseAtFirstSchema,
  migrateTestDatabase,
} from "../support/test-database";
import { BUNDLE_AT_FIRST_SCHEMA, launchApp } from "./database-fixtures";

/** The tables of the app once 0001 has run (the same after T009). */
export const SIX_TABLES = [
  "call_up_entries",
  "marks",
  "matches",
  "memberships",
  "players",
  "teams",
];

export interface MembershipRow {
  team_id: number;
  player_id: number;
  is_active: 0 | 1;
}

/** Every membership, by team and then player, with the raw 0/1 of the active state. */
export function membershipsOf(db: AppDatabase): MembershipRow[] {
  return db.all<MembershipRow>(
    sql`select team_id, player_id, is_active from memberships order by team_id, player_id`,
  );
}

/** What the upgrade must write: one membership per player, with the team and state they had. */
export function expectedMemberships(rows: {
  players: { id: number; team_id: number; is_active: 0 | 1 }[];
}): MembershipRow[] {
  return rows.players
    .map((p) => ({
      team_id: p.team_id,
      player_id: p.id,
      is_active: p.is_active,
    }))
    .sort((a, b) => a.team_id - b.team_id || a.player_id - b.player_id);
}

export interface Upgraded {
  db: AppDatabase;
  rows: Pre004Rows;
}

/** Path A: `seedPre004` on a database at the first schema, then `migrateTestDatabase`. */
export function upgradeOnTestDatabase(): Upgraded {
  const db = createTestDatabaseAtFirstSchema();
  const rows = seedPre004(db);
  migrateTestDatabase(db);
  return { db, rows };
}

/** Path B: a first launch with the first bundle, seeded, then a second launch with the real one. */
export async function upgradeThroughTheApp(): Promise<Upgraded> {
  const first = launchApp(BUNDLE_AT_FIRST_SCHEMA);
  await first.data.openAppDatabase();
  const rows = seedPre004(first.data.getDatabase());
  const second = launchApp();
  await second.data.openAppDatabase();
  return { db: second.data.getDatabase(), rows };
}

export interface SeededTeam {
  id: number;
  /** [name, number, active] of each player, in ID order. */
  players: readonly (readonly [string, string, 0 | 1])[];
}

/** Writes teams and players on a database at the first schema, with raw parameterised SQL. */
export function seedTeams(db: AppDatabase, teams: readonly SeededTeam[]): void {
  for (const team of teams) {
    db.run(
      sql`insert into teams (id, name, category, default_format) values (${team.id}, ${`Equipo ${team.id}`}, ${null}, ${6})`,
    );
    for (const [name, number, active] of team.players) {
      db.run(
        sql`insert into players (team_id, name, number, is_active) values (${team.id}, ${name}, ${number}, ${active})`,
      );
    }
  }
}

/**
 * 20 teams, 1,000 players (every seventh deactivated), 300 matches, 900 call-up entries and 1,800
 * marks, written on a database at the first schema (S9: size, not time).
 */
export function seedLarge(db: AppDatabase): void {
  for (let team = 1; team <= 20; team += 1) {
    seedTeams(db, [
      {
        id: team,
        players: Array.from({ length: 50 }, (_, k) => [
          `Jugador ${team}-${k}`,
          String(k),
          (k + team) % 7 === 0 ? 0 : 1,
        ]),
      },
    ]);
  }
  let entry = 0;
  for (let match = 1; match <= 300; match += 1) {
    const team = ((match - 1) % 20) + 1;
    db.run(
      sql`insert into matches (id, team_id, format, date, overtime_count) values (${match}, ${team}, ${6}, ${"2026-11-11"}, ${0})`,
    );
    for (let k = 0; k < 3; k += 1) {
      entry += 1;
      const player = (team - 1) * 50 + k + 1;
      db.run(
        sql`insert into call_up_entries (id, match_id, player_id, player_name, player_number) values (${entry}, ${match}, ${player}, ${"Nombre"}, ${String(k)})`,
      );
      for (const column of [1, 2]) {
        db.run(
          sql`insert into marks (call_up_entry_id, column_kind, column_number, mark) values (${entry}, ${"period"}, ${column}, ${k === 0 ? "starter" : "sub"})`,
        );
      }
    }
  }
}
