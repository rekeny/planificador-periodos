// T011: a received team and all its players saved in one call (RF-124, RF-126), on a migrated
// in-memory database. The repository saves what it is given: the name, and the number in brackets
// when it is in use, are the state layer's decision. Failures are in the `.failures` file.
import {
  createPlayer,
  listPlayers,
  updatePlayer,
} from "@/data/player-repository";
import { memberships, players } from "@/data/schema";
import {
  createTeamWithPlayers,
  type ImportedTeamValues,
} from "@/data/team-import-repository";
import { deleteTeam, getTeam, listTeams } from "@/data/team-repository";
import { comparePlayers } from "@/domain/player-order";
import type { SharedPlayer } from "@/domain/team-code";
import { counts, userTables } from "../../tests/data/schema-fixtures";
import {
  openWithTwoTeams,
  rowsOfTeam,
} from "../../tests/data/team-delete-fixtures";
import { createTestDatabase } from "../../tests/support/test-database";

const player = (
  name: string,
  number: string,
  isActive = true,
): SharedPlayer => ({ name, number, isActive });

/** E-067: ten active players and Luis, number 00, deactivated; not in the order of RF-016. */
const ALEVIN: ImportedTeamValues = {
  name: "Alevín A",
  category: "2014",
  defaultFormat: 6,
  players: [
    player("Marta", "12"),
    player("Juan", "7"),
    player("Luis", "00", false),
    player("Ana", "4"),
    player("Eva", "5"),
    player("Hugo", "6"),
    player("Sara", "8"),
    player("Pablo", "9"),
    player("Lucía", "10"),
    player("Iker", "11"),
    player("Noa", "0"),
  ],
};

const inOrder = (list: readonly SharedPlayer[]): SharedPlayer[] =>
  [...list].sort(comparePlayers);

/** The saved players of one team, without their IDs, sorted as RF-016 says. */
function savedPlayers(
  db: ReturnType<typeof createTestDatabase>,
  teamId: number,
): SharedPlayer[] {
  return inOrder(
    listPlayers(db, teamId).map(({ name, number, isActive }) => ({
      name,
      number,
      isActive,
    })),
  );
}

describe("team import repository, a received team", () => {
  it("RF-124 RF-126 E-067: saves one team with its 11 players as given and returns the team row", () => {
    const db = createTestDatabase();
    const team = createTeamWithPlayers(db, ALEVIN);
    expect(team).toEqual({
      id: expect.any(Number),
      name: "Alevín A",
      category: "2014",
      defaultFormat: 6,
    });
    expect(listTeams(db)).toEqual([team]);
    expect(savedPlayers(db, team.id)).toEqual(inOrder(ALEVIN.players));
    const playerRows = db.select().from(players).orderBy(players.id).all();
    const links = db
      .select()
      .from(memberships)
      .orderBy(memberships.playerId)
      .all();
    expect(links.map((row) => row.teamId)).toEqual(Array(11).fill(team.id));
    expect(links.map((row) => row.playerId)).toEqual(
      playerRows.map((row) => row.id),
    );
    expect(counts(db)).toEqual({
      teams: 1,
      players: 11,
      matches: 0,
      call_up_entries: 0,
      marks: 0,
    });
  });

  it("RF-124 E-073: deactivated players stay deactivated and the active one stays active", () => {
    const db = createTestDatabase();
    const { id } = createTeamWithPlayers(db, {
      ...ALEVIN,
      players: [
        player("Juan", "7"),
        player("Ana", "7", false),
        player("Luis", "00", false),
      ],
    });
    expect(savedPlayers(db, id)).toEqual([
      player("Luis", "00", false),
      player("Ana", "7", false),
      player("Juan", "7"),
    ]);
  });

  it("RF-124 E-094: a team with no players and no category is saved alone, with a NULL category", () => {
    const { db, first, second } = openWithTwoTeams();
    const before = counts(db);
    const team = createTeamWithPlayers(db, {
      name: "Benjamín C",
      category: null,
      defaultFormat: 6,
      players: [],
    });
    expect(team.category).toBeNull();
    expect(getTeam(db, team.id)).toEqual(team);
    expect(listPlayers(db, team.id)).toEqual([]);
    expect([first.teamId, second.teamId]).not.toContain(team.id);
    expect(counts(db)).toEqual({ ...before, teams: before.teams + 1 });
  });

  it.each([4, 6, 8] as const)(
    "RF-124: the default format %i is saved as given",
    (defaultFormat) => {
      const db = createTestDatabase();
      const team = createTeamWithPlayers(db, { ...ALEVIN, defaultFormat });
      expect(team.defaultFormat).toBe(defaultFormat);
      expect(getTeam(db, team.id)).toEqual(team);
    },
  );

  it("RF-124: a name and a category of 40 characters and the numbers 0, 00 and 99 are kept", () => {
    const db = createTestDatabase();
    const forty = "Ñandú «Águila» 🏀 ".padEnd(40, "é");
    const list = [player(forty, "0"), player("B", "00"), player("C", "99")];
    const team = createTeamWithPlayers(db, {
      name: forty,
      category: forty,
      defaultFormat: 8,
      players: list,
    });
    expect(getTeam(db, team.id)).toMatchObject({
      name: forty,
      category: forty,
    });
    expect(savedPlayers(db, team.id)).toEqual(inOrder(list));
  });

  it("RF-124: 200 players are saved in one call", () => {
    const db = createTestDatabase();
    const list = Array.from({ length: 200 }, (_, i) =>
      player(`Jugador ${i}`, String(i % 100), i % 3 !== 0),
    );
    const { id } = createTeamWithPlayers(db, { ...ALEVIN, players: list });
    expect(savedPlayers(db, id)).toEqual(inOrder(list));
    expect(counts(db)).toMatchObject({ teams: 1, players: 200 });
  });

  it("RF-124 RF-125: repeated numbers, names and team name are saved, and the existing team does not change", () => {
    const { db, first, second } = openWithTwoTeams();
    const before = [first, second].map((t) => rowsOfTeam(db, t.teamId));
    const repeated = [
      player("Juan", "7"),
      player("Juan", "7"),
      player("Ana", "7"),
      player("Juan", "8"),
    ];
    const team = createTeamWithPlayers(db, {
      name: "Alevín A",
      category: null,
      defaultFormat: 6,
      players: repeated,
    });
    expect(team.name).toBe("Alevín A");
    expect([first.teamId, second.teamId]).not.toContain(team.id);
    expect(savedPlayers(db, team.id)).toEqual(inOrder(repeated));
    expect([first, second].map((t) => rowsOfTeam(db, t.teamId))).toEqual(
      before,
    );
  });

  it.each([
    'Juan "el Rayo" O\'Neill',
    "'); DROP TABLE teams;--",
    "C:\\equipo\\7",
    "Equipo 🏀",
    "Íñigo Güell",
    "dos\nlíneas",
    "  Ana  ",
  ])("RF-124: the text %j is stored and read back as given", (text) => {
    const db = createTestDatabase();
    const team = createTeamWithPlayers(db, {
      name: text,
      category: text,
      defaultFormat: 6,
      players: [player(text, "7")],
    });
    expect(getTeam(db, team.id)).toMatchObject({ name: text, category: text });
    expect(savedPlayers(db, team.id)).toEqual([player(text, "7")]);
    expect(userTables(db)).toEqual([
      "call_up_entries",
      "marks",
      "matches",
      "memberships",
      "players",
      "teams",
    ]);
  });

  it("RF-124 E-083: the same values imported twice give two separate teams that share no player", () => {
    const db = createTestDatabase();
    const first = createTeamWithPlayers(db, ALEVIN);
    const second = createTeamWithPlayers(db, ALEVIN);
    expect(second.id).not.toBe(first.id);
    expect(listTeams(db)).toEqual([first, second]);
    const ids = [first, second].flatMap((team) =>
      listPlayers(db, team.id).map((row) => row.id),
    );
    expect(new Set(ids).size).toBe(22);
    expect(counts(db)).toMatchObject({ teams: 2, players: 22 });

    const firstRows = listPlayers(db, first.id);
    const renamed = listPlayers(db, second.id)[0];
    updatePlayer(db, second.id, renamed?.id ?? 0, {
      name: "Otro",
      number: "99",
    });
    createPlayer(db, { teamId: second.id, name: "Nuevo", number: "98" });
    expect(listPlayers(db, first.id)).toEqual(firstRows);
    expect(listPlayers(db, second.id)).toHaveLength(12);
  });

  it("RF-124: the new team is read by the other repositories, and deleting it removes only its own players", () => {
    const { db, first, second } = openWithTwoTeams();
    const before = [first, second].map((t) => rowsOfTeam(db, t.teamId));
    const countsBefore = counts(db);
    const team = createTeamWithPlayers(db, ALEVIN);
    expect(getTeam(db, team.id)).toEqual(team);
    expect(listPlayers(db, team.id)).toHaveLength(11);
    deleteTeam(db, team.id);
    expect(listPlayers(db, team.id)).toEqual([]);
    expect(counts(db)).toEqual(countsBefore);
    expect([first, second].map((t) => rowsOfTeam(db, t.teamId))).toEqual(
      before,
    );
  });
});
