// T023 of spec 003, the import half of S8 (RF-117, D92): an app started by a link to the import
// screen shows the list of teams and never mounts the camera. As in links-at-start.share.test.tsx,
// the link reaches the app as on a device: `expo-linking` gives it to Expo Router, which asks
// `redirectSystemPath` and then resolves the route. The camera was never asked for, so a reader that
// opened would ask the system: no read and no request means nothing of the camera was touched.
import {
  act,
  renderRouter,
  screen,
  testRouter,
} from "expo-router/testing-library";

import { camera } from "../support/camera-double";
import { createdTeamImports } from "../support/mock-app-stores";
import { CADETE_B } from "../support/team-import-fixtures";
import { newDevice } from "../support/team-import-screen";
import { IMPORT_TEAM } from "../support/team-list-import";
import { dumpOf, saveSharedTeam } from "../support/team-share-fixtures";

let mockLink: string | null = null;
let mockLinkReads = 0;

jest.mock("expo-linking", () => ({
  ...jest.requireActual<object>("expo-linking"),
  getLinkingURL: () => {
    mockLinkReads += 1;
    return mockLink;
  },
  createURL: () => "planificadorperiodos:///",
}));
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

/** The app opened by the system with that link, on a device with one team. */
async function startWith(address: string) {
  const db = newDevice();
  saveSharedTeam(db, CADETE_B);
  camera.setPermission("undetermined");
  const before = dumpOf(db);
  mockLink = address;
  mockLinkReads = 0;
  await renderRouter("./src/app", { initialUrl: null });
  await act(async () => undefined);
  // Without this, a link that never reached the app would look like a link that was refused.
  expect(mockLinkReads).toBeGreaterThan(0);
  return { db, before };
}

function expectNoCamera(): void {
  expect(camera.views()).toBe(0);
  expect(camera.reads()).toBe(0);
  expect(camera.requests()).toBe(0);
  expect(createdTeamImports()).toEqual([]);
}

const SCHEME = "planificadorperiodos:";
const encoded = encodeURIComponent("/teams/import");

const TO_IMPORT = [
  `${SCHEME}///teams/import`,
  `${SCHEME}//teams/import`,
  `${SCHEME}/teams/import`,
  `${SCHEME}teams/import`,
  "PLANIFICADORPERIODOS:///teams/import",
  `${SCHEME}///teams/import?a=1`,
  `${SCHEME}///teams/import#top`,
  `${SCHEME}///teams/import/`,
  `${SCHEME}////teams//import`,
  `${SCHEME}///teams/x/%2e%2e/import`,
  `${SCHEME}///teams\\import`,
  `${SCHEME}///teams/imp\tort`,
  `${SCHEME}///teams/import `,
  `${SCHEME}//user@teams/import`,
  `${SCHEME}///?__expo_url=${encoded}`,
  `${SCHEME}//expo-development-client/?url=${encoded}`,
  "exp+planificador-periodos:///teams/import",
  "https://example.com/teams/import",
];

// The forms of S6 that expo-router 58.1 does not resolve to the import screen, so the filter may
// leave them alone. They stay here so that a router that starts resolving one is noticed.
const ELSEWHERE = [
  `${SCHEME}///TEAMS/IMPORT`,
  `${SCHEME}///teams/%69mport`,
  `${SCHEME}///%74eams/import`,
  `${SCHEME}///teams%2Fimport`,
  `${SCHEME}///teams/import%20`,
  "https://teams/import",
  "///teams/import",
];

describe("an app started by a link to the import screen", () => {
  it.each(TO_IMPORT)(
    "RF-117 D92: %j shows the list of teams and never mounts the camera",
    async (address) => {
      const { db, before } = await startWith(address);
      expectNoCamera();
      expect(screen).toHavePathname("/");
      expect(testRouter.canGoBack()).toBe(false);
      expect(screen.getByText(CADETE_B.name)).toBeTruthy();
      expect(screen.getByRole("button", { name: IMPORT_TEAM })).toBeTruthy();
      expect(dumpOf(db)).toEqual(before);
    },
  );

  it.each(ELSEWHERE)("RF-117: %j never mounts the camera", async (address) => {
    await startWith(address);
    expectNoCamera();
  });
});
