// T019 of spec 003 (RF-113, RF-114, RF-116, RF-118, RF-124, E-067, E-070, E-074, E-092, E-094): the
// whole journey between two devices. Device 1 shows a team on its share screen; the code is read
// from what that screen drew, with jsQR, and shown to the camera of device 2, which is a new database.
import { act, screen, testRouter } from "expo-router/testing-library";

import { listTeamMatches } from "@/data/match-repository";
import { listTeams } from "@/data/team-repository";
import type { AppDatabase } from "@/data/database-types";
import type { SharedTeam } from "@/domain/team-code";
import { camera } from "../support/camera-double";
import { addMatch } from "../support/match-lists";
import { player, USUAL_TEAM, worstTeam } from "../support/team-code-fixtures";
import { teamsOnDevice } from "../support/team-import-fixtures";
import {
  DUPLICATE_7,
  newDevice,
  openList,
  playerTexts,
  pressImport,
  teamIdOf,
  topScreenTexts,
} from "../support/team-import-screen";
import {
  expectNoMessage,
  IMPORT_TEAM,
  press,
} from "../support/team-list-import";
import { dumpOf, saveSharedTeam } from "../support/team-share-fixtures";
import {
  ALEVIN_A,
  codeViewBox,
  drawnText,
  openShare,
} from "../support/team-share-screen";

jest.mock("react-native-svg", () =>
  jest.requireActual("../support/svg-double"),
);
jest.mock("expo-camera", () => jest.requireActual("../support/camera-double"));
jest.mock("expo-sqlite", () => {
  throw new Error("expo-sqlite was loaded in Jest");
});
jest.mock("@/data/database", () =>
  jest
    .requireActual<typeof import("../support/mock-database")>(
      "../support/mock-database",
    )
    .mockDatabaseModule(),
);
jest.mock("expo-splash-screen", () => ({
  preventAutoHideAsync: jest.fn(() => Promise.resolve(true)),
  hideAsync: jest.fn(() => Promise.resolve()),
}));
jest.mock("@/state/database-ready", () => ({
  initializeDatabase: jest.fn(() => Promise.resolve()),
}));
jest.mock("@/state/app-stores", () =>
  jest
    .requireActual<typeof import("../support/mock-app-stores")>(
      "../support/mock-app-stores",
    )
    .mockAppStoresModule(),
);

afterEach(() => {
  jest.restoreAllMocks();
});

interface Shown {
  /** Device 1. */
  readonly db: AppDatabase;
  /** Its saved state before the code was shown. */
  readonly before: Record<string, unknown[]>;
  /** What a camera reads on its share screen. */
  readonly text: string;
  /** The `viewBox` of the drawn code: its modules plus the quiet zone. */
  readonly viewBox: string;
}

/** Device 1, with the team (and some matches of it) saved, shows its code and is put away. */
async function shownByDevice1(
  team: SharedTeam,
  matches: readonly string[] = [],
): Promise<Shown> {
  const db = newDevice();
  const teamId = saveSharedTeam(db, team);
  matches.forEach((date) => addMatch(db, teamId, { date }));
  const before = dumpOf(db);
  await openShare(teamId);
  const shown = { db, before, text: drawnText(), viewBox: codeViewBox() };
  await act(async () => screen.unmount());
  return shown;
}

/** Device 2, new, reads the text with «Importar equipo» and confirms; returns its database. */
async function importedByDevice2(
  text: string,
  name: string,
): Promise<{ db: AppDatabase; teamId: number }> {
  const db = newDevice();
  await openList();
  await press(IMPORT_TEAM);
  await camera.show(text);
  await pressImport();
  const teamId = teamIdOf(db, name);
  expect(screen).toHavePathname(`/teams/${teamId}`);
  return { db, teamId };
}

/** The teams of a device with their players in one fixed order: the order saved is not compared. */
const sortedTeamsOf = (db: AppDatabase) =>
  teamsOnDevice(db).map((team) => ({
    ...team,
    players: [...team.players].sort((a, b) =>
      `${a.name}|${a.number}`.localeCompare(`${b.name}|${b.number}`),
    ),
  }));

describe("round trip between two devices", () => {
  it("RF-113 RF-118 RF-124 E-067 E-070: «Alevín A», with accents, Luis deactivated and 3 matches, arrives with the same name, category, format and 11 players and no matches, and device 1 is unchanged", async () => {
    const shown = await shownByDevice1(ALEVIN_A, [
      "2026-11-01",
      "2026-11-08",
      "2026-11-15",
    ]);
    const second = await importedByDevice2(shown.text, "Alevín A");

    expect(listTeams(second.db)).toHaveLength(1);
    expect(sortedTeamsOf(second.db)).toEqual(sortedTeamsOf(shown.db));
    const [arrived] = teamsOnDevice(second.db);
    expect(arrived).toMatchObject({
      name: "Alevín A",
      category: "2014",
      defaultFormat: 6,
    });
    expect(arrived?.players).toHaveLength(11);
    expect(arrived?.players.filter((one) => !one.isActive)).toEqual([
      player("Luis", "00", false),
    ]);
    expect(listTeamMatches(second.db, second.teamId)).toEqual([]);
    expect(dumpOf(shown.db)).toEqual(shown.before);
    // As RF-016 sorts them, with Luis marked.
    expect(playerTexts()).toEqual([
      ...["00", "Luis", "Desactivado", "3", "Sergio", "4", "Hugo"],
      ...["5", "Nico", "7", "Álex", "8", "Rubén", "9", "Mateo"],
      ...["10", "Marc", "12", "Pablo", "15", "Iván", "21", "Dani"],
    ]);
    await testRouter.back();
    expect(screen).toHavePathname("/");
    expect(screen.getByText("Alevín A")).toBeOnTheScreen();
    expect(screen.getByText("2014")).toBeOnTheScreen();
    expectNoMessage();
  });

  it("RF-116 E-092: the largest team, 20 players and every text of 40 accented letters, is shown as a version 38 code and arrives equal", async () => {
    const team = worstTeam(20);
    const shown = await shownByDevice1(team);
    // 169 modules (version 38) and a quiet zone of 4 on each side.
    expect(shown.viewBox).toBe("0 0 177 177");
    const second = await importedByDevice2(shown.text, team.name);
    expect(sortedTeamsOf(second.db)).toEqual(sortedTeamsOf(shown.db));
    expect(teamsOnDevice(second.db)[0]?.players).toHaveLength(20);
  });

  it.each([
    ["the usual team of 14 players", USUAL_TEAM, 14],
    [
      "a team with no players and no category",
      { name: "Benjamín", category: "", defaultFormat: 4, players: [] },
      0,
    ],
  ] as [string, SharedTeam, number][])(
    "RF-114 RF-116 E-094: %s arrives equal",
    async (_what, team, count) => {
      const shown = await shownByDevice1(team);
      const second = await importedByDevice2(shown.text, team.name);
      expect(sortedTeamsOf(second.db)).toEqual(sortedTeamsOf(shown.db));
      expect(teamsOnDevice(second.db)[0]?.players).toHaveLength(count);
      expect(dumpOf(shown.db)).toEqual(shown.before);
    },
  );

  it("RF-114 E-074: a team with two active players numbered 7 arrives with both and its screen warns of it", async () => {
    const team: SharedTeam = {
      name: "Cadete B",
      category: "2010",
      defaultFormat: 8,
      players: [player("Juan", "7"), player("Ana", "7")],
    };
    const shown = await shownByDevice1(team);
    const second = await importedByDevice2(shown.text, "Cadete B");
    expect(sortedTeamsOf(second.db)).toEqual(sortedTeamsOf(shown.db));
    expect(topScreenTexts()).toContain(DUPLICATE_7);
  });
});
