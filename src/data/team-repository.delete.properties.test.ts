// T009 (S12): deleting a team, as a property on random layouts of teams, players in several teams,
// matches, call-ups and marks (RF-141, RF-142, E-118, E-119). Each run builds its own in-memory
// database through the repositories and the raw insert of a membership (`addMemberships` arrives in
// D2), deletes one team with `deleteTeam` and compares every table with what it held before.
import {
  array,
  assert,
  boolean,
  integer,
  nat,
  property,
  record,
  type Arbitrary,
} from "fast-check";
import { sql } from "drizzle-orm";
import type { AppDatabase } from "@/data/database-types";
import { createPlayer, listPlayers } from "@/data/player-repository";
import { createTeam, deleteTeam } from "@/data/team-repository";
import {
  setMembershipActive,
  shareWith,
} from "../../tests/data/membership-fixtures";
import { membershipTriples } from "../../tests/data/membership-mirror";
import { addEntry, addMark, addMatch } from "../../tests/data/schema-fixtures";
import { rowsOfTeam } from "../../tests/data/team-delete-fixtures";
import { createTestDatabase } from "../../tests/support/test-database";

interface Layout {
  readonly teamCount: number;
  /** One per player: the teams they are in (a bit mask of the team indexes) and their state in each. */
  readonly players: readonly {
    readonly mask: number;
    readonly states: readonly boolean[];
  }[];
  /** One per match: the team's index, and which of the team's players are called up. */
  readonly matches: readonly {
    readonly team: number;
    readonly calls: readonly number[];
  }[];
  readonly target: number;
}

const layouts: Arbitrary<Layout> = record({
  teamCount: integer({ min: 1, max: 4 }),
  players: array(
    record({
      mask: integer({ min: 1, max: 15 }),
      states: array(boolean(), { minLength: 4, maxLength: 4 }),
    }),
    { maxLength: 8 },
  ),
  matches: array(
    record({
      team: nat(3),
      calls: array(nat(7), { maxLength: 8 }),
    }),
    { maxLength: 6 },
  ),
  target: nat(3),
});

/** The indexes of the teams a mask names, never empty and never past the teams that exist. */
function teamsOf(mask: number, teamCount: number): number[] {
  const named = [0, 1, 2, 3].filter(
    (index) => index < teamCount && (mask & (1 << index)) !== 0,
  );
  return named.length > 0 ? named : [mask % teamCount];
}

function build(layout: Layout): { db: AppDatabase; teamIds: number[] } {
  const db = createTestDatabase();
  const teamIds = Array.from(
    { length: layout.teamCount },
    (_, index) =>
      createTeam(db, {
        name: `Equipo ${index}`,
        category: null,
        defaultFormat: 6,
      }).id,
  );
  layout.players.forEach((spec, index) => {
    const [first = 0, ...others] = teamsOf(spec.mask, layout.teamCount);
    const player = createPlayer(db, {
      teamId: teamIds[first] ?? 0,
      name: `Jugador ${index}`,
      number: String(index % 3),
    });
    setMembershipActive(
      db,
      teamIds[first] ?? 0,
      player.id,
      spec.states[first] ?? true,
    );
    for (const other of others) {
      shareWith(db, teamIds[other] ?? 0, player.id, spec.states[other] ?? true);
    }
  });
  layout.matches.forEach((spec, index) => {
    const teamId = teamIds[spec.team % layout.teamCount] ?? 0;
    const matchId = addMatch(db, teamId, { date: `2026-11-${10 + index}` });
    const members = listPlayers(db, teamId);
    const called = new Set(
      members.length === 0 ? [] : spec.calls.map((n) => n % members.length),
    );
    for (const position of called) {
      const player = members[position];
      if (player === undefined) continue;
      const entry = addEntry(db, matchId, player.id, {
        playerName: `Antes ${player.name}`,
        playerNumber: player.number,
      });
      addMark(db, entry, { columnNumber: index + 1 });
    }
  });
  return { db, teamIds };
}

const playerRows = (db: AppDatabase) =>
  db.all<{ id: number; name: string; number: string }>(
    sql`select id, name, number from players order by id`,
  );

describe("deleting a team, on random layouts", () => {
  it("RF-141 RF-142 E-118 E-119: no player is left in no team, those left are exactly the ones in another team with their state there, and the other teams' rows are untouched", () => {
    assert(
      property(layouts, (layout) => {
        const { db, teamIds } = build(layout);
        const target = teamIds[layout.target % layout.teamCount] ?? 0;
        const others = teamIds.filter((id) => id !== target);
        const rowsBefore = new Map(
          others.map((id) => [id, rowsOfTeam(db, id)] as const),
        );
        const membershipsBefore = membershipTriples(db).filter(
          (m) => m.team_id !== target,
        );
        const stay = new Set(membershipsBefore.map((m) => m.player_id));
        const playersBefore = playerRows(db).filter((p) => stay.has(p.id));
        const entriesBefore = others.reduce(
          (sum, id) => sum + (rowsBefore.get(id)?.entries.length ?? 0),
          0,
        );
        const marksBefore = others.reduce(
          (sum, id) => sum + (rowsBefore.get(id)?.marks.length ?? 0),
          0,
        );

        deleteTeam(db, target);

        expect(playerRows(db)).toEqual(playersBefore);
        expect(membershipTriples(db)).toEqual(membershipsBefore);
        expect(
          db.all(
            sql`select id from players where id not in (select player_id from memberships)`,
          ),
        ).toEqual([]);
        for (const id of others) {
          expect(rowsOfTeam(db, id)).toEqual(rowsBefore.get(id));
        }
        expect(rowsOfTeam(db, target)).toEqual({
          team: [],
          players: [],
          memberships: [],
          matches: [],
          entries: [],
          marks: [],
        });
        expect(
          db.all<{ n: number }>(sql`select count(*) as n from call_up_entries`),
        ).toEqual([{ n: entriesBefore }]);
        expect(
          db.all<{ n: number }>(sql`select count(*) as n from marks`),
        ).toEqual([{ n: marksBefore }]);
        expect(db.all(sql`pragma foreign_key_check`)).toEqual([]);
      }),
    );
  });
});
