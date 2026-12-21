// T010 of spec 003 (RF-113, RF-114, RF-115, E-067, E-072, E-094): «Compartir equipo» on the team's
// screen and the share screen it opens, through renderRouter with the real stores and the in-memory
// database. The code on the screen is read back from its path with jsQR and the real decoder
// (tests/support/team-share-screen.ts, which also holds the contract for the two measured views).
// react-native-svg is replaced by the double of tests/support/svg-double.tsx, which keeps every
// prop the component wrote. Android Back uses the back handler double of spec 002. The route
// `src/app/teams/[teamId]/share.tsx` and the key `team.share` do not exist yet: red.
import { screen, testRouter } from "expo-router/testing-library";

import { createSquadStore } from "@/state/squad-store";
import { installBackHandlerDouble } from "../support/back-handler-double";
import { addMatch } from "../support/match-lists";
import { useMockSquadStore } from "../support/mock-app-stores";
import { resetMockDatabase } from "../support/mock-database";
import { freshDraft } from "../support/new-match-form";
import { presentations } from "../support/screen-presentation";
import { saveSharedTeam, dumpOf } from "../support/team-share-fixtures";
import { player } from "../support/team-code-fixtures";
import {
  ALEVIN_A,
  CLOSE,
  HINT,
  SHARE,
  drawnTeam,
  images,
  inTreeOrder,
  labelOf,
  openShare,
  pressClose,
  pressShare,
  spyOnFetch,
  wholeScreen,
} from "../support/team-share-screen";
import {
  headerTitles,
  openTeamAlone,
  playerOrder,
} from "../support/team-screen";
import { inHeader } from "../support/match-screen-grid";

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
let alevin: number;

beforeEach(() => {
  db = resetMockDatabase();
  alevin = saveSharedTeam(db, ALEVIN_A);
  useMockSquadStore(createSquadStore(db));
  freshDraft(db);
});
afterEach(() => {
  jest.restoreAllMocks();
});

describe("team screen, «Compartir equipo»", () => {
  it("RF-113 E-067: «Compartir equipo» is a button of the body, once, under «Nuevo partido» and «Nuevo jugador», which stay", async () => {
    await openTeamAlone(alevin);
    const found = screen.getAllByRole("button", { name: SHARE });
    expect(found).toHaveLength(1);
    expect(found[0] === undefined ? true : inHeader(found[0])).toBe(false);
    expect(
      screen.getAllByRole("button", { name: "Nuevo partido" }),
    ).toHaveLength(1);
    expect(
      screen.getAllByRole("button", { name: "Nuevo jugador" }),
    ).toHaveLength(1);
    expect(
      inTreeOrder(
        [
          screen.getByRole("button", { name: "Nuevo partido" }),
          screen.getByRole("button", { name: "Nuevo jugador" }),
          screen.getByRole("button", { name: SHARE }),
        ],
        wholeScreen(),
      ),
    ).toEqual([0, 1, 2]);
  });

  it("RF-113 E-067: pressing it opens a screen titled «Compartir equipo», pushed as a normal screen over the team's", async () => {
    await openTeamAlone(alevin);
    await pressShare();
    expect(await screen.findByRole("button", { name: CLOSE })).toBeTruthy();
    expect(screen).toHavePathname(`/teams/${alevin}/share`);
    expect(headerTitles().at(-1)).toBe(SHARE);
    expect(presentations()).toEqual(["push", "push"]);
  });
});

describe("share screen, the code of the team", () => {
  it("RF-113 RF-114 E-067: shows one image labelled «Código QR del equipo Alevín A» whose text decodes to the team with 11 players and Luis inactive, the hint under it and «Cerrar»", async () => {
    await openShare(alevin);
    const shown = images();
    expect(shown).toHaveLength(1);
    expect(screen.getByRole("image", { name: labelOf("Alevín A") })).toBe(
      shown[0],
    );
    expect(screen.queryByLabelText(/[«»]/)).toBeNull();
    const team = drawnTeam();
    expect(team).toEqual(ALEVIN_A);
    expect(team.players).toHaveLength(11);
    expect(team.players.filter((p) => !p.isActive)).toEqual([
      player("Luis", "00", false),
    ]);
    expect(screen.getByText(HINT)).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: CLOSE })).toBeOnTheScreen();
  });

  it("RF-114 E-094: a team with no players and no category shows its code, which decodes to no players and no category, with the hint and «Cerrar»", async () => {
    const benjamin = saveSharedTeam(db, {
      name: "Benjamín C",
      category: null,
      defaultFormat: 4,
      players: [],
    });
    await openShare(benjamin);
    expect(
      screen.getByRole("image", { name: labelOf("Benjamín C") }),
    ).toBeOnTheScreen();
    expect(drawnTeam()).toEqual({
      name: "Benjamín C",
      category: null,
      defaultFormat: 4,
      players: [],
    });
    expect(screen.getByText(HINT)).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: CLOSE })).toBeOnTheScreen();
  });
});

describe("share screen, closing it", () => {
  it("RF-113 RF-115: «Cerrar» goes back to the team screen, unchanged, with the database as it was and no network call", async () => {
    addMatch(db, alevin, { date: "2026-12-05" });
    const fetchSpy = spyOnFetch();
    const before = dumpOf(db);
    await openTeamAlone(alevin);
    const players = playerOrder();
    await pressShare();
    await screen.findByRole("button", { name: CLOSE });
    expect(dumpOf(db)).toEqual(before);
    await pressClose();
    expect(screen).toHavePathname(`/teams/${alevin}`);
    expect(screen.queryByRole("image")).toBeNull();
    expect(playerOrder()).toBe(players);
    expect(dumpOf(db)).toEqual(before);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("RF-115: the header back button (router.back()) also returns to the team screen, unchanged", async () => {
    const before = dumpOf(db);
    await openShare(alevin);
    await testRouter.back();
    expect(screen).toHavePathname(`/teams/${alevin}`);
    expect(screen.queryByRole("image")).toBeNull();
    expect(dumpOf(db)).toEqual(before);
  });

  it("RF-115: Android Back (the back handler double) also returns to the team screen, and the app stays open", async () => {
    const back = installBackHandlerDouble();
    const before = dumpOf(db);
    await openShare(alevin);
    const press = await back.press();
    expect(press.exited).toBe(false);
    expect(screen).toHavePathname(`/teams/${alevin}`);
    expect(screen.queryByRole("image")).toBeNull();
    expect(dumpOf(db)).toEqual(before);
  });

  it("RF-115: Android Back on the team screen after closing is the router's again: nothing is left registered that consumes it", async () => {
    const back = installBackHandlerDouble();
    await openShare(alevin);
    const registered = back.listeners();
    await pressClose();
    expect(back.listeners()).toBeLessThanOrEqual(registered);
    expect((await back.press()).exited).toBe(true);
    expect(screen).toHavePathname(`/teams/${alevin}`);
  });
});
