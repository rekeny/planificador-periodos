// T007: an import writes each player and their membership, one at a time and in the code's order,
// all or nothing (RF-147, E-124, RF-082, E-090). Failures are real SQLite triggers.
import { sql } from "drizzle-orm";
import type { AppDatabase } from "@/data/database-types";
import { createPlayer } from "@/data/player-repository";
import { getTeam } from "@/data/team-repository";
import {
  createTeamWithPlayers,
  type ImportedTeamValues,
} from "@/data/team-import-repository";
import {
  expectMirror,
  membershipsInWriteOrder,
  membershipTriples,
} from "../../tests/data/membership-mirror";
import { counts, failureOf } from "../../tests/data/schema-fixtures";
import { openWithTwoTeams } from "../../tests/data/team-delete-fixtures";
import { dumpOf } from "../../tests/support/team-share-fixtures";
import { createTestDatabase } from "../../tests/support/test-database";

function values(count: number, boomAt?: number): ImportedTeamValues {
  return {
    name: "Alevín A",
    category: "2014",
    defaultFormat: 6,
    players: Array.from({ length: count }, (_, i) => ({
      name: i === boomAt ? "boom" : `Jugador ${i}`,
      number: String(i + 1),
      isActive: i % 3 !== 0,
    })),
  };
}

/** The players that were there before the import, made as the app makes them. */
function withCadete() {
  const db = createTestDatabase();
  const { id } = createTeamWithPlayers(db, {
    name: "Cadete B",
    category: null,
    defaultFormat: 4,
    players: [{ name: "Juan", number: "7", isActive: true }],
  });
  return { db, cadete: id };
}

describe("team import repository, each player has a membership", () => {
  // S3
  it("RF-147 E-124: the team, its players and one membership each are written, active or not as the code says, and the team returned is the stored row", () => {
    const { db, cadete } = withCadete();
    const team = createTeamWithPlayers(db, values(12));
    expect(team).toEqual(getTeam(db, team.id));
    expect(team).toEqual({
      id: expect.any(Number),
      name: "Alevín A",
      category: "2014",
      defaultFormat: 6,
    });
    const mine = membershipTriples(db).filter((m) => m.team_id === team.id);
    expect(mine.map((m) => m.is_active)).toEqual(
      Array.from({ length: 12 }, (_, i) => (i % 3 !== 0 ? 1 : 0)),
    );
    expectMirror(db, 13);
    expect(
      membershipTriples(db).filter((m) => m.team_id === cadete),
    ).toHaveLength(1);
  });

  // S6
  it("RF-147: an import of 0 players writes the team and no membership; its first player gets one through createPlayer", () => {
    const db = createTestDatabase();
    const team = createTeamWithPlayers(db, values(0));
    expect(counts(db)).toMatchObject({ teams: 1, players: 0 });
    expect(membershipTriples(db)).toEqual([]);
    const ana = createPlayer(db, { teamId: team.id, name: "Ana", number: "1" });
    expect(membershipTriples(db)).toEqual([
      { team_id: team.id, player_id: ana.id, is_active: 1 },
    ]);
  });

  // S6
  it("RF-147: an import of 200 players writes 200 memberships, with the players' IDs ascending in the code's order and the memberships in the same order", () => {
    const db = createTestDatabase();
    const team = createTeamWithPlayers(db, values(200));
    const ids = db.all<{ id: number; name: string }>(
      sql`select id, name from players order by id`,
    );
    expect(ids.map((p) => p.name)).toEqual(
      Array.from({ length: 200 }, (_, i) => `Jugador ${i}`),
    );
    const written = membershipsInWriteOrder(db);
    expect(written.map((m) => m.player_id)).toEqual(ids.map((p) => p.id));
    expect(written.every((m) => m.team_id === team.id)).toBe(true);
    expect(written.map((m) => m.is_active)).toEqual(
      Array.from({ length: 200 }, (_, i) => (i % 3 !== 0 ? 1 : 0)),
    );
    expectMirror(db, 200);
  });

  // S9
  it("RF-147 E-124: an import with a Juan 7 while «Cadete B» has a Juan 7 creates new players with one membership each; renaming one leaves the other", () => {
    const { db, cadete } = withCadete();
    const team = createTeamWithPlayers(db, {
      ...values(0),
      players: [
        { name: "Juan", number: "7", isActive: true },
        { name: "Ana", number: "4", isActive: false },
      ],
    });
    const rows = db.all<{ id: number; name: string }>(
      sql`select id, name from players order by id`,
    );
    expect(rows.map((r) => r.name)).toEqual(["Juan", "Juan", "Ana"]);
    expect(membershipTriples(db)).toEqual([
      { team_id: cadete, player_id: rows[0]?.id, is_active: 1 },
      { team_id: team.id, player_id: rows[1]?.id, is_active: 1 },
      { team_id: team.id, player_id: rows[2]?.id, is_active: 0 },
    ]);
    db.run(
      sql`update players set name = 'Luis' where id = ${rows[1]?.id ?? 0}`,
    );
    expect(
      db.all<{ name: string }>(
        sql`select name from players where id = ${rows[0]?.id ?? 0}`,
      ),
    ).toEqual([{ name: "Juan" }]);
  });

  // S10
  it.each([
    "Álvaro Ñ",
    "D'Angelo",
    "Leo 🏀",
    'dice "hola"',
    "x'); DROP TABLE memberships; --",
  ])(
    "RF-147: the name %j and the numbers 0 and 00 are stored as given by an import; a membership holds no text",
    (name) => {
      const db = createTestDatabase();
      createTeamWithPlayers(db, {
        ...values(0),
        players: [
          { name, number: "0", isActive: true },
          { name, number: "00", isActive: true },
        ],
      });
      expect(db.all(sql`select name, number from players order by id`)).toEqual(
        [
          { name, number: "0" },
          { name, number: "00" },
        ],
      );
      expect(
        membershipTriples(db).map(
          (m) => typeof m.player_id + typeof m.is_active,
        ),
      ).toEqual(["numbernumber", "numbernumber"]);
    },
  );
});

function refuseBoom(db: AppDatabase): void {
  db.run(
    sql`create trigger refuse_boom_membership before insert on memberships when (select name from players where id = new.player_id) = 'boom' begin select raise(abort, 'disk full'); end`,
  );
}

describe("team import repository, a failing membership leaves nothing", () => {
  // S16
  it.each([
    ["5th", 4],
    ["11th", 10],
  ])(
    "RF-082 RF-147 E-090: a failing membership of the %s player leaves no team, no player and no membership, and an import made right after works",
    (_place, boomAt) => {
      const { db, first } = openWithTwoTeams();
      const before = dumpOf(db);
      const playersBefore = counts(db).players;
      refuseBoom(db);
      expect(
        failureOf(() => createTeamWithPlayers(db, values(12, boomAt))),
      ).toMatch(/disk full/);
      expect(dumpOf(db)).toEqual(before);
      expect(counts(db)).toMatchObject({ teams: 2, players: playersBefore });
      db.run(sql`drop trigger refuse_boom_membership`);
      const team = createTeamWithPlayers(db, values(12));
      expect(team.id).toBeGreaterThan(first.teamId);
      expectMirror(db, playersBefore + 12);
    },
  );
});
