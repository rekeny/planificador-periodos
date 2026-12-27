// T009b: deleting a team, the edges (RF-141, RF-142, E-119): a player in one, two or three teams
// (S4, S5), rows that are not the team's own and IDs that name no team (S6), and odd names (S7). The
// happy paths are in `team-repository.shared.test.ts`, the failures in
// `team-repository.shared.failures.test.ts`. Shared players are made with a raw insert into
// `memberships` (`shareWith`).
import { sql } from "drizzle-orm";
import { listPlayers } from "@/data/player-repository";
import { createTeam, deleteTeam, getTeam } from "@/data/team-repository";
import { shareWith } from "../../tests/data/membership-fixtures";
import { membershipTriples } from "../../tests/data/membership-mirror";
import {
  addEntry,
  addMark,
  addMatch,
  addPlayer,
  addTeam,
  counts,
  membershipCount,
} from "../../tests/data/schema-fixtures";
import {
  dump,
  playerNames,
  sharedWorld,
  teamsOfPlayer,
} from "../../tests/data/shared-delete-fixtures";
import { createTestDatabase } from "../../tests/support/test-database";

describe("deleting a team, how many teams a player is in", () => {
  const orders = [
    ["alevin", "infantil", "cadete"],
    ["alevin", "cadete", "infantil"],
    ["infantil", "alevin", "cadete"],
    ["infantil", "cadete", "alevin"],
    ["cadete", "alevin", "infantil"],
    ["cadete", "infantil", "alevin"],
  ] as const;

  // S4
  it.each(orders)(
    "RF-142 E-119: Juan in three teams, deleting %s, %s and %s in that order: he stays until the third and then the player row and every membership are gone",
    (first, second, third) => {
      const db = createTestDatabase();
      const team = {
        alevin: addTeam(db, { name: "Alevín A" }),
        infantil: addTeam(db, { name: "Infantil B" }),
        cadete: addTeam(db, { name: "Cadete B" }),
      };
      const juan = addPlayer(db, team.alevin, { name: "Juan", number: "7" });
      shareWith(db, team.infantil, juan);
      shareWith(db, team.cadete, juan);
      for (const id of Object.values(team)) {
        addMark(db, addEntry(db, addMatch(db, id), juan));
      }
      deleteTeam(db, team[first]);
      expect(playerNames(db)).toEqual(["Juan"]);
      expect(teamsOfPlayer(db, juan)).toEqual(
        [team[second], team[third]].sort((a, b) => a - b),
      );
      deleteTeam(db, team[second]);
      expect(playerNames(db)).toEqual(["Juan"]);
      expect(teamsOfPlayer(db, juan)).toEqual([team[third]]);
      expect(counts(db)).toMatchObject({
        players: 1,
        matches: 1,
        call_up_entries: 1,
      });
      deleteTeam(db, team[third]);
      expect(counts(db)).toEqual({
        teams: 0,
        players: 0,
        matches: 0,
        call_up_entries: 0,
        marks: 0,
      });
      expect(membershipCount(db)).toBe(0);
    },
  );

  // S5
  it("RF-141 RF-142: a team of only shared players deletes no player", () => {
    const db = createTestDatabase();
    const a = addTeam(db, { name: "A" });
    const b = addTeam(db, { name: "B" });
    const juan = addPlayer(db, a, { name: "Juan", number: "7" });
    const eva = addPlayer(db, a, {
      name: "Eva",
      number: "00",
      isActive: false,
    });
    shareWith(db, b, juan);
    shareWith(db, b, eva);
    deleteTeam(db, a);
    expect(playerNames(db)).toEqual(["Juan", "Eva"]);
    expect(membershipTriples(db)).toEqual([
      { team_id: b, player_id: juan, is_active: 1 },
      { team_id: b, player_id: eva, is_active: 1 },
    ]);
  });

  // S5
  it("RF-141 RF-142: a team of only unshared players deletes them all, deactivated ones included", () => {
    const w = sharedWorld();
    const lonely = addTeam(w.db, { name: "Solo" });
    addPlayer(w.db, lonely, { name: "Raúl", number: "1" });
    addPlayer(w.db, lonely, { name: "Sara", number: "2", isActive: false });
    deleteTeam(w.db, lonely);
    expect(playerNames(w.db)).toEqual(["Juan", "Luis", "Ana", "Bea", "Pepe"]);
    expect(membershipCount(w.db)).toBe(6);
  });

  // S5
  it("RF-141 RF-142: a team mixing both deletes exactly the unshared ones, a deactivated unshared one too", () => {
    const w = sharedWorld();
    deleteTeam(w.db, w.alevin);
    expect(playerNames(w.db)).toEqual(["Juan", "Pepe"]);
    expect(teamsOfPlayer(w.db, w.bea)).toEqual([]);
    expect(teamsOfPlayer(w.db, w.juan)).toEqual([w.infantil]);
  });
});

describe("deleting a team, rows that are not its own", () => {
  // S6
  it("RF-141: a player row with no membership at all is not deleted by deleting a team, and the team's own players are", () => {
    const w = sharedWorld();
    w.db.run(sql`insert into players (name, number) values ('Huérfano', '99')`);
    deleteTeam(w.db, w.alevin);
    expect(playerNames(w.db)).toEqual(["Juan", "Pepe", "Huérfano"]);
  });

  // S6
  it("RF-141: deleting a team with no players leaves a player row with no membership alone", () => {
    const db = createTestDatabase();
    const empty = addTeam(db, { name: "Vacío" });
    db.run(sql`insert into players (name, number) values ('Huérfano', '99')`);
    deleteTeam(db, empty);
    expect(playerNames(db)).toEqual(["Huérfano"]);
  });

  // S6
  it("RF-141 RF-142: an unknown team ID, 0 and a negative one delete nothing, and neither does deleting the same team a second time", () => {
    const w = sharedWorld();
    w.db.run(sql`insert into players (name, number) values ('Huérfano', '99')`);
    const before = dump(w.db);
    deleteTeam(w.db, Math.max(w.alevin, w.infantil) + 1);
    deleteTeam(w.db, 0);
    deleteTeam(w.db, -1);
    expect(dump(w.db)).toEqual(before);
    deleteTeam(w.db, w.alevin);
    const after = dump(w.db);
    deleteTeam(w.db, w.alevin);
    expect(dump(w.db)).toEqual(after);
    expect(playerNames(w.db)).toEqual(["Juan", "Pepe", "Huérfano"]);
  });
});

describe("deleting a team, odd names", () => {
  // S7
  it("RF-142: a team whose name and category look like SQL is deleted with its own players and nothing of another team", () => {
    const w = sharedWorld();
    const trap = createTeam(w.db, {
      name: "x'); DROP TABLE teams; --",
      category: "' OR 1=1 --",
      defaultFormat: 8,
    });
    addPlayer(w.db, trap.id, {
      name: "Ñ'); DELETE FROM players; --",
      number: "0",
    });
    shareWith(w.db, trap.id, w.pepe);
    const before = dump(w.db);
    deleteTeam(w.db, trap.id);
    expect(getTeam(w.db, trap.id)).toBeUndefined();
    expect(playerNames(w.db)).toEqual(["Juan", "Luis", "Ana", "Bea", "Pepe"]);
    expect(dump(w.db).matches).toEqual(before.matches);
    expect(dump(w.db).marks).toEqual(before.marks);
    expect(membershipCount(w.db)).toBe(6);
  });

  // S7
  it("RF-142: two teams with the same name and category: deleting one leaves the other, its players and the player they share", () => {
    const db = createTestDatabase();
    const same = { name: "Alevín A", category: "Alevín", defaultFormat: 6 };
    const first = createTeam(db, same).id;
    const second = createTeam(db, same).id;
    const juan = addPlayer(db, first, { name: "Juan", number: "7" });
    shareWith(db, second, juan);
    addPlayer(db, first, { name: "Luis", number: "8" });
    addPlayer(db, second, { name: "Ana", number: "9" });
    deleteTeam(db, first);
    expect(getTeam(db, first)).toBeUndefined();
    expect(getTeam(db, second)).toBeDefined();
    expect(listPlayers(db, second).map((p) => p.name)).toEqual(["Juan", "Ana"]);
    expect(playerNames(db)).toEqual(["Juan", "Ana"]);
  });
});
