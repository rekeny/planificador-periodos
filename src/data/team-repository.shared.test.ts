// T009b: deleting a team when some of its players are also in another team (RF-141, RF-142,
// E-118, E-119, E-121). The team's memberships, matches, call-up entries and marks go with it; a
// player stays only if a membership of another team still names them. Shared players are made with
// a raw insert into `memberships` (`shareWith`). The failures of each step are in
// `team-repository.shared.failures.test.ts`.
import { listPlayers } from "@/data/player-repository";
import { createTeam, deleteTeam, getTeam } from "@/data/team-repository";
import {
  setMembershipActive,
  shareWith,
} from "../../tests/data/membership-fixtures";
import {
  addEntry,
  addMark,
  addMatch,
  addPlayer,
  addTeam,
  counts,
  membershipCount,
  membershipOf,
} from "../../tests/data/schema-fixtures";
import {
  dump,
  playerNames,
  sharedWorld,
} from "../../tests/data/shared-delete-fixtures";
import { rowsOfTeam } from "../../tests/data/team-delete-fixtures";
import { createTestDatabase } from "../../tests/support/test-database";

describe("deleting a team that has a player who is in another team", () => {
  // S1
  it("RF-142 E-118: deleting «Alevín A» deletes the team, its matches, call-ups, marks and memberships and Luis, Ana and Bea, and keeps Juan in «Infantil B» with his call-up and marks", () => {
    const w = sharedWorld();
    const infantilBefore = rowsOfTeam(w.db, w.infantil);
    deleteTeam(w.db, w.alevin);
    expect(getTeam(w.db, w.alevin)).toBeUndefined();
    expect(rowsOfTeam(w.db, w.alevin)).toEqual({
      team: [],
      players: [],
      memberships: [],
      matches: [],
      entries: [],
      marks: [],
    });
    expect(playerNames(w.db)).toEqual(["Juan", "Pepe"]);
    expect(listPlayers(w.db, w.infantil)).toEqual([
      {
        id: w.juan,
        teamId: w.infantil,
        name: "Juan",
        number: "7",
        isActive: true,
      },
      {
        id: w.pepe,
        teamId: w.infantil,
        name: "Pepe",
        number: "11",
        isActive: true,
      },
    ]);
    expect(rowsOfTeam(w.db, w.infantil)).toEqual(infantilBefore);
    expect(infantilBefore.entries).toHaveLength(2);
    expect(infantilBefore.marks).toHaveLength(3);
    expect(counts(w.db)).toEqual({
      teams: 1,
      players: 2,
      matches: 1,
      call_up_entries: 2,
      marks: 3,
    });
    expect(membershipCount(w.db)).toBe(2);
  });

  // S2
  it.each([
    [true, false],
    [false, true],
    [false, false],
    [true, true],
  ])(
    "RF-142 E-119: Juan active=%s in the deleted team and active=%s in the other stays in the other with that state",
    (inDeleted, inOther) => {
      const w = sharedWorld();
      setMembershipActive(w.db, w.alevin, w.juan, inDeleted);
      setMembershipActive(w.db, w.infantil, w.juan, inOther);
      deleteTeam(w.db, w.alevin);
      expect(membershipOf(w.db, w.infantil, w.juan)?.isActive).toBe(inOther);
      expect(listPlayers(w.db, w.infantil)[0]).toMatchObject({
        name: "Juan",
        number: "7",
        isActive: inOther,
      });
      expect(membershipOf(w.db, w.alevin, w.juan)).toBeUndefined();
    },
  );

  // S3
  it("RF-142 E-121: «Mini C» with Ana and Juan, both also in «Alevín A», is deleted with its match and leaves them in «Alevín A» as they were", () => {
    const db = createTestDatabase();
    const alevin = addTeam(db, { name: "Alevín A" });
    const mini = addTeam(db, { name: "Mini C" });
    const juan = addPlayer(db, alevin, { name: "Juan", number: "7" });
    const ana = addPlayer(db, alevin, {
      name: "Ana",
      number: "9",
      isActive: false,
    });
    shareWith(db, mini, juan);
    shareWith(db, mini, ana);
    for (const team of [alevin, mini]) {
      const match = addMatch(db, team);
      for (const [id, name, number] of [
        [juan, "Juan", "7"],
        [ana, "Ana", "9"],
      ] as const) {
        addMark(
          db,
          addEntry(db, match, id, { playerName: name, playerNumber: number }),
        );
      }
    }
    const alevinBefore = rowsOfTeam(db, alevin);
    deleteTeam(db, mini);
    expect(getTeam(db, mini)).toBeUndefined();
    expect(rowsOfTeam(db, mini).matches).toEqual([]);
    expect(rowsOfTeam(db, mini).memberships).toEqual([]);
    expect(rowsOfTeam(db, alevin)).toEqual(alevinBefore);
    expect(alevinBefore.entries).toHaveLength(2);
    expect(playerNames(db)).toEqual(["Juan", "Ana"]);
    expect(counts(db)).toMatchObject({ teams: 1, matches: 1, marks: 2 });
  });

  // S3
  it("RF-142 E-121: a team with no players is deleted alone and no player, membership or match of another team changes", () => {
    const w = sharedWorld();
    const empty = createTeam(w.db, {
      name: "Vacío",
      category: null,
      defaultFormat: 4,
    });
    const before = dump(w.db);
    deleteTeam(w.db, empty.id);
    expect(getTeam(w.db, empty.id)).toBeUndefined();
    expect(dump(w.db)).toEqual({
      ...before,
      teams: before.teams.slice(0, 2),
    });
  });
});
