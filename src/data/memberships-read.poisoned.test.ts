// T008, S10: the reads moved. `players.team_id` and `players.is_active` still exist until T009, so
// a read that still looked at them would pass every other test. Here they are made to lie: each
// player's `team_id` moves to the other team and their `is_active` flips, with the memberships
// untouched, and every read and write must still answer from the memberships (RF-131, RF-133).
import { sql } from "drizzle-orm";
import {
  createPlayer,
  listPlayers,
  setPlayerActive,
  updatePlayer,
} from "@/data/player-repository";
import { countTeamContents } from "@/data/team-repository";
import {
  poisonOldColumns,
  shareWith,
  twoTeams,
} from "../../tests/data/membership-fixtures";
import { membershipTriples } from "../../tests/data/membership-mirror";
import { counts } from "../../tests/data/schema-fixtures";
import { openWithTwoTeams } from "../../tests/data/team-delete-fixtures";

describe("repositories read the memberships and not the old columns of players", () => {
  it("RF-131 RF-133: listPlayers and countTeamContents give the same answers after the old columns are made to lie", () => {
    const { db, first, second } = openWithTwoTeams();
    const ids = [first, second].map((t) => t.teamId);
    const listed = ids.map((team) => listPlayers(db, team));
    const counted = ids.map((team) => countTeamContents(db, team));
    expect(listed[0]?.map((p) => p.isActive)).toEqual([true, true, false]);
    poisonOldColumns(db, first.teamId, second.teamId);
    expect(
      db.all(
        sql`select team_id, is_active from players where id = ${first.playerIds[0]}`,
      ),
    ).toEqual([{ team_id: second.teamId, is_active: 0 }]);
    expect(ids.map((team) => listPlayers(db, team))).toEqual(listed);
    expect(ids.map((team) => countTeamContents(db, team))).toEqual(counted);
  });

  it("RF-131 RF-133: a shared player keeps both teams' states when players.is_active says the opposite", () => {
    const { db, alevin, infantil } = twoTeams();
    const juan = createPlayer(db, {
      teamId: alevin,
      name: "Juan",
      number: "7",
    });
    shareWith(db, infantil, juan.id, false);
    poisonOldColumns(db, alevin, infantil);
    expect(listPlayers(db, alevin)).toEqual([juan]);
    expect(listPlayers(db, infantil)).toEqual([
      { ...juan, teamId: infantil, isActive: false },
    ]);
  });

  it("RF-132 RF-133: updatePlayer and setPlayerActive go by the memberships too: the team the old column names is not a team the player is in", () => {
    const { db, first, second } = openWithTwoTeams();
    const juan = first.playerIds[0] as number;
    poisonOldColumns(db, first.teamId, second.teamId);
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
    db.run(
      sql`insert into players (team_id, name, number, is_active) values (${first.teamId}, 'Huérfano', '1', 1)`,
    );
    expect(counts(db).players).toBe(7);
    expect(
      [first, second].map((t) => ({
        list: listPlayers(db, t.teamId),
        count: countTeamContents(db, t.teamId),
      })),
    ).toEqual(before);
  });
});
