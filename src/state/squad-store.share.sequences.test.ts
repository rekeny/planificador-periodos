// T007: shareTeam after several changes in a row, and after the app is opened again (RF-113,
// RF-130, E-072). The same store lives through the whole sequence: no test makes a new one to
// see a change. Expected texts are put together by hand.
import { sql } from "drizzle-orm";
import type { SharedTeam } from "@/domain/team-code";
import { createSquadStore } from "@/state/squad-store";
import { handBuiltText, player } from "../../tests/support/team-code-fixtures";
import {
  dumpOf,
  readBack,
  saveSharedTeam,
  shownText,
} from "../../tests/support/team-share-fixtures";
import { createTestDatabase } from "../../tests/support/test-database";

const ALEVIN: SharedTeam = {
  name: "Alevín A",
  category: "2014",
  defaultFormat: 6,
  players: [player("Ana", "8"), player("Juan", "7"), player("Luis", "00")],
};

function openAlevin() {
  const db = createTestDatabase();
  const id = saveSharedTeam(db, ALEVIN);
  const store = createSquadStore(db);
  store.getState().loadTeams();
  store.getState().openTeam(id);
  const idOfPlayer = (name: string): number =>
    store.getState().players.find((p) => p.name === name)?.id ?? 0;
  return { db, id, store, idOfPlayer };
}

describe("squad store, shareTeam after a sequence of changes", () => {
  it("RF-113 E-072: rename the team, change its default format, deactivate Ana, reactivate her and delete Luis: each next call shows the change, with the same store", () => {
    const { db, id, store, idOfPlayer } = openAlevin();
    const share = () => store.getState().shareTeam(id);

    store
      .getState()
      .updateTeam(id, { name: "Alevín B", category: "2014", defaultFormat: 6 });
    const renamed = { ...ALEVIN, name: "Alevín B" };
    expect(share()).toEqual({
      kind: "code",
      name: "Alevín B",
      text: handBuiltText(renamed),
    });

    store
      .getState()
      .updateTeam(id, { name: "Alevín B", category: "2014", defaultFormat: 8 });
    const eight = { ...renamed, defaultFormat: 8 as const };
    expect(readBack(share())).toEqual(eight);

    store.getState().setPlayerActive(idOfPlayer("Ana"), false);
    const withoutAna = {
      ...eight,
      players: [player("Ana", "8", false), ...eight.players.slice(1)],
    };
    expect(readBack(share())).toEqual(withoutAna);
    expect(shownText(share())).toBe(handBuiltText(withoutAna));

    store.getState().setPlayerActive(idOfPlayer("Ana"), true);
    expect(readBack(share())).toEqual(eight);

    db.run(sql`DELETE FROM players WHERE id = ${idOfPlayer("Luis")}`);
    const withoutLuis = { ...eight, players: eight.players.slice(0, 2) };
    expect(share()).toEqual({
      kind: "code",
      name: "Alevín B",
      text: handBuiltText(withoutLuis),
    });
  });

  it("RF-113 E-072: a change of the category, and then its removal, shows in the next call", () => {
    const { id, store } = openAlevin();
    store.getState().updateTeam(id, {
      name: "Alevín A",
      category: "Sub-12",
      defaultFormat: 6,
    });
    expect(readBack(store.getState().shareTeam(id)).category).toBe("Sub-12");
    store
      .getState()
      .updateTeam(id, { name: "Alevín A", category: null, defaultFormat: 6 });
    expect(readBack(store.getState().shareTeam(id)).category).toBeNull();
  });

  it("RF-113: two calls with no change in between give the same text, and a call between two changes does not alter the second text", () => {
    const { id, store, idOfPlayer } = openAlevin();
    const first = shownText(store.getState().shareTeam(id));
    expect(shownText(store.getState().shareTeam(id))).toBe(first);
    store.getState().setPlayerActive(idOfPlayer("Juan"), false);
    const changed = shownText(store.getState().shareTeam(id));
    expect(changed).not.toBe(first);
    store.getState().setPlayerActive(idOfPlayer("Juan"), true);
    expect(shownText(store.getState().shareTeam(id))).toBe(first);
  });
});

describe("squad store, shareTeam and the app opened again", () => {
  it("RF-113 RF-130: a new store on the same database gives the same view, and the code left nothing that a new process could read", () => {
    const { db, id, store } = openAlevin();
    const before = dumpOf(db);
    const shown = store.getState().shareTeam(id);
    expect(dumpOf(db)).toEqual(before);

    const reopened = createSquadStore(db);
    expect(reopened.getState().shareTeam(id)).toEqual(shown);
    reopened.getState().loadTeams();
    store.getState().loadTeams();
    expect(reopened.getState().teams).toEqual(store.getState().teams);
    expect(reopened.getState().status).toBe("closed");
    expect(dumpOf(db)).toEqual(before);
  });

  it("RF-113 RF-130: a store that never shared anything and one that shared the team 5 times publish the same state on the same database", () => {
    const { db, id, store } = openAlevin();
    for (let i = 0; i < 5; i += 1) store.getState().shareTeam(id);
    const other = createSquadStore(db);
    other.getState().loadTeams();
    other.getState().openTeam(id);
    const { teams, team, players, duplicateNumbers, status } = store.getState();
    expect({
      teams: other.getState().teams,
      team: other.getState().team,
      players: other.getState().players,
      duplicateNumbers: other.getState().duplicateNumbers,
      status: other.getState().status,
    }).toEqual({ teams, team, players, duplicateNumbers, status });
  });
});
