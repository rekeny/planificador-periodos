// T023 of spec 003, S9–S11 (RF-130, E-091, R1): the app closed from the app switcher while the code,
// the reader, a question or the message of a failed import is on screen. Opened again, it shows the
// list of teams with no message, and nothing was imported or changed. «Closed and opened again» is:
// to the background, the router taken down, then a new squad store on the same database and a new
// router started with no link. Only the database is carried over. Real src/app routes and stores.
import {
  act,
  fireEvent,
  renderRouter,
  screen,
} from "expo-router/testing-library";

import type { AppDatabase } from "@/data/database-types";
import { getSquadStore } from "@/state/app-stores";
import { createSquadStore } from "@/state/squad-store";
import { camera } from "../support/camera-double";
import {
  createdTeamImports,
  forgetTeamImports,
  useMockSquadStore,
} from "../support/mock-app-stores";
import {
  CADETE_B,
  codeFor,
  ELEVEN,
  VERSION_2,
  WEB_ADDRESS,
} from "../support/team-import-fixtures";
import {
  expectMessage as expectReaderMessage,
  expectReaderOpen,
  messagesDrawn,
  NEWER_VERSION,
  NOT_A_TEAM,
} from "../support/team-import-messages";
import {
  expectNoQuestion,
  expectQuestion,
  openDialogs,
} from "../support/team-import-name-in-use";
import {
  expectBackOnList,
  expectSummary,
  newDevice,
  openImport,
  openList,
  playersMessage,
  settle,
  teamNames,
} from "../support/team-import-screen";
import {
  expectMessage as expectListMessage,
  expectNoMessage as expectNoListMessage,
  failImport,
  FAILURES,
  IMPORT_TEAM,
  press,
} from "../support/team-list-import";
import { dumpOf, saveSharedTeam } from "../support/team-share-fixtures";
import {
  ALEVIN_A,
  CONTENT,
  drawnTeam,
  HINT as SHARE_HINT,
  measureArea,
  pressShare,
} from "../support/team-share-screen";

// Not a hook: the alias keeps the rules-of-hooks lint from reading it as one.
const giveSquadStore = useMockSquadStore;

// The app opened by the coach from its icon: no link.
jest.mock("expo-linking", () => ({
  ...jest.requireActual<object>("expo-linking"),
  getLinkingURL: () => null,
  createURL: () => "planificadorperiodos:///",
}));
jest.mock("expo-camera", () => jest.requireActual("../support/camera-double"));
jest.mock("react-native-svg", () =>
  jest.requireActual("../support/svg-double"),
);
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

let db: AppDatabase;

beforeEach(() => {
  db = newDevice();
  saveSharedTeam(db, CADETE_B);
});
afterEach(() => {
  jest.restoreAllMocks();
});

async function closeAndOpenAgain(): Promise<void> {
  // The system sends the app to the background before it ends it.
  await camera.appState("inactive");
  await camera.appState("background");
  // An app that is ended runs no cleanup: the list must not get to drop its message on the way out.
  jest
    .spyOn(getSquadStore().getState(), "clearImportFailure")
    .mockImplementation(() => undefined);
  await act(async () => screen.unmount());
  giveSquadStore(createSquadStore(db));
  forgetTeamImports();
  await renderRouter("./src/app", { initialUrl: null });
  await settle();
}

/** The list of teams alone, with those teams, no question, no message and no reader mounted. */
function expectFreshList(names: readonly string[]): void {
  expectBackOnList();
  expectNoQuestion();
  expect(openDialogs()).toBe(0);
  expectNoListMessage();
  expect(messagesDrawn()).toEqual([]);
  expect(createdTeamImports()).toEqual([]);
  for (const name of names) expect(screen.getByText(name)).toBeOnTheScreen();
  expect(teamNames(db)).toEqual([...names].sort());
}

describe("the app closed while a code is shown", () => {
  it("RF-130 E-091: opened again it shows the list of teams with no message, no code, and every row as it was", async () => {
    saveSharedTeam(db, ALEVIN_A);
    const before = dumpOf(db);
    await openList();
    await fireEvent.press(screen.getByText(ALEVIN_A.name));
    await pressShare();
    await measureArea();
    expect(drawnTeam()).toEqual(ALEVIN_A);
    // Only the database outlives the app: it is checked as it is when the app is ended, too.
    expect(dumpOf(db)).toEqual(before);

    await closeAndOpenAgain();

    expectFreshList([ALEVIN_A.name, CADETE_B.name]);
    expect(screen.queryByTestId(CONTENT)).toBeNull();
    expect(screen.queryByText(SHARE_HINT)).toBeNull();
    expect(dumpOf(db)).toEqual(before);
  });
});

type Scene = [string, () => Promise<void>];

const reading = (message: string, code: string): Scene[1] => {
  return async () => {
    await camera.show(code);
    expectReaderMessage(message);
  };
};

const ON_THE_IMPORT_SCREEN: Scene[] = [
  ["the reader open", async () => expectReaderOpen()],
  [
    "the reader open with «not a team» showing",
    reading(NOT_A_TEAM, WEB_ADDRESS),
  ],
  [
    "the reader open with «newer version» showing",
    reading(NEWER_VERSION, VERSION_2),
  ],
  [
    "the summary open",
    async () => {
      await camera.show(codeFor(ELEVEN));
      expectSummary("Alevín A", playersMessage(11));
    },
  ],
  [
    "the name question open",
    async () => {
      await camera.show(codeFor(CADETE_B));
      expectQuestion("Cadete B", "Cadete B (2)");
    },
  ],
];

describe("the app closed on the import screen", () => {
  it.each(ON_THE_IMPORT_SCREEN)(
    "RF-130 E-091: with %s, opened again it shows the list of teams, no new team is saved, and «Importar equipo» reads from the start",
    async (_scene, reach) => {
      const before = dumpOf(db);
      await openImport();
      await reach();
      const permissionReads = camera.reads();
      expect(dumpOf(db)).toEqual(before);

      await closeAndOpenAgain();

      expectFreshList([CADETE_B.name]);
      expect(camera.reads()).toBe(permissionReads);
      expect(dumpOf(db)).toEqual(before);
      await press(IMPORT_TEAM);
      expectReaderOpen();
      expect(messagesDrawn()).toEqual([]);
      expectNoQuestion();
      expect(dumpOf(db)).toEqual(before);
    },
  );
});

describe("the app closed with the message of a failed import on the list", () => {
  it.each(FAILURES)(
    "RF-130 E-091 R1: after a failed %s, opened again it shows the list with no message and no new team",
    async (failure, text) => {
      const before = dumpOf(db);
      await openImport();
      await failImport(db, failure);
      expectListMessage(text);
      expect(dumpOf(db)).toEqual(before);

      await closeAndOpenAgain();

      expectFreshList([CADETE_B.name]);
      expect(dumpOf(db)).toEqual(before);
    },
  );
});
