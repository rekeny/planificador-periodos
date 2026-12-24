// SMALL-12 (SEC-S11-1): a `planificadorperiodos://` link received while the app is running changes
// neither the screen nor the stack, so the open match keeps its session and its Undo history
// (RF-057). A link that starts the app still opens its screen; the unknown address that starts it
// is in not-found.test.tsx. Real src/app routes through renderRouter with the real match session
// store on the in-memory database; the links go to the listener that Expo Router registers through
// `expo-linking`. The other doubles are expo-sqlite, the splash screen, initializeDatabase and the
// store getters of `@/state/app-stores`.
import { screen, testRouter } from "expo-router/testing-library";

import { createMatch } from "@/data/match-repository";
import { listPlayers } from "@/data/player-repository";
import es from "@/i18n/es.json";
import { entryOf, matchValues } from "../data/match-fixtures";
import { removeButtons } from "../support/call-up-screen";
import {
  gridsInStack,
  openAppAt,
  openGridOverTeam,
  type App,
} from "../support/duplicate-grid";
import { receiveLink } from "../support/incoming-links";
import { pressEdit, seedDetails, type Seeded } from "../support/match-details";
import { NOT_FOUND } from "../support/match-focus-restore";
import { savedMarks } from "../support/match-session-marks";
import {
  PHONE,
  UNDO,
  cellState,
  pressButton,
  tap,
} from "../support/match-screen-grid";
import {
  pressCallUp,
  showGrid,
  undoButton,
} from "../support/match-undo-routes";
import { pressCreatePlayer } from "../support/new-player-in-match";
import { restoreWindow, setWindow } from "../support/window-size";

jest.mock("expo-linking", () =>
  jest
    .requireActual<typeof import("../support/incoming-links")>(
      "../support/incoming-links",
    )
    .mockLinkingModule(),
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

beforeEach(async () => setWindow(PHONE.width, PHONE.height));
afterEach(async () => restoreWindow());

interface OpenScreen {
  readonly screenName: string;
  readonly route: string;
  /** How many times «back» is pressed from this screen to the grid. */
  readonly depth: number;
  readonly open: () => Promise<void>;
  readonly expectContent: () => void;
}

const GRID: OpenScreen = {
  screenName: "the grid",
  route: "",
  depth: 0,
  open: async () => {},
  expectContent: () => expect(cellState("Jugador 1", "P1")).toBe("starter"),
};
const CALL_UP: OpenScreen = {
  screenName: "the call-up",
  route: "/call-up",
  depth: 1,
  open: pressCallUp,
  expectContent: () => expect(removeButtons()).toHaveLength(9),
};
const NEW_PLAYER: OpenScreen = {
  screenName: "the new-player screen",
  route: "/new-player",
  depth: 2,
  open: async () => {
    await pressCallUp();
    await pressCreatePlayer();
  },
  expectContent: () => expect(screen.getByLabelText("Dorsal")).toBeTruthy(),
};
const DETAILS: OpenScreen = {
  screenName: "the details",
  route: "/edit",
  depth: 1,
  open: async () => {
    await pressEdit();
    await screen.findByLabelText("Local");
  },
  expectContent: () =>
    expect(screen.getByLabelText("Local").props.value).toBe("Águilas"),
};

interface Target {
  readonly targetName: string;
  readonly addressOf: (s: Seeded) => string;
}

/** A second match of the same team that calls up eight of its players. */
function secondMatch(s: Seeded): number {
  const entries = listPlayers(s.db, s.teamId).slice(0, 8).map(entryOf);
  return createMatch(s.db, matchValues(s.teamId), entries).id;
}

const OTHER_MATCH: Target = {
  targetName: "another match",
  addressOf: (s) => `matches/${secondMatch(s)}`,
};
const MISSING_MATCH: Target = {
  targetName: "a match that does not exist (999)",
  addressOf: () => "matches/999",
};
const SAME_MATCH: Target = {
  targetName: "the open match itself",
  addressOf: (s) => `matches/${s.matchId}`,
};

// Spec 003, T023 S7: the two screens a link never opens, received over the open match.
const IMPORT_SCREEN: Target = {
  targetName: "the import screen of spec 003",
  addressOf: () => "teams/import",
};
const SHARE_SCREEN: Target = {
  targetName: "the share screen of the team (spec 003)",
  addressOf: (s) => `teams/${s.teamId}/share`,
};

const CASES = [
  ...[GRID, CALL_UP, NEW_PLAYER, DETAILS].flatMap((on) =>
    [IMPORT_SCREEN, SHARE_SCREEN].map((target) => ({ ...on, ...target })),
  ),
  ...[GRID, CALL_UP, NEW_PLAYER, DETAILS].flatMap((on) =>
    [OTHER_MATCH, MISSING_MATCH].map((target) => ({ ...on, ...target })),
  ),
  { ...CALL_UP, ...SAME_MATCH },
];

/** The grid of the match over the team screen, with one X made in this visit. */
async function openMarkedGrid(): Promise<{ s: Seeded; app: App }> {
  const s = seedDetails();
  const app = await openGridOverTeam(s);
  await tap("Jugador 1", "P1");
  return { s, app };
}

/** The screen in front, the pathname and the whole stack are the ones from before the link. */
async function expectIgnored(app: App, address: string): Promise<void> {
  const pathname = app.getPathname();
  const stack = app.getRouterState();
  await receiveLink(address);
  expect(screen).toHavePathname(pathname);
  expect(app.getRouterState()).toEqual(stack);
}

/** «Deshacer» on the grid in front removes the mark made before the link, also from the database. */
async function expectUndoRemovesMark(s: Seeded): Promise<void> {
  expect(cellState("Jugador 1", "P1")).toBe("starter");
  expect(undoButton()).toBeEnabled();
  await pressButton(UNDO);
  expect(cellState("Jugador 1", "P1")).toBe("empty");
  expect(savedMarks(s.db, s.matchId)).toEqual([]);
}

describe("a link received while the app is running", () => {
  it.each(CASES)(
    "RF-057 SEC-S11-1: with a mark made, a link to $targetName received on $screenName changes neither the screen nor the stack, and back on the grid «Deshacer» removes the mark",
    async ({ route, depth, open, expectContent, addressOf }) => {
      const { s, app } = await openMarkedGrid();
      await open();
      expect(screen).toHavePathname(`/matches/${s.matchId}${route}`);
      await expectIgnored(app, addressOf(s));
      expect(gridsInStack(app)).toEqual([String(s.matchId)]);
      expect(screen.queryByText(NOT_FOUND)).toBeNull();
      expectContent();
      for (let i = 0; i < depth; i += 1) {
        await testRouter.back();
        expect(screen.queryByText(NOT_FOUND)).toBeNull();
      }
      await showGrid();
      expect(screen).toHavePathname(`/matches/${s.matchId}`);
      await expectUndoRemovesMark(s);
    },
  );

  it("RF-057 SEC-S11-1: a link to an address the app does not have, received on the grid, changes nothing: no not-found screen, and «Deshacer» removes the mark", async () => {
    const { s, app } = await openMarkedGrid();
    await expectIgnored(app, "esta-direccion-no-existe");
    expect(screen.queryByText(es.notFound.screenMessage)).toBeNull();
    await expectUndoRemovesMark(s);
  });
});

describe("a link that starts the app", () => {
  it("RF-057 SEC-S11-1: an app started on the address of a match opens the grid of that match", async () => {
    const s = seedDetails();
    const other = secondMatch(s);
    const app = await openAppAt(s.db, `/matches/${other}`);
    await showGrid();
    expect(screen).toHavePathname(`/matches/${other}`);
    expect(gridsInStack(app)).toEqual([String(other)]);
    expect(s.store.getState().view?.matchId).toBe(other);
    expect(cellState("Jugador 1", "P1")).toBe("empty");
    expect(screen.queryByText(NOT_FOUND)).toBeNull();
  });
});
