// T007: every write of a player also writes their membership (RF-131, RF-133, RF-140). Since T009
// the memberships are the only place of a player's team and state; `expectMirror` asks that every
// player row has its one membership after each write. Sequences and failures are in
// player-repository.memberships.failures.test.ts.
import { sql } from "drizzle-orm";
import { createPlayer } from "@/data/player-repository";
import {
  expectMirror,
  membershipTriples,
} from "../../tests/data/membership-mirror";
import { activeTo, edit, twoTeams } from "../../tests/data/membership-fixtures";

describe("player repository, a player is written with their membership", () => {
  // S1
  it("RF-131 RF-140: createPlayer returns the record and writes one player and one membership, with the team and active", () => {
    const { db, alevin } = twoTeams();
    const juan = createPlayer(db, {
      teamId: alevin,
      name: "Juan",
      number: "7",
    });
    expect(juan).toEqual({
      id: expect.any(Number),
      teamId: alevin,
      name: "Juan",
      number: "7",
      isActive: true,
    });
    expect(membershipTriples(db)).toEqual([
      { team_id: alevin, player_id: juan.id, is_active: 1 },
    ]);
    expectMirror(db, 1);
  });

  // S4
  it("RF-133: setPlayerActive false and then true changes the membership's state and returns the record in that state", () => {
    const { db, alevin } = twoTeams();
    const juan = createPlayer(db, {
      teamId: alevin,
      name: "Juan",
      number: "7",
    });
    expect(activeTo(db, alevin, juan.id, false)).toEqual({
      ...juan,
      isActive: false,
    });
    expect(membershipTriples(db)).toEqual([
      { team_id: alevin, player_id: juan.id, is_active: 0 },
    ]);
    expectMirror(db, 1);
    expect(activeTo(db, alevin, juan.id, true)).toEqual(juan);
    expect(membershipTriples(db)).toEqual([
      { team_id: alevin, player_id: juan.id, is_active: 1 },
    ]);
    expectMirror(db, 1);
  });

  // S5
  it("RF-132: updatePlayer changes the name and number and nothing in memberships, and each player still has their membership", () => {
    const { db, alevin, infantil } = twoTeams();
    const juan = createPlayer(db, {
      teamId: alevin,
      name: "Juan",
      number: "7",
    });
    createPlayer(db, { teamId: infantil, name: "Ana", number: "4" });
    activeTo(db, alevin, juan.id, false);
    const before = membershipTriples(db);
    expect(before).toHaveLength(2);
    expect(edit(db, alevin, juan.id, "Juan Pérez", "10")).toEqual({
      ...juan,
      name: "Juan Pérez",
      number: "10",
      isActive: false,
    });
    expect(membershipTriples(db)).toEqual(before);
    expectMirror(db, 2);
  });

  // S6
  it("RF-131: a team with no player gets its first membership through createPlayer, and each team keeps its own", () => {
    const { db, alevin, infantil } = twoTeams();
    expect(membershipTriples(db)).toEqual([]);
    const ana = createPlayer(db, {
      teamId: infantil,
      name: "Ana",
      number: "4",
    });
    expect(membershipTriples(db)).toEqual([
      { team_id: infantil, player_id: ana.id, is_active: 1 },
    ]);
    const luis = createPlayer(db, {
      teamId: alevin,
      name: "Luis",
      number: "5",
    });
    expect(membershipTriples(db)).toEqual([
      { team_id: infantil, player_id: ana.id, is_active: 1 },
      { team_id: alevin, player_id: luis.id, is_active: 1 },
    ]);
  });
});

describe("player repository, memberships outside the rules and odd data", () => {
  // S7
  it("RF-140 E-117: a Juan 7 created in another team is a new player with a new ID and one membership; no row is joined to another", () => {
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
    expect(second.id).not.toBe(first.id);
    expect(
      db.all<{ n: number }>(
        sql`select count(*) as n from players where name = 'Juan' and number = '7'`,
      ),
    ).toEqual([{ n: 2 }]);
    expect(membershipTriples(db)).toEqual([
      { team_id: alevin, player_id: first.id, is_active: 1 },
      { team_id: infantil, player_id: second.id, is_active: 1 },
    ]);
    expectMirror(db, 2);
  });

  // S8
  it("RF-017 RF-134: two players of one team with the same number get two memberships, and nothing refuses the second", () => {
    const { db, alevin } = twoTeams();
    const luis = createPlayer(db, {
      teamId: alevin,
      name: "Luis",
      number: "7",
    });
    const ana = createPlayer(db, { teamId: alevin, name: "Ana", number: "7" });
    expect(membershipTriples(db).map((m) => m.player_id)).toEqual([
      luis.id,
      ana.id,
    ]);
    expectMirror(db, 2);
  });

  // S10
  it.each([
    "Álvaro Ñ",
    "D'Angelo",
    "Leo 🏀",
    'dice "hola"',
    "x'); DROP TABLE memberships; --",
  ])(
    "RF-140: the name %j and the numbers 0 and 00 are stored as given in players; a membership holds no text",
    (name) => {
      const { db, alevin } = twoTeams();
      const zero = createPlayer(db, { teamId: alevin, name, number: "0" });
      const double = createPlayer(db, { teamId: alevin, name, number: "00" });
      expect(db.all(sql`select name, number from players order by id`)).toEqual(
        [
          { name, number: "0" },
          { name, number: "00" },
        ],
      );
      expect(
        db.all<{ name: string }>(
          sql`select name from pragma_table_info('memberships')`,
        ),
      ).toEqual([
        { name: "team_id" },
        { name: "player_id" },
        { name: "is_active" },
      ]);
      expect(
        membershipTriples(db).map(
          (m) => typeof m.player_id + typeof m.is_active,
        ),
      ).toEqual(["numbernumber", "numbernumber"]);
      expect(membershipTriples(db).map((m) => m.player_id)).toEqual([
        zero.id,
        double.id,
      ]);
    },
  );
});
