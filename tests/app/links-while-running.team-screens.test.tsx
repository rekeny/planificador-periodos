// T023 of spec 003, S7 (RF-117, D92, SEC-S11-1): a link to a team's share screen or to the import
// screen received while the app is running, with one of those screens, or the way to them, in front.
// It changes neither the screen nor the stack and opens no camera and no code. The same two links
// over an open match are in links-while-running.test.tsx. Real src/app routes and stores; the links
// go to the listener that Expo Router registers through `expo-linking`.
import { fireEvent, renderRouter, screen } from "expo-router/testing-library";

import { camera } from "../support/camera-double";
import type { App } from "../support/duplicate-grid";
import { receiveLink } from "../support/incoming-links";
import { createdTeamImports } from "../support/mock-app-stores";
import { CADETE_B, codeFor } from "../support/team-import-fixtures";
import { expectQuestion } from "../support/team-import-name-in-use";
import { newDevice, settle } from "../support/team-import-screen";
import { IMPORT_TEAM, press } from "../support/team-list-import";
import { dumpOf, saveSharedTeam } from "../support/team-share-fixtures";
import { CONTENT, measureArea, pressShare } from "../support/team-share-screen";

jest.mock("expo-linking", () =>
  jest
    .requireActual<typeof import("../support/incoming-links")>(
      "../support/incoming-links",
    )
    .mockLinkingModule(),
);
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

afterEach(() => {
  jest.restoreAllMocks();
});

type Step = () => Promise<void>;
const onList: Step = async () => undefined;
const onTeam: Step = async () => {
  await fireEvent.press(screen.getByText(CADETE_B.name));
};
const onShare: Step = async () => {
  await onTeam();
  await pressShare();
  await measureArea();
};
const onReader: Step = () => press(IMPORT_TEAM);
const onNameQuestion: Step = async () => {
  await onReader();
  await camera.show(codeFor(CADETE_B));
  expectQuestion("Cadete B", "Cadete B (2)");
};

const shareOf = (teamId: number): string => `teams/${teamId}/share`;
const importScreen = (): string => "teams/import";

/** The camera views, the import sessions and the codes there are now, hidden screens included. */
const opened = (): number[] => [
  camera.views(),
  createdTeamImports().length,
  screen.queryAllByTestId(CONTENT, { includeHiddenElements: true }).length,
];

type Case = [string, string, Step, (teamId: number) => string];

const CASES: Case[] = [
  ["the list of teams", "the import screen", onList, importScreen],
  ["the list of teams", "a team's share screen", onList, shareOf],
  ["a team's screen", "its share screen", onTeam, shareOf],
  ["the import screen", "the import screen", onReader, importScreen],
  ["the import screen", "a team's share screen", onReader, shareOf],
  ["the name question", "a team's share screen", onNameQuestion, shareOf],
  ["the share screen", "that share screen", onShare, shareOf],
  ["the share screen", "the import screen", onShare, importScreen],
];

/** The screen in front and the whole stack are the ones from before the link. */
async function expectIgnored(app: App, address: string): Promise<void> {
  const pathname = app.getPathname();
  const stack = app.getRouterState();
  await receiveLink(address);
  expect(screen).toHavePathname(pathname);
  expect(app.getRouterState()).toEqual(stack);
}

describe("a link to the share or import screen received while the app is running", () => {
  it.each(CASES)(
    "RF-117 SEC-S11-1: on %s, a link to %s changes neither the screen nor the stack, and opens no camera and no code",
    async (_on, _target, reach, addressOf) => {
      const db = newDevice();
      const teamId = saveSharedTeam(db, CADETE_B);
      const app = await renderRouter("./src/app");
      await settle();
      await reach();
      const before = opened();
      const rows = dumpOf(db);
      await expectIgnored(app, addressOf(teamId));
      expect(opened()).toEqual(before);
      expect(dumpOf(db)).toEqual(rows);
    },
  );
});
