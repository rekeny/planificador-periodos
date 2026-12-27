// T008: a team's players and their state come from the memberships, so a player who is in two teams
// is one player with two states (RF-131, RF-132, RF-133, RF-146, E-103, E-105, E-106, E-122).
// The membership rows of a shared player are made with a raw insert (`shareWith`): the repository
// function that adds them, `addMemberships`, arrives in D2. The old columns of `players` are
// tested in memberships-read.poisoned.test.ts.
import { sql } from "drizzle-orm";
import { createPlayer, listPlayers } from "@/data/player-repository";
import {
  activeTo,
  edit,
  listsOf,
  setMembershipActive,
  shareWith,
  twoTeams,
} from "../../tests/data/membership-fixtures";
import { membershipTriples } from "../../tests/data/membership-mirror";
import { dumpOf } from "../../tests/support/team-share-fixtures";

/** Juan 7 created in «Alevín A» and also in «Infantil B», active in both. */
function sharedJuan() {
  const at = twoTeams();
  const juan = createPlayer(at.db, {
    teamId: at.alevin,
    name: "Juan",
    number: "7",
  });
  shareWith(at.db, at.infantil, juan.id);
  return { ...at, juan };
}

describe("player repository, a player in two teams", () => {
  // S1
  it("RF-131 RF-132: listPlayers of both teams gives the same ID, name and number, each with the team asked", () => {
    const { db, alevin, infantil, juan } = sharedJuan();
    expect(listPlayers(db, alevin)).toEqual([{ ...juan, teamId: alevin }]);
    expect(listPlayers(db, infantil)).toEqual([{ ...juan, teamId: infantil }]);
  });

  // S1
  it("RF-131 RF-133: a player added to the other team already deactivated is listed there as deactivated and active in the first", () => {
    const { db, alevin, infantil } = twoTeams();
    const juan = createPlayer(db, {
      teamId: alevin,
      name: "Juan",
      number: "7",
    });
    shareWith(db, infantil, juan.id, false);
    expect(listPlayers(db, alevin)).toEqual([juan]);
    expect(listPlayers(db, infantil)).toEqual([
      { ...juan, teamId: infantil, isActive: false },
    ]);
  });

  // S2
  it.each(["alevin", "infantil"] as const)(
    "RF-133: a membership set inactive in %s, with the player row untouched, shows the player deactivated there and active in the other team",
    (which) => {
      const { db, alevin, infantil, juan } = sharedJuan();
      const off = which === "alevin" ? alevin : infantil;
      const on = which === "alevin" ? infantil : alevin;
      const row = db.all(sql`select * from players where id = ${juan.id}`);
      setMembershipActive(db, off, juan.id, false);
      expect(db.all(sql`select * from players where id = ${juan.id}`)).toEqual(
        row,
      );
      expect(listPlayers(db, off)).toEqual([
        { ...juan, teamId: off, isActive: false },
      ]);
      expect(listPlayers(db, on)).toEqual([
        { ...juan, teamId: on, isActive: true },
      ]);
    },
  );

  // S3
  it("RF-132: updatePlayer from one team edits the shared player, the other team lists the new name and number, and the record is the player as the team asked sees them", () => {
    const { db, alevin, infantil, juan } = sharedJuan();
    setMembershipActive(db, infantil, juan.id, false);
    expect(edit(db, infantil, juan.id, "Juan Pérez", "10")).toEqual({
      id: juan.id,
      teamId: infantil,
      name: "Juan Pérez",
      number: "10",
      isActive: false,
    });
    expect(listPlayers(db, alevin)).toEqual([
      { ...juan, name: "Juan Pérez", number: "10" },
    ]);
    expect(listPlayers(db, infantil)).toEqual([
      {
        ...juan,
        teamId: infantil,
        name: "Juan Pérez",
        number: "10",
        isActive: false,
      },
    ]);
  });

  // S4
  it.each(["alevin", "infantil"] as const)(
    "RF-133: setPlayerActive from %s changes that team's membership only, returns the player as that team sees them and leaves the other team's player active",
    (which) => {
      const { db, alevin, infantil, juan } = sharedJuan();
      const off = which === "alevin" ? alevin : infantil;
      const on = which === "alevin" ? infantil : alevin;
      expect(activeTo(db, off, juan.id, false)).toEqual({
        ...juan,
        teamId: off,
        isActive: false,
      });
      expect(membershipTriples(db)).toEqual(
        [alevin, infantil].map((team) => ({
          team_id: team,
          player_id: juan.id,
          is_active: team === off ? 0 : 1,
        })),
      );
      expect(listPlayers(db, on)).toEqual([{ ...juan, teamId: on }]);
      expect(activeTo(db, off, juan.id, true)).toEqual({
        ...juan,
        teamId: off,
      });
      expect(listsOf(db, [alevin, infantil])).toEqual([
        ["Juan 7 on"],
        ["Juan 7 on"],
      ]);
    },
  );
});

describe("player repository, the edges of a team's list", () => {
  // S7
  it("RF-131: a team with no memberships lists none, and so do an unknown team, 0 and -1", () => {
    const { db, alevin, infantil } = twoTeams();
    createPlayer(db, { teamId: alevin, name: "Juan", number: "7" });
    expect(listPlayers(db, infantil)).toEqual([]);
    for (const team of [infantil + 100, 0, -1]) {
      expect(listPlayers(db, team)).toEqual([]);
    }
  });

  // S7
  it("RF-131: a team all of whose players are also in another team lists them all, in ID order", () => {
    const { db, alevin, infantil } = twoTeams();
    const ana = createPlayer(db, { teamId: alevin, name: "Ana", number: "4" });
    const luis = createPlayer(db, {
      teamId: alevin,
      name: "Luis",
      number: "5",
    });
    shareWith(db, infantil, luis.id);
    shareWith(db, infantil, ana.id);
    expect(listPlayers(db, infantil)).toEqual([
      { ...ana, teamId: infantil },
      { ...luis, teamId: infantil },
    ]);
    expect(listPlayers(db, alevin)).toEqual([ana, luis]);
  });

  // S8
  it.each(["updatePlayer", "setPlayerActive"] as const)(
    "RF-132 RF-133: %s through a team the player is not in changes nothing and returns undefined, as do an unknown player and an unknown team",
    (name) => {
      const { db, alevin, infantil } = twoTeams();
      const juan = createPlayer(db, {
        teamId: alevin,
        name: "Juan",
        number: "7",
      });
      const ana = createPlayer(db, {
        teamId: infantil,
        name: "Ana",
        number: "4",
      });
      const write = (team: number, id: number) =>
        name === "updatePlayer"
          ? edit(db, team, id, "Otro", "99")
          : activeTo(db, team, id, false);
      const before = dumpOf(db);
      expect(write(alevin, ana.id)).toBeUndefined();
      expect(write(infantil, juan.id)).toBeUndefined();
      expect(write(alevin, juan.id + 100)).toBeUndefined();
      expect(write(infantil + 100, juan.id)).toBeUndefined();
      expect(write(0, juan.id)).toBeUndefined();
      expect(dumpOf(db)).toEqual(before);
    },
  );
});
