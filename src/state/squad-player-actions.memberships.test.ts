// T008, S6 and the state side of S10: the squad store passes the open team's ID to `updatePlayer`
// and `setPlayerActive`, so a player who is in two teams changes in the team that is open and in
// that one only (RF-131, RF-132, RF-133). The tests of specs 001–003 are of one team, so they pass
// whichever team's ID the action sends. The membership of the second team is a raw insert
// (`addMemberships` arrives in D2); Juan is created in «Alevín A», so `players.team_id` names it
// and a store open on «Infantil B» can only see him through his membership.
import { createPlayer, listPlayers } from "@/data/player-repository";
import { createTeam } from "@/data/team-repository";
import { createSquadStore } from "@/state/squad-store";
import {
  poisonOldColumns,
  shareWith,
} from "../../tests/data/membership-fixtures";
import { membershipTriples } from "../../tests/data/membership-mirror";
import { ALEVIN, CADETE, newSquad } from "../../tests/support/squad-fixtures";

/** «Alevín A» and «Infantil B», each open in its own store on one database, with Juan 7 in both. */
function twoOpenStores() {
  const { db, store: inAlevin } = newSquad();
  const alevin = createTeam(db, ALEVIN).id;
  const infantil = createTeam(db, { ...CADETE, name: "Infantil B" }).id;
  const juan = createPlayer(db, { teamId: alevin, name: "Juan", number: "7" });
  shareWith(db, infantil, juan.id);
  const inInfantil = createSquadStore(db);
  inAlevin.getState().openTeam(alevin);
  inInfantil.getState().openTeam(infantil);
  return { db, alevin, infantil, juan, inAlevin, inInfantil };
}

/** What a new store opened on the team shows for the player. */
function seenFrom(
  db: ReturnType<typeof newSquad>["db"],
  team: number,
  id: number,
) {
  const store = createSquadStore(db);
  store.getState().openTeam(team);
  return store.getState().players.find((p) => p.id === id);
}

describe("squad store, a player who is in two teams", () => {
  it("RF-131: openTeam lists the shared player in both teams, with the team's own ID", () => {
    const { alevin, infantil, juan, inAlevin, inInfantil } = twoOpenStores();
    expect(inAlevin.getState().players).toEqual([{ ...juan, teamId: alevin }]);
    expect(inInfantil.getState().players).toEqual([
      { ...juan, teamId: infantil },
    ]);
  });

  it.each(["alevin", "infantil"] as const)(
    "RF-133: setPlayerActive from the store open on %s deactivates the player in that team only",
    (which) => {
      const at = twoOpenStores();
      const store = which === "alevin" ? at.inAlevin : at.inInfantil;
      const off = which === "alevin" ? at.alevin : at.infantil;
      const on = which === "alevin" ? at.infantil : at.alevin;
      expect(store.getState().setPlayerActive(at.juan.id, false)).toEqual({
        kind: "saved",
      });
      expect(store.getState().players.map((p) => p.isActive)).toEqual([false]);
      expect(seenFrom(at.db, off, at.juan.id)?.isActive).toBe(false);
      expect(seenFrom(at.db, on, at.juan.id)?.isActive).toBe(true);
      expect(membershipTriples(at.db)).toEqual(
        [at.alevin, at.infantil].map((team) => ({
          team_id: team,
          player_id: at.juan.id,
          is_active: team === off ? 0 : 1,
        })),
      );
      expect(listPlayers(at.db, on)[0]?.isActive).toBe(true);
    },
  );

  it("RF-132: a name edit made from «Infantil B» is seen by a new store on «Alevín A»", () => {
    const { db, alevin, infantil, juan, inInfantil } = twoOpenStores();
    expect(
      inInfantil
        .getState()
        .updatePlayer(juan.id, { name: "Juan Pérez", number: "10" }),
    ).toEqual({ kind: "saved" });
    expect(inInfantil.getState().players).toEqual([
      { ...juan, teamId: infantil, name: "Juan Pérez", number: "10" },
    ]);
    expect(seenFrom(db, alevin, juan.id)).toEqual({
      ...juan,
      teamId: alevin,
      name: "Juan Pérez",
      number: "10",
    });
  });

  it("RF-132 RF-133: a deactivated player edited from the team where they are deactivated stays deactivated there and active in the other", () => {
    const { db, alevin, infantil, juan, inInfantil } = twoOpenStores();
    inInfantil.getState().setPlayerActive(juan.id, false);
    inInfantil.getState().updatePlayer(juan.id, { name: "Juan", number: "9" });
    expect(inInfantil.getState().players).toEqual([
      { ...juan, teamId: infantil, number: "9", isActive: false },
    ]);
    expect(seenFrom(db, alevin, juan.id)).toEqual({
      ...juan,
      teamId: alevin,
      number: "9",
    });
  });

  it("RF-131 RF-133 (the reads moved): with the old columns made to lie, openTeam and teamContents still give the memberships' team and state", () => {
    const { db, alevin, infantil, juan } = twoOpenStores();
    const luis = createPlayer(db, {
      teamId: infantil,
      name: "Luis",
      number: "5",
    });
    shareWith(db, alevin, luis.id, false);
    const look = () =>
      [alevin, infantil].map((team) => ({
        juan: seenFrom(db, team, juan.id),
        luis: seenFrom(db, team, luis.id),
        contents: createSquadStore(db).getState().teamContents(team),
      }));
    const before = look();
    poisonOldColumns(db, alevin, infantil);
    expect(look()).toEqual(before);
    expect(look()).toEqual([
      {
        juan: { ...juan, teamId: alevin },
        luis: { ...luis, teamId: alevin, isActive: false },
        contents: { players: 2, matches: 0 },
      },
      {
        juan: { ...juan, teamId: infantil },
        luis: { ...luis, teamId: infantil },
        contents: { players: 2, matches: 0 },
      },
    ]);
  });
});
