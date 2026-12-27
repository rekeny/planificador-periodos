// T008, S10, kept true by T009: the reads come from the memberships. Until T009 the old columns
// `players.team_id` and `players.is_active` could be made to lie, to show that no read looked at
// them; T009 drops them, so what is left to show is that they are gone and that every read and write
// still answers from the memberships (RF-131, RF-133). The file keeps its name for the history.
import { sql } from "drizzle-orm";
import {
  createPlayer,
  listPlayers,
  setPlayerActive,
  updatePlayer,
} from "@/data/player-repository";
import { countTeamContents } from "@/data/team-repository";
import { shareWith, twoTeams } from "../../tests/data/membership-fixtures";
import { membershipTriples } from "../../tests/data/membership-mirror";
import { counts } from "../../tests/data/schema-fixtures";
import { openWithTwoTeams } from "../../tests/data/team-delete-fixtures";

function columnsOfPlayers(db: ReturnType<typeof twoTeams>["db"]): string[] {
  return db
    .all<{ name: string }>(
      sql`select name from pragma_table_info('players') order by cid`,
    )
    .map((row) => row.name);
}

describe("repositories read the memberships, the only place of a player's team and state", () => {
  it("RF-131 RF-133: players has no team and no state, and listPlayers and countTeamContents answer from the memberships", () => {
    const { db, first, second } = openWithTwoTeams();
    expect(columnsOfPlayers(db)).toEqual(["id", "name", "number"]);
    expect(
      [first, second].map((t) =>
        listPlayers(db, t.teamId).map((p) => [p.id, p.teamId, p.isActive]),
      ),
    ).toEqual([
      [
        [first.playerIds[0], first.teamId, true],
        [first.playerIds[1], first.teamId, true],
        [first.playerIds[2], first.teamId, false],
      ],
      [
        [second.playerIds[0], second.teamId, true],
        [second.playerIds[1], second.teamId, true],
        [second.playerIds[2], second.teamId, false],
      ],
    ]);
    expect([first, second].map((t) => countTeamContents(db, t.teamId))).toEqual(
      [
        { players: 3, matches: 2 },
        { players: 3, matches: 2 },
      ],
    );
  });

  it("RF-131 RF-133: a shared player keeps both teams' states, each in its own membership", () => {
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

  it("RF-132 RF-133: updatePlayer and setPlayerActive go by the memberships: a team the player is not in changes nothing", () => {
    const { db, first, second } = openWithTwoTeams();
    const juan = first.playerIds[0] as number;
    expect(
      updatePlayer(db, second.teamId, juan, { name: "Otro", number: "99" }),
    ).toBeUndefined();
    expect(setPlayerActive(db, second.teamId, juan, false)).toBeUndefined();
    expect(
      updatePlayer(db, first.teamId, juan, { name: "Juan", number: "9" }),
    ).toEqual({
      id: juan,
      teamId: first.teamId,
      name: "Juan",
      number: "9",
      isActive: true,
    });
    expect(setPlayerActive(db, first.teamId, juan, false)).toEqual({
      id: juan,
      teamId: first.teamId,
      name: "Juan",
      number: "9",
      isActive: false,
    });
    expect(membershipTriples(db).filter((m) => m.player_id === juan)).toEqual([
      { team_id: first.teamId, player_id: juan, is_active: 0 },
    ]);
  });

  it("RF-131: a player row that no membership names is listed by no team and counted by none", () => {
    const { db, first, second } = openWithTwoTeams();
    const before = [first, second].map((t) => ({
      list: listPlayers(db, t.teamId),
      count: countTeamContents(db, t.teamId),
    }));
    db.run(sql`insert into players (name, number) values ('Huérfano', '1')`);
    expect(counts(db).players).toBe(7);
    expect(
      [first, second].map((t) => ({
        list: listPlayers(db, t.teamId),
        count: countTeamContents(db, t.teamId),
      })),
    ).toEqual(before);
  });
});
