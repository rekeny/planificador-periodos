// T010 of spec 003 (RF-113, RF-115, E-095): what happens while the code stays on the screen. The
// store is asked once per visit, from the focus, and not again by a render or a turn of the device;
// and nothing closes the screen by itself: ten minutes of fake time, the app going to the
// background and coming back, the window turning. Same doubles and steps as team-share.test.tsx;
// the `AppState` listeners are called by hand, as in spec 002.
import { act, screen } from "expo-router/testing-library";
import { AppState } from "react-native";
import type { AppStateStatus } from "react-native";

import { createSquadStore } from "@/state/squad-store";
import { useMockSquadStore } from "../support/mock-app-stores";
import { resetMockDatabase } from "../support/mock-database";
import { saveSharedTeam } from "../support/team-share-fixtures";
import {
  ALEVIN_A,
  CLOSE,
  HINT,
  drawnTeam,
  images,
  labelOf,
  measureArea,
  openShare,
  pressClose,
  pressShare,
  renderingWarnings,
  reportContent,
} from "../support/team-share-screen";
import { restoreWindow, setWindow } from "../support/window-size";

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

const TEN_MINUTES = 10 * 60 * 1000;
type Db = ReturnType<typeof resetMockDatabase>;
let db: Db;
let store: ReturnType<typeof createSquadStore>;
let alevin: number;
let appState: jest.SpyInstance;

beforeEach(async () => {
  jest.useFakeTimers();
  db = resetMockDatabase();
  alevin = saveSharedTeam(db, ALEVIN_A);
  store = createSquadStore(db);
  useMockSquadStore(store);
  // The real `addEventListener` still runs: the spy only remembers what the screens registered.
  appState = jest.spyOn(AppState, "addEventListener");
  await setWindow(375, 667);
});
afterEach(async () => {
  jest.restoreAllMocks();
  jest.useRealTimers();
  await restoreWindow();
});

/** Calls every "change" listener the app registered with the state, as the system does. */
async function changeAppState(state: AppStateStatus): Promise<void> {
  const listeners = appState.mock.calls
    .filter(([type]) => type === "change")
    .map(([, listener]) => listener as (next: AppStateStatus) => void);
  await act(async () => {
    for (const listener of listeners) listener(state);
  });
}

const stillShown = (): void => {
  expect(screen).toHavePathname(`/teams/${alevin}/share`);
  expect(
    screen.getByRole("image", { name: labelOf("Alevín A") }),
  ).toBeOnTheScreen();
  expect(screen.getByText(HINT)).toBeOnTheScreen();
  expect(screen.getByRole("button", { name: CLOSE })).toBeOnTheScreen();
};

describe("share screen, nothing closes it", () => {
  it("RF-115 E-095: fake timers advanced 10 minutes leave the code, the hint and «Cerrar» as they were, on the same route", async () => {
    await openShare(alevin);
    const before = drawnTeam();
    await act(async () => {
      jest.advanceTimersByTime(TEN_MINUTES);
    });
    stillShown();
    expect(drawnTeam()).toEqual(before);
    await act(async () => {
      jest.runOnlyPendingTimers();
    });
    stillShown();
  });

  it("RF-115 E-095: the app going to the background, ten minutes passing and coming back leave the screen as it was", async () => {
    await openShare(alevin);
    await changeAppState("inactive");
    await changeAppState("background");
    await act(async () => {
      jest.advanceTimersByTime(TEN_MINUTES);
    });
    await changeAppState("active");
    stillShown();
    expect(images()).toHaveLength(1);
  });

  it("RF-115 RF-129: the window turning from portrait to landscape and back leaves the code, the hint and «Cerrar» in place, on the same route", async () => {
    await openShare(alevin);
    await setWindow(667, 375);
    await reportContent(667, 375);
    await measureArea({ width: 300, height: 280 });
    stillShown();
    await setWindow(375, 667);
    await reportContent(375, 667);
    await measureArea();
    stillShown();
  });
});

describe("share screen, the store is asked once per visit", () => {
  it("RF-113 (rule 3): shareTeam is called once with the team's ID, on focus, and not again by a render, a turn of the device or the app coming back from the background", async () => {
    const share = jest.spyOn(store.getState(), "shareTeam");
    const errors = jest
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    await openShare(alevin);
    expect(share).toHaveBeenCalledTimes(1);
    expect(share).toHaveBeenCalledWith(alevin);
    await setWindow(667, 375);
    await reportContent(667, 375);
    await measureArea({ width: 280, height: 300 });
    await measureArea({ width: 320, height: 300 });
    await changeAppState("background");
    await changeAppState("active");
    expect(share).toHaveBeenCalledTimes(1);
    expect(renderingWarnings(errors)).toEqual([]);
  });

  it("RF-113 E-072: each visit asks again: once more after «Cerrar» and «Compartir equipo», and the team screen never asks", async () => {
    const share = jest.spyOn(store.getState(), "shareTeam");
    await openShare(alevin);
    expect(share).toHaveBeenCalledTimes(1);
    await pressClose();
    expect(share).toHaveBeenCalledTimes(1);
    await pressShare();
    await measureArea();
    expect(share).toHaveBeenCalledTimes(2);
    expect(images()).toHaveLength(1);
  });

  it("RF-113 (rule 3): opening and closing the share screen logs no «Cannot update a component while rendering» and no other error", async () => {
    const errors = jest
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    await openShare(alevin);
    await pressClose();
    await pressShare();
    await measureArea();
    expect(renderingWarnings(errors)).toEqual([]);
    expect(errors).not.toHaveBeenCalled();
  });
});
