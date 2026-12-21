// T012: what happens around one `importTeam`: the new team is a team like any other, the screens
// are told once, and nothing but the team survives a restart (RF-113, RF-124, RF-126, RF-130). Real
// in-memory database, real domain, nothing mocked.
import { listPlayers } from "@/data/player-repository";
import { encodeTeamCode } from "@/domain/team-code";
import { createSquadStore } from "@/state/squad-store";
import type { ImportResult } from "@/state/squad-team-import";
import { newSquad, teamNames } from "../../tests/support/squad-fixtures";
import {
  ALEVIN,
  textOf,
  USUAL_TEAM,
} from "../../tests/support/team-code-fixtures";
import {
  saveSharedTeam,
  shownText,
} from "../../tests/support/team-share-fixtures";

function savedId(result: ImportResult): number {
  if (result.kind !== "saved") throw new Error(`not saved: ${result.kind}`);
  return result.teamId;
}

/** A device that already has «Cadete B» with two players, its list loaded. */
function device() {
  const { db, store } = newSquad();
  const otherId = saveSharedTeam(db, { ...ALEVIN, name: "Cadete B" });
  store.getState().loadTeams();
  return { db, store, otherId };
}

describe("squad store, after importTeam", () => {
  it("RF-113 RF-124 RF-126: showing the code of the new team gives the text of the team received", () => {
    const { store } = device();
    const teamId = savedId(
      store.getState().importTeam(USUAL_TEAM, USUAL_TEAM.name),
    );
    expect(shownText(store.getState().shareTeam(teamId))).toBe(
      textOf(encodeTeamCode(USUAL_TEAM)),
    );
  });

  it("RF-126: renaming the new team sorts the list again, and deleting it removes only its own players", () => {
    const { db, store, otherId } = device();
    const teamId = savedId(
      store.getState().importTeam(USUAL_TEAM, USUAL_TEAM.name),
    );
    store.getState().updateTeam(teamId, {
      name: "Zorros",
      category: "2014",
      defaultFormat: 6,
    });
    expect(teamNames(store)).toEqual(["Cadete B", "Zorros"]);

    expect(store.getState().deleteTeam(teamId)).toEqual({ kind: "saved" });
    expect(teamNames(store)).toEqual(["Cadete B"]);
    expect(listPlayers(db, teamId)).toEqual([]);
    expect(listPlayers(db, otherId)).toHaveLength(2);
  });

  it("RF-126: one import tells the screens once, not once per player, and changes only the list of teams", () => {
    const { store } = device();
    const before = store.getState();
    const listener = jest.fn();
    store.subscribe(listener);
    store.getState().importTeam(USUAL_TEAM, USUAL_TEAM.name);
    expect(listener).toHaveBeenCalledTimes(1);
    const after = store.getState();
    const changed = (Object.keys(after) as (keyof typeof after)[]).filter(
      (key) => after[key] !== before[key],
    );
    expect(changed).toEqual(["teams"]);
  });

  it("RF-126 RF-130: a new store on the same database has the imported team and no failure message, which is never saved", () => {
    const { db, store } = device();
    store.getState().importTeam(USUAL_TEAM, USUAL_TEAM.name);
    store.getState().markImportFailure("saveFailed");

    const later = createSquadStore(db);
    later.getState().loadTeams();
    expect(teamNames(later)).toEqual(["Alevín A", "Cadete B"]);
    expect(later.getState().importFailure).toBeNull();
  });
});
