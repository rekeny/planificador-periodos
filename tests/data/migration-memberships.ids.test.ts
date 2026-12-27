// T010 (RF-145): the IDs after the rebuild of `players` (0003). The table is rebuilt with
// AUTOINCREMENT and its sequence is the highest ID kept, so a new player gets an ID above every
// player, membership and call-up entry there is (S7), and above every ID given since, whatever is
// created and deleted afterwards (S8). Players are written with `createPlayer`, as the app does.
import { sql } from "drizzle-orm";
import {
  array,
  assert,
  constantFrom,
  integer,
  property,
  record,
} from "fast-check";
import type { AppDatabase } from "@/data/database-types";
import { createPlayer } from "@/data/player-repository";
import { createPlayerInMatch } from "@/data/call-up-repository";
import { loadGridRecords, saveCellChanges } from "@/data/grid-repository";
import { deleteTeam } from "@/data/team-repository";
import { pre004World, worldOf } from "../support/pre-004-arbitraries";
import type { Pre004World, RawWorld } from "../support/pre-004-arbitraries";
import { seedPre004 } from "../support/pre-004-database";
import {
  createTestDatabaseAtFirstSchema,
  migrateTestDatabase,
} from "../support/test-database";
import { upgradeWorld } from "./memberships-property";

/** The highest ID in `players`, `memberships.player_id` and `call_up_entries.player_id`. */
function highestId(db: AppDatabase): number {
  const [row] = db.all<{ top: number }>(
    sql`select max(top) as top from (
      select coalesce(max(id), 0) as top from players
      union all select coalesce(max(player_id), 0) from memberships
      union all select coalesce(max(player_id), 0) from call_up_entries)`,
  );
  return row?.top ?? -1;
}

const TEAM: RawWorld["teams"][number] = {
  name: "Equipo",
  category: null,
  format: 6,
  deleted: false,
};
const JUAN = { name: "Juan", number: "7", active: 1 as const };
const MATCH: RawWorld["matches"][number] = {
  team: 0,
  format: 6,
  date: "2026-11-11",
  time: null,
  homeName: null,
  awayName: null,
  notes: null,
  scores: null,
  overtimes: 0,
};
/** Team 1 keeps player 1 (with a match and a call-up); team 2, deleted before, held the players 2 to 4. */
const HIGHEST_IN_A_DELETED_TEAM = worldOf({
  teams: [TEAM, { ...TEAM, deleted: true }],
  players: [
    { ...JUAN, team: 0 },
    { ...JUAN, team: 1 },
    { ...JUAN, team: 1 },
    { ...JUAN, team: 1 },
  ],
  matches: [MATCH],
  entries: [{ match: 0, player: 0, name: null, number: null }],
  marks: [],
});

describe("the IDs of the players after the rebuild", () => {
  // S7
  it.each<[string, () => AppDatabase, number]>([
    [
      "the highest ID was in a team deleted before the upgrade",
      () => upgradeWorld(HIGHEST_IN_A_DELETED_TEAM),
      1,
    ],
    [
      "the data of before spec 004",
      () => {
        const db = createTestDatabaseAtFirstSchema();
        seedPre004(db);
        migrateTestDatabase(db);
        return db;
      },
      1,
    ],
  ])(
    "RF-145: a new player created after the upgrade, when %s, gets an ID above every ID in use and can be called up in a match of its team with marks",
    (_name, upgrade, matchId) => {
      const db = upgrade();
      const before = highestId(db);
      const team = db.all<{ team_id: number }>(
        sql`select team_id from matches where id = ${matchId}`,
      )[0];
      expect(team).toBeDefined();

      const { player, entry } = createPlayerInMatch(db, matchId, {
        teamId: team?.team_id ?? 0,
        name: "Nueva",
        number: "5",
      });
      saveCellChanges(db, matchId, [
        {
          cell: { entryId: entry.id, column: { kind: "period", number: 1 } },
          state: "starter",
        },
      ]);

      expect(player.id).toBeGreaterThan(before);
      expect(entry.playerId).toBe(player.id);
      expect(
        loadGridRecords(db, matchId)?.marks.filter(
          (m) => m.callUpEntryId === entry.id,
        ),
      ).toHaveLength(1);
      expect(db.all(sql`pragma foreign_key_check`)).toEqual([]);
    },
  );

  // S8
  it("RF-145: after any sequence of creations and team deletions on a random upgraded database, every new ID is above every ID in use and above every ID given before", () => {
    const step = record({
      create: constantFrom(true, true, false),
      team: integer({ min: 0, max: 1000 }),
    });
    assert(
      property(
        pre004World,
        array(step, { maxLength: 12 }),
        (world: Pre004World, steps) => {
          const db = upgradeWorld(world);
          let issued = highestId(db);
          for (const { create, team } of steps) {
            const ids = db
              .all<{ id: number }>(sql`select id from teams order by id`)
              .map((row) => row.id);
            const id = ids[team % ids.length];
            if (id === undefined) continue;
            if (!create) {
              deleteTeam(db, id);
              continue;
            }
            const inUse = highestId(db);
            const { id: given } = createPlayer(db, {
              teamId: id,
              name: "Nueva",
              number: "5",
            });
            expect(given).toBeGreaterThan(inUse);
            expect(given).toBeGreaterThan(issued);
            issued = given;
          }
          expect(db.all(sql`pragma foreign_key_check`)).toEqual([]);
        },
      ),
    );
  });
});
