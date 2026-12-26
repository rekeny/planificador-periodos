// T010 of spec 003 (RF-113): odd names and routes that point to nothing. A name with characters
// that a translation library or a path could treat as markup is written as it is, and a team that
// is not there, or cannot be read, shows the same NotFound as the team screen and no code. Same
// doubles and steps as team-share.test.tsx.
import { screen } from "expo-router/testing-library";

import * as players from "@/data/player-repository";
import { createSquadStore } from "@/state/squad-store";
import { useMockSquadStore } from "../support/mock-app-stores";
import { resetMockDatabase } from "../support/mock-database";
import { saveSharedTeam } from "../support/team-share-fixtures";
import {
  ALEVIN_A,
  CLOSE,
  HINT,
  NOT_FOUND,
  drawnTeam,
  images,
  labelOf,
  openShare,
  openShareAlone,
  settle,
} from "../support/team-share-screen";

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

type Db = ReturnType<typeof resetMockDatabase>;
let db: Db;
let store: ReturnType<typeof createSquadStore>;

beforeEach(() => {
  db = resetMockDatabase();
  store = createSquadStore(db);
  useMockSquadStore(store);
});
afterEach(() => {
  jest.restoreAllMocks();
});

// Names that markup, interpolation or nesting would change if the label were put together badly.
const ODD_NAMES = [
  ['Niños & "Cía" <A/B>', "ampersand, quotes and angle brackets"],
  ["{{count}}", "an interpolation placeholder"],
  ["$t(share.close)", "a nested translation"],
  ["{{name}} $t(share.hint)", "both at once"],
] as const;

describe("share screen, odd team names", () => {
  it.each(ODD_NAMES)(
    "RF-113: a team named «%s» (%s) is labelled with its name written as it is, and its code carries the same name",
    async (name) => {
      const team = { ...ALEVIN_A, name: name.slice(0, 40) };
      const id = saveSharedTeam(db, team);
      await openShare(id);
      expect(
        screen.getByRole("image", { name: labelOf(team.name) }),
      ).toBeOnTheScreen();
      expect(drawnTeam().name).toBe(team.name);
      expect(screen.getByText(HINT)).toBeOnTheScreen();
    },
  );

  it("RF-113: a name of exactly 40 characters is shown whole in its label", async () => {
    const name = "Asociación Deportiva Alevín Zaragoza 123";
    expect(name).toHaveLength(40);
    const id = saveSharedTeam(db, { ...ALEVIN_A, name });
    await openShare(id);
    expect(
      screen.getByRole("image", { name: labelOf(name) }),
    ).toBeOnTheScreen();
  });
});

describe("share screen, a team that is not there", () => {
  it.each(["999", "abc", "-1", "0", "1.5", "01", "1e3"])(
    "RF-113: /teams/%s/share shows the NotFound of the team screen, with no code, no hint and the store not asked",
    async (id) => {
      saveSharedTeam(db, ALEVIN_A);
      const share = jest.spyOn(store.getState(), "shareTeam");
      await openShareAlone(id);
      expect(await screen.findByText(NOT_FOUND)).toBeOnTheScreen();
      expect(images()).toHaveLength(0);
      expect(screen.queryByText(HINT)).toBeNull();
      expect(screen.queryByRole("button", { name: CLOSE })).toBeNull();
      if (id !== "999") expect(share).not.toHaveBeenCalled();
    },
  );

  it("RF-113: a team deleted after the screen under it was drawn shows NotFound on the next visit, not an old code", async () => {
    const id = saveSharedTeam(db, ALEVIN_A);
    await openShare(id);
    expect(images()).toHaveLength(1);
    store.getState().deleteTeam(id);
    await settle();
    await openShareAlone(id);
    expect(await screen.findByText(NOT_FOUND)).toBeOnTheScreen();
    expect(images()).toHaveLength(0);
  });

  it("RF-113: a read that throws shows the same NotFound and no code, and nothing is thrown at the coach", async () => {
    const id = saveSharedTeam(db, ALEVIN_A);
    jest.spyOn(players, "listPlayers").mockImplementation(() => {
      throw new Error("disk read failed");
    });
    await openShareAlone(id);
    expect(await screen.findByText(NOT_FOUND)).toBeOnTheScreen();
    expect(images()).toHaveLength(0);
    expect(screen.queryByText(HINT)).toBeNull();
  });
});
