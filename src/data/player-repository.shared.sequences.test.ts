// T008: order and sequences of a player who is in several teams (RF-132, RF-133, RF-146, E-103,
// E-105, E-106, E-122). The membership rows of a shared player are made with a raw insert
// (`shareWith`): the repository function that adds them, `addMemberships`, arrives in D2.
import { createPlayer, listPlayers } from "@/data/player-repository";
import {
  activeTo,
  edit,
  listsOf,
  newTeam,
  shareWith,
  twoTeams,
} from "../../tests/data/membership-fixtures";
import { membershipTriples } from "../../tests/data/membership-mirror";

describe("player repository, order and separate players", () => {
  // S11
  it("RF-146: listPlayers orders by player ID, not by the order the memberships were written", () => {
    const { db, alevin, infantil } = twoTeams();
    const ids = ["Ana", "Bea", "Cris"].map(
      (name) => createPlayer(db, { teamId: alevin, name, number: "1" }).id,
    );
    for (const id of [...ids].reverse()) shareWith(db, infantil, id);
    expect(listPlayers(db, infantil).map((p) => p.id)).toEqual(ids);
  });

  // S11
  it("RF-146: a membership of the lowest ID added last still lists first", () => {
    const { db, alevin, infantil } = twoTeams();
    const juan = createPlayer(db, {
      teamId: alevin,
      name: "Juan",
      number: "7",
    });
    const luis = createPlayer(db, {
      teamId: infantil,
      name: "Luis",
      number: "5",
    });
    shareWith(db, infantil, juan.id);
    expect(listPlayers(db, infantil).map((p) => p.id)).toEqual([
      juan.id,
      luis.id,
    ]);
  });

  // S11
  it("RF-146 E-122: two separate Juan 7 in two teams are two players, each listed in their own team only", () => {
    const { db, alevin, infantil } = twoTeams();
    const first = createPlayer(db, {
      teamId: alevin,
      name: "Juan",
      number: "7",
    });
    const second = createPlayer(db, {
      teamId: infantil,
      name: "Juan",
      number: "7",
    });
    expect(first.id).not.toBe(second.id);
    expect(listPlayers(db, alevin)).toEqual([first]);
    expect(listPlayers(db, infantil)).toEqual([second]);
  });
});

describe("player repository, Juan in three teams", () => {
  // S12
  it("RF-132 RF-133 E-103 E-105 E-106: a rename from the third team is seen from the first two, and each team's state is its own at every step", () => {
    const { db, alevin, infantil } = twoTeams();
    const cadete = newTeam(db, "Cadete B");
    const teams = [alevin, infantil, cadete];
    const juan = createPlayer(db, {
      teamId: alevin,
      name: "Juan",
      number: "7",
    });
    shareWith(db, infantil, juan.id);
    shareWith(db, cadete, juan.id);
    expect(listsOf(db, teams)).toEqual([
      ["Juan 7 on"],
      ["Juan 7 on"],
      ["Juan 7 on"],
    ]);

    edit(db, cadete, juan.id, "Juan Pérez", "10");
    expect(listsOf(db, teams)).toEqual([
      ["Juan Pérez 10 on"],
      ["Juan Pérez 10 on"],
      ["Juan Pérez 10 on"],
    ]);

    activeTo(db, alevin, juan.id, false);
    expect(listsOf(db, teams)).toEqual([
      ["Juan Pérez 10 off"],
      ["Juan Pérez 10 on"],
      ["Juan Pérez 10 on"],
    ]);

    activeTo(db, infantil, juan.id, false);
    activeTo(db, cadete, juan.id, false);
    expect(listsOf(db, teams)).toEqual([
      ["Juan Pérez 10 off"],
      ["Juan Pérez 10 off"],
      ["Juan Pérez 10 off"],
    ]);

    activeTo(db, cadete, juan.id, true);
    expect(listsOf(db, teams)).toEqual([
      ["Juan Pérez 10 off"],
      ["Juan Pérez 10 off"],
      ["Juan Pérez 10 on"],
    ]);
    expect(membershipTriples(db).map((m) => m.is_active)).toEqual([0, 0, 1]);
  });
});
