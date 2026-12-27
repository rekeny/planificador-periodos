// T008, S5 (RF-146, E-123): the code of a team carries each player's state in that team, and nothing
// about the other teams the player is in. The membership of the second team is a raw insert
// (`addMemberships` arrives in D2). The guard of T005 (tests/data/pre-004-team-codes.test.ts) stays
// green unchanged: it upgrades before it reads.
import { createPlayer } from "@/data/player-repository";
import { createTeam } from "@/data/team-repository";
import {
  setMembershipActive,
  shareWith,
} from "../../tests/data/membership-fixtures";
import { ALEVIN } from "../../tests/support/squad-fixtures";
import { readBack, shownText } from "../../tests/support/team-share-fixtures";
import { createTestDatabase } from "../../tests/support/test-database";
import { encodeTeamCode } from "@/domain/team-code";
import { readTeamShare } from "@/state/team-share";

const INFANTIL = {
  name: "Infantil B",
  category: null,
  defaultFormat: 6,
} as const;

/** «Alevín A» with Juan 7 and Ana 4; «Infantil B» with Luis 5 and Juan, who is in both. */
function twoTeamsSharingJuan() {
  const db = createTestDatabase();
  const alevin = createTeam(db, ALEVIN).id;
  const infantil = createTeam(db, INFANTIL).id;
  const juan = createPlayer(db, { teamId: alevin, name: "Juan", number: "7" });
  createPlayer(db, { teamId: alevin, name: "Ana", number: "4" });
  createPlayer(db, { teamId: infantil, name: "Luis", number: "5" });
  shareWith(db, infantil, juan.id);
  return { db, alevin, infantil, juan };
}

describe("the code of a team whose player is in another team", () => {
  it("RF-146 E-123: a player deactivated in «Alevín A» and active in «Infantil B» is deactivated in the code of «Alevín A» and active in the one of «Infantil B»", () => {
    const { db, alevin, infantil, juan } = twoTeamsSharingJuan();
    setMembershipActive(db, alevin, juan.id, false);
    expect(readBack(readTeamShare(db, alevin)).players).toEqual([
      { name: "Juan", number: "7", isActive: false },
      { name: "Ana", number: "4", isActive: true },
    ]);
    expect(readBack(readTeamShare(db, infantil)).players).toEqual([
      { name: "Juan", number: "7", isActive: true },
      { name: "Luis", number: "5", isActive: true },
    ]);
  });

  it("RF-146 E-123: the code of «Alevín A» is the text of its own two players and their states and nothing else, so nothing about «Infantil B» travels", () => {
    const { db, alevin, juan } = twoTeamsSharingJuan();
    setMembershipActive(db, alevin, juan.id, false);
    // Built by the pure domain from what the team holds, with no other team in sight.
    const expected = encodeTeamCode({
      name: ALEVIN.name,
      category: ALEVIN.category,
      defaultFormat: ALEVIN.defaultFormat,
      players: [
        { name: "Juan", number: "7", isActive: false },
        { name: "Ana", number: "4", isActive: true },
      ],
    });
    expect(expected.kind).toBe("code");
    expect(shownText(readTeamShare(db, alevin))).toBe(
      expected.kind === "code" ? expected.text : "",
    );
  });

  it("RF-146 E-123: deactivating the shared player in «Infantil B» changes the code of «Infantil B» only", () => {
    const { db, alevin, infantil, juan } = twoTeamsSharingJuan();
    setMembershipActive(db, infantil, juan.id, false);
    const state = (team: number) =>
      readBack(readTeamShare(db, team)).players.map((p) => p.isActive);
    expect(state(infantil)).toEqual([false, true]);
    expect(state(alevin)).toEqual([true, true]);
  });
});
