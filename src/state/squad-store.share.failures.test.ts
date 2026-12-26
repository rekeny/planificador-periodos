// T007: showing a code writes nothing (RF-113, rule 2 of tasks.md) and a failing read is notFound.
// The writes are watched with spies that let the real repository functions through; the failures
// are real SQLite tables renamed, as in the other squad store failure tests; nothing is mocked.
import { createPlayer } from "@/data/player-repository";
import { createSquadStore } from "@/state/squad-store";
import { seedTeam } from "../../tests/data/team-delete-fixtures";
import { breakReads } from "../../tests/support/squad-fixtures";
import {
  handBuiltText,
  player,
  worstTeam,
} from "../../tests/support/team-code-fixtures";
import {
  dumpOf,
  mendReads,
  readBack,
  saveSharedTeam,
  spyOnConsole,
  spyOnRepositoryWrites,
} from "../../tests/support/team-share-fixtures";
import { createTestDatabase } from "../../tests/support/test-database";

afterEach(() => {
  jest.restoreAllMocks();
});

/** Two teams with players, matches, call-ups and marks; the first is open in the store. */
function deviceWithTwoTeams() {
  const db = createTestDatabase();
  const first = seedTeam(db, "Alevín A");
  const second = seedTeam(db, "Cadete B");
  const store = createSquadStore(db);
  store.getState().loadTeams();
  store.getState().openTeam(first.teamId);
  return { db, store, first, second };
}

describe("squad store, showing a code writes nothing", () => {
  it("RF-113: the spies watch every write function of every repository", () => {
    const { watched } = spyOnRepositoryWrites();
    for (const name of [
      "team-repository.ts:createTeam",
      "team-repository.ts:updateTeam",
      "team-repository.ts:deleteTeam",
      "player-repository.ts:createPlayer",
      "player-repository.ts:updatePlayer",
      "player-repository.ts:setPlayerActive",
      "match-repository.ts:createMatch",
      "match-repository.ts:updateMatchDetails",
      "match-repository.ts:deleteMatch",
      "match-repository.ts:changeMatchFormat",
      "call-up-repository.ts:addToCallUp",
      "call-up-repository.ts:removeFromCallUp",
      "call-up-repository.ts:createPlayerInMatch",
      "grid-repository.ts:saveCellChanges",
      "grid-repository.ts:addOvertime",
      "grid-repository.ts:removeLastOvertime",
    ]) {
      expect(watched).toContain(name);
    }
    expect(watched.some((name) => name.includes(":listTeams"))).toBe(false);
  });

  it("RF-113: a real write through the store is seen by the spies and by the dump, so a silent shareTeam is a real result", () => {
    const { db, store } = deviceWithTwoTeams();
    const spies = spyOnRepositoryWrites();
    const before = dumpOf(db);
    store.getState().addPlayer({ name: "Bea", number: "12" });
    expect(spies.calls()).toEqual(["player-repository.ts:createPlayer"]);
    expect(dumpOf(db)).not.toEqual(before);
  });

  it("RF-113: showing the code of the open team, of the other team, of a team that is not there and of a team too large calls no write, changes no table and does not touch the store's state", () => {
    const { db, store, first, second } = deviceWithTwoTeams();
    const big = saveSharedTeam(db, worstTeam(24));
    store.getState().loadTeams();
    const spies = spyOnRepositoryWrites();
    const logged = spyOnConsole();
    const dump = dumpOf(db);
    const state = store.getState();
    const copy = { ...state };

    expect(store.getState().shareTeam(first.teamId).kind).toBe("code");
    expect(store.getState().shareTeam(second.teamId).kind).toBe("code");
    expect(store.getState().shareTeam(big).kind).toBe("tooLarge");
    expect(store.getState().shareTeam(98765).kind).toBe("notFound");
    expect(store.getState().shareTeam(first.teamId).kind).toBe("code");

    expect(spies.calls()).toEqual([]);
    expect(dumpOf(db)).toEqual(dump);
    expect(store.getState()).toBe(state);
    expect(store.getState()).toEqual(copy);
    expect(logged()).toBe(0);
  });

  it("RF-113: showing a code does not change the open team, its players or the list of teams that a screen is showing", () => {
    const { store, first } = deviceWithTwoTeams();
    const { teams, team, players, duplicateNumbers, status } = store.getState();
    store.getState().shareTeam(first.teamId);
    store.getState().shareTeam(first.teamId + 1);
    const after = store.getState();
    expect(after.teams).toBe(teams);
    expect(after.team).toBe(team);
    expect(after.players).toBe(players);
    expect(after.duplicateNumbers).toBe(duplicateNumbers);
    expect(after.status).toBe(status);
  });
});

describe("squad store, shareTeam when a read fails", () => {
  const TEAM = {
    name: "Alevín A",
    category: "2014",
    defaultFormat: 6 as const,
    players: [player("Juan", "7"), player("Luis", "00", false)],
  };

  it.each(["teams", "players"] as const)(
    "RF-113: when the read of %s throws, shareTeam answers notFound, logs nothing and does not change the state, and the next call, with the read working again, is a code",
    (table) => {
      const db = createTestDatabase();
      const id = saveSharedTeam(db, TEAM);
      const store = createSquadStore(db);
      store.getState().loadTeams();
      store.getState().openTeam(id);
      const spies = spyOnRepositoryWrites();
      const logged = spyOnConsole();
      const state = store.getState();
      const copy = { ...state };

      breakReads(db, table);
      expect(store.getState().shareTeam(id)).toEqual({ kind: "notFound" });
      expect(store.getState().shareTeam(id)).toEqual({ kind: "notFound" });
      expect(logged()).toBe(0);
      expect(store.getState()).toBe(state);
      expect(store.getState()).toEqual(copy);

      mendReads(db, table);
      const view = store.getState().shareTeam(id);
      expect(view).toEqual({
        kind: "code",
        name: "Alevín A",
        text: handBuiltText(TEAM),
      });
      expect(readBack(view)).toEqual(TEAM);
      expect(spies.calls()).toEqual([]);
    },
  );

  it("RF-113: a read of the players that fails never gives a code with the players left out", () => {
    const db = createTestDatabase();
    const id = saveSharedTeam(db, TEAM);
    const store = createSquadStore(db);
    breakReads(db, "players");
    expect(store.getState().shareTeam(id).kind).toBe("notFound");
    mendReads(db, "players");
    createPlayer(db, { teamId: id, name: "Bea", number: "12" });
    expect(readBack(store.getState().shareTeam(id)).players).toHaveLength(3);
  });

  it("RF-113: the failures of the two reads in a row, getTeam and then listPlayers, leave the data as they were", () => {
    const db = createTestDatabase();
    const id = saveSharedTeam(db, TEAM);
    const store = createSquadStore(db);
    const dump = dumpOf(db);
    breakReads(db, "teams");
    store.getState().shareTeam(id);
    mendReads(db, "teams");
    breakReads(db, "players");
    store.getState().shareTeam(id);
    mendReads(db, "players");
    expect(dumpOf(db)).toEqual(dump);
  });
});
