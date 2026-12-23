// T029 of spec 003 (RF-121, RF-122, E-100, D129): when a message is announced again, and what is not
// announced at all. A message that stays on screen is not announced again; one that appears after
// the reader is left and opened again is. Only the two messages over the reader are announced.
// Nothing is announced yet: red.
import {
  act,
  fireEvent,
  screen,
  testRouter,
} from "expo-router/testing-library";
import { AccessibilityInfo } from "react-native";

import type { AppDatabase } from "@/data/database-types";
import { installBackHandlerDouble } from "../support/back-handler-double";
import type { BackHandlerDouble } from "../support/back-handler-double";
import { camera } from "../support/camera-double";
import {
  CADETE_B,
  codeFor,
  ELEVEN,
  VERSION_2,
  WEB_ADDRESS,
} from "../support/team-import-fixtures";
import {
  expectMessage,
  expectNoMessage,
  expectReaderOpen,
  NEWER_VERSION,
  NOT_A_TEAM,
} from "../support/team-import-messages";
import { expectQuestion } from "../support/team-import-name-in-use";
import {
  expectSummary,
  newDevice,
  openImport,
  playersMessage,
  pressCancel,
} from "../support/team-import-screen";
import {
  failImport,
  FAILURES,
  IMPORT_TEAM,
  press,
} from "../support/team-list-import";
import { saveSharedTeam } from "../support/team-share-fixtures";
import { restoreWindow, setWindow } from "../support/window-size";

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

let db: AppDatabase;
let back: BackHandlerDouble;
let said: jest.SpyInstance;
let saidWithOptions: jest.SpyInstance;

beforeEach(() => {
  db = newDevice();
  saveSharedTeam(db, CADETE_B);
  back = installBackHandlerDouble();
  said = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
  said.mockClear();
  saidWithOptions = jest.spyOn(
    AccessibilityInfo,
    "announceForAccessibilityWithOptions",
  );
  saidWithOptions.mockClear();
});
afterEach(async () => {
  jest.restoreAllMocks();
  await restoreWindow();
});

const announced = (): unknown[] => said.mock.calls.map(([text]) => text);

const KINDS: [string, string, string][] = [
  ["a web address", WEB_ADDRESS, NOT_A_TEAM],
  ["a code of version 2", VERSION_2, NEWER_VERSION],
];

const WAYS: [string, () => Promise<void>][] = [
  ["the header back button", async () => testRouter.back()],
  ["Android Back", async () => void (await back.press())],
  [
    "«Cancelar» of the summary of a team read next",
    async () => {
      await camera.show(codeFor(ELEVEN));
      await pressCancel();
    },
  ],
];

describe("import screen, leaving the reader and opening it again", () => {
  it.each(
    WAYS.flatMap(([way, leave]) =>
      KINDS.map(
        ([what, code, message]) => [way, what, leave, code, message] as const,
      ),
    ),
  )(
    "RF-121 RF-122 E-100: after leaving with %s, %s is announced again, once",
    async (_way, _what, leave, code, message) => {
      await openImport();
      await camera.show(code);
      expect(announced()).toEqual([message]);
      await leave();
      await press(IMPORT_TEAM);
      expectNoMessage();
      expect(announced()).toEqual([message]);
      await camera.show(code);
      expectMessage(message);
      expect(announced()).toEqual([message, message]);
    },
  );
});

describe("import screen, a message that stays on screen", () => {
  it.each(KINDS)(
    "RF-121 RF-122 E-100: %s is not announced again after ten minutes, the app in the background and back, the device turned or a press on the message",
    async (_what, code, message) => {
      await openImport();
      await camera.show(code);
      await act(async () => jest.advanceTimersByTime(10 * 60 * 1000));
      for (const state of ["inactive", "background", "active"] as const) {
        await camera.appState(state);
      }
      await setWindow(667, 375);
      await setWindow(375, 667);
      await fireEvent.press(screen.getByText(message));
      expectMessage(message);
      expect(announced()).toEqual([message]);
    },
  );

  it.each(KINDS)(
    "RF-121 RF-122 E-100: %s is said through the one announcement only, with no live region that would make TalkBack read it twice",
    async (_what, code, message) => {
      await openImport();
      await camera.show(code);
      expect(announced()).toEqual([message]);
      expect(saidWithOptions).not.toHaveBeenCalled();
      for (const node of screen.container.queryAll(() => true)) {
        expect(node.props.accessibilityLiveRegion).toBeUndefined();
        expect(node.props["aria-live"]).toBeUndefined();
      }
    },
  );
});

describe("import screen, what is not announced", () => {
  it.each([
    [
      "a free name, which gives the summary",
      codeFor(ELEVEN),
      () => expectSummary("Alevín A", playersMessage(11)),
    ],
    [
      "a name in use, which gives the name question",
      codeFor(CADETE_B),
      () => expectQuestion("Cadete B", "Cadete B (2)"),
    ],
  ])(
    "RF-121 E-100: after a message, a code with %s announces nothing more",
    async (_what, code, expectNext) => {
      await openImport();
      await camera.show(WEB_ADDRESS);
      await camera.show(code);
      expectNext();
      expectNoMessage();
      expect(announced()).toEqual([NOT_A_TEAM]);
    },
  );

  it("RF-121 E-100: the message of the denied camera permission is not announced; with the permission given, a web address is", async () => {
    camera.setPermission("denied", { canAskAgain: false });
    await openImport();
    expect(screen.getByText(/^Sin permiso/)).toBeVisible();
    expect(announced()).toEqual([]);
    camera.setPermission("granted");
    await camera.appState("active");
    expectReaderOpen();
    expect(announced()).toEqual([]);
    await camera.show(WEB_ADDRESS);
    expect(announced()).toEqual([NOT_A_TEAM]);
  });

  it("RF-121 E-100: the message of a camera that fails is not announced, and the one already said is not said again", async () => {
    await openImport();
    await camera.show(WEB_ADDRESS);
    await camera.failMount("camera in use");
    expect(
      screen.getByText("No se puede usar la cámara en este dispositivo."),
    ).toBeVisible();
    expect(announced()).toEqual([NOT_A_TEAM]);
  });

  it.each(FAILURES)(
    "RF-121 E-100: the message of an import that failed (%s) on the list of teams is not announced",
    async (failure, shown) => {
      await openImport();
      await camera.show(WEB_ADDRESS);
      await failImport(db, failure);
      expect(screen).toHavePathname("/");
      expect(screen.getByText(shown)).toBeVisible();
      expect(announced()).toEqual([NOT_A_TEAM]);
    },
  );
});
