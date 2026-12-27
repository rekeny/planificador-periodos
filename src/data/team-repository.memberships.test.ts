// T008 (RF-015): the numbers a team shows before it is deleted are the team's memberships and its
// matches. A player in two teams counts in each of them. The membership rows of a shared player are
// made with a raw insert (`shareWith`).
import { countTeamContents } from "@/data/team-repository";
import { shareWith } from "../../tests/data/membership-fixtures";
import { counts } from "../../tests/data/schema-fixtures";
import {
  openWithTwoTeams,
  rowsOfTeam,
} from "../../tests/data/team-delete-fixtures";

describe("team repository, counting the memberships of a team", () => {
  // S9
  it("RF-015: a team of players nobody shares counts the same numbers as before: its players, deactivated ones included, and its matches", () => {
    const { db, first, second } = openWithTwoTeams();
    expect(countTeamContents(db, first.teamId)).toEqual({
      players: 3,
      matches: 2,
    });
    expect(countTeamContents(db, second.teamId)).toEqual({
      players: 3,
      matches: 2,
    });
  });

  // S9
  it("RF-015 RF-131: a shared player counts in each of their teams, and a deactivated membership counts too", () => {
    const { db, first, second } = openWithTwoTeams();
    const [juan, , eva] = first.playerIds;
    shareWith(db, second.teamId, juan as number);
    expect(countTeamContents(db, first.teamId)).toEqual({
      players: 3,
      matches: 2,
    });
    expect(countTeamContents(db, second.teamId)).toEqual({
      players: 4,
      matches: 2,
    });
    shareWith(db, second.teamId, eva as number, false);
    expect(countTeamContents(db, second.teamId)).toEqual({
      players: 5,
      matches: 2,
    });
    expect(countTeamContents(db, first.teamId).players).toBe(3);
  });

  // S9
  it("RF-015: counting memberships only reads: no table changes, the memberships included", () => {
    const { db, first, second } = openWithTwoTeams();
    shareWith(db, second.teamId, first.playerIds[0] as number);
    const before = counts(db);
    const rows = rowsOfTeam(db, second.teamId);
    countTeamContents(db, second.teamId);
    expect(counts(db)).toEqual(before);
    expect(rowsOfTeam(db, second.teamId)).toEqual(rows);
    expect(rows.memberships).toHaveLength(4);
  });
});
