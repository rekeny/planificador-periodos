// T010 of spec 003 (RF-116, E-092, E-093): a team that does not fit in one code shows a message and
// no code, never a blank screen, and the biggest ones that do fit show it. Same doubles and
// steps as team-share.test.tsx. Teams are saved straight through the repositories because their
// names and categories go past what the forms allow.
import { screen } from "expo-router/testing-library";

import { createSquadStore } from "@/state/squad-store";
import { useMockSquadStore } from "../support/mock-app-stores";
import { resetMockDatabase } from "../support/mock-database";
import {
  handBuiltText,
  teamOfBytes,
  worstTeam,
} from "../support/team-code-fixtures";
import { dumpOf, saveSharedTeam } from "../support/team-share-fixtures";
import {
  ALEVIN_A,
  HINT,
  TOO_LARGE,
  codeViewBox,
  drawnTeam,
  drawnText,
  images,
  labelOf,
  openShare,
  spyOnFetch,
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

/** Nothing of a code is on the screen, the message is, and nothing was created or sent. */
function expectOnlyTheMessage(): void {
  expect(screen.getByText(TOO_LARGE)).toBeOnTheScreen();
  expect(images()).toHaveLength(0);
  expect(screen.queryByText(HINT)).toBeNull();
}

describe("share screen, a team that does not fit in one code", () => {
  it("RF-116 E-093: a team of 24 worst-case players shows «Este equipo tiene demasiados datos para un solo código.», no image and no hint, and changes nothing", async () => {
    const id = saveSharedTeam(db, worstTeam(24));
    const fetchSpy = spyOnFetch();
    const before = dumpOf(db);
    await openShare(id);
    expectOnlyTheMessage();
    expect(dumpOf(db)).toEqual(before);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("RF-116 E-093: the state says it is a code but the text overflows the biggest QR code: the message, never a blank screen", async () => {
    const id = saveSharedTeam(db, ALEVIN_A);
    const text = handBuiltText(teamOfBytes(2332));
    jest
      .spyOn(store.getState(), "shareTeam")
      .mockReturnValue({ kind: "code", name: "Alevín A", text });
    await openShare(id);
    expectOnlyTheMessage();
    expect(screen.queryByLabelText(labelOf("Alevín A"))).toBeNull();
  });
});

describe("share screen, the biggest teams that fit", () => {
  it("RF-116 E-092: the D86 worst team (20 players, 2,030 bytes) shows its code, which decodes to the team", async () => {
    const team = worstTeam(20);
    const id = saveSharedTeam(db, team);
    await openShare(id);
    expect(screen.queryByText(TOO_LARGE)).toBeNull();
    expect(
      screen.getByRole("image", { name: labelOf(team.name) }),
    ).toBeOnTheScreen();
    expect(drawnTeam()).toEqual(team);
    expect(screen.getByText(HINT)).toBeOnTheScreen();
  });

  it("RF-116 E-092: a team tuned to exactly 2,331 bytes shows its code, a version 40 one (177 modules and a quiet zone of 4 on each side)", async () => {
    const team = teamOfBytes(2331);
    const id = saveSharedTeam(db, team);
    await openShare(id);
    expect(screen.queryByText(TOO_LARGE)).toBeNull();
    expect(images()).toHaveLength(1);
    // The category is longer than the forms allow, so the decoder would refuse it: the text is read.
    expect(drawnText()).toBe(handBuiltText(team));
    // Version 40 has 177 modules a side (ISO/IEC 18004), and the quiet zone adds 4 on each side.
    expect(codeViewBox()).toBe("0 0 185 185");
  });

  it("RF-116 E-093: one of 2,332 bytes shows the message and no image", async () => {
    const id = saveSharedTeam(db, teamOfBytes(2332));
    await openShare(id);
    expectOnlyTheMessage();
  });
});
