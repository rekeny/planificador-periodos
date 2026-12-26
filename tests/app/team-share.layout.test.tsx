// T010 of spec 003 (RF-115, RF-129, E-068; rule 4 of tasks.md): the team screen and the share
// screen in the assembled app at 375 × 667 and 667 × 375 (phone) and 1024 × 768 and 768 × 1024
// (tablet). Jest has no layout engine, so these tests check the configuration: the code is drawn
// as large as the room that reports its size, never larger, and the hint and the button sit under
// it in portrait and beside it in landscape. The geometry itself is checked on devices (T022, T027).
// The two measured views are found by test ID; the contract is in tests/support/team-share-screen.ts.
import { screen, within } from "expo-router/testing-library";

import { createSquadStore } from "@/state/squad-store";
import { useMockSquadStore } from "../support/mock-app-stores";
import { resetMockDatabase } from "../support/mock-database";
import { saveSharedTeam } from "../support/team-share-fixtures";
import { openTeamAlone } from "../support/team-screen";
import {
  ALEVIN_A,
  AREA,
  CLOSE,
  CONTENT,
  HINT,
  SHARE,
  ancestorsOf,
  codeSize,
  drawnTeam,
  images,
  inTreeOrder,
  labelOf,
  measureArea,
  openShare,
  reportContent,
  styleOf,
} from "../support/team-share-screen";
import type { Area } from "../support/team-share-screen";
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

// The window, the room the code gets there (the shorter side is the width in two and the height
// in the other two), the way the rest is arranged and the size the code must have.
const SIZES = [
  ["a phone in portrait", 375, 667, { width: 343, height: 380 }, "column", 343],
  ["a phone in landscape", 667, 375, { width: 400, height: 300 }, "row", 300],
  ["a tablet in landscape", 1024, 768, { width: 600, height: 700 }, "row", 600],
  [
    "a tablet in portrait",
    768,
    1024,
    { width: 700, height: 600 },
    "column",
    600,
  ],
] as const;

let alevin: number;

beforeEach(() => {
  const db = resetMockDatabase();
  alevin = saveSharedTeam(db, ALEVIN_A);
  useMockSquadStore(createSquadStore(db));
});
afterEach(async () => {
  jest.restoreAllMocks();
  await restoreWindow();
});

const direction = (): unknown =>
  styleOf(screen.getByTestId(CONTENT)).flexDirection;
const side = (): unknown => codeSize().width;

async function openAt(
  width: number,
  height: number,
  area: Area,
): Promise<void> {
  await setWindow(width, height);
  await openShare(alevin, area);
  await reportContent(width, height);
  await measureArea(area);
}

describe("team screen, the three actions", () => {
  it.each(SIZES)(
    "RF-129: on %s, «Nuevo partido» and «Nuevo jugador» share one row and «Compartir equipo» is a button outside that row, after it",
    async (_kind, width, height) => {
      await setWindow(width, height);
      await openTeamAlone(alevin);
      const first = screen.getByRole("button", { name: "Nuevo partido" });
      const second = screen.getByRole("button", { name: "Nuevo jugador" });
      const share = screen.getByRole("button", { name: SHARE });
      const row = ancestorsOf(first).find((up) =>
        ancestorsOf(second).includes(up),
      );
      expect(row).toBeDefined();
      expect(styleOf(row ?? first).flexDirection).toBe("row");
      expect(ancestorsOf(share)).not.toContain(row);
      expect(
        within(row ?? first).queryByRole("button", { name: SHARE }),
      ).toBeNull();
    },
  );
});

describe("share screen, in the assembled screen", () => {
  it.each(SIZES)(
    "RF-115 RF-129 E-068: on %s, the code, the hint and «Cerrar» are there, the code is the shorter side of its room, and the rest is a %s",
    async (_kind, width, height, area, arrangement, size) => {
      await openAt(width, height, area);
      expect(
        screen.getByRole("image", { name: labelOf("Alevín A") }),
      ).toBeOnTheScreen();
      expect(screen.getByText(HINT)).toBeOnTheScreen();
      expect(screen.getByRole("button", { name: CLOSE })).toBeOnTheScreen();
      expect(codeSize()).toEqual({ width: size, height: size });
      expect(size).toBe(Math.min(area.width, area.height));
      expect(direction()).toBe(arrangement);
      expect(drawnTeam()).toEqual(ALEVIN_A);
    },
  );

  it.each(SIZES)(
    "RF-115 RF-129: on %s, the code is inside its room, the hint and «Cerrar» are outside it, all inside the content, and the room takes what is left",
    async (_kind, width, height, area) => {
      await openAt(width, height, area);
      const room = screen.getByTestId(AREA);
      const content = screen.getByTestId(CONTENT);
      const image = screen.getByRole("image", { name: labelOf("Alevín A") });
      expect(ancestorsOf(image)).toContain(room);
      expect(ancestorsOf(room)).toContain(content);
      for (const other of [
        screen.getByText(HINT),
        screen.getByRole("button", { name: CLOSE }),
      ]) {
        expect(ancestorsOf(other)).toContain(content);
        expect(ancestorsOf(other)).not.toContain(room);
      }
      const { flex, flexGrow } = styleOf(room);
      expect(flex === 1 || (flexGrow ?? 0) >= 1).toBe(true);
    },
  );

  it.each(SIZES)(
    "RF-115 RF-129: on %s, the code comes first and the hint and then «Cerrar» after it, so they are under it in a column and beside it in a row",
    async (_kind, width, height, area) => {
      await openAt(width, height, area);
      const places = inTreeOrder([
        screen.getByRole("image", { name: labelOf("Alevín A") }),
        screen.getByText(HINT),
        screen.getByRole("button", { name: CLOSE }),
      ]);
      expect(places).toEqual([0, 1, 2]);
    },
  );
});

describe("share screen, a second layout", () => {
  it("RF-115 RF-129: the device turned from 375 × 667 to 667 × 375 changes the size of the code and the arrangement, and back again", async () => {
    await openAt(375, 667, { width: 343, height: 380 });
    expect(side()).toBe(343);
    expect(direction()).toBe("column");
    await setWindow(667, 375);
    await reportContent(667, 375);
    await measureArea({ width: 400, height: 300 });
    expect(side()).toBe(300);
    expect(direction()).toBe("row");
    expect(images()).toHaveLength(1);
    await setWindow(375, 667);
    await reportContent(375, 667);
    await measureArea({ width: 343, height: 380 });
    expect(side()).toBe(343);
    expect(direction()).toBe("column");
  });

  it("RF-115 RF-129: the room growing or shrinking in the same window changes the size and keeps it at the shorter side, never more", async () => {
    await openAt(375, 667, { width: 343, height: 380 });
    for (const [width, height] of [
      [200, 500],
      [500, 200],
      [341, 340],
      [340, 341],
      [90, 90],
    ] as const) {
      await measureArea({ width, height });
      expect(codeSize()).toEqual({
        width: Math.min(width, height),
        height: Math.min(width, height),
      });
    }
  });

  it.each([
    [0, 0],
    [0, 300],
    [300, 0],
  ] as const)(
    "RF-115 RF-129: a layout of %s × %s draws no code and does not crash, while the hint and «Cerrar» stay; a real one after it draws the code",
    async (width, height) => {
      await setWindow(375, 667);
      await openShare(alevin, { width, height });
      expect(images()).toHaveLength(0);
      expect(screen.getByText(HINT)).toBeOnTheScreen();
      expect(screen.getByRole("button", { name: CLOSE })).toBeOnTheScreen();
      await measureArea({ width: 343, height: 380 });
      expect(images()).toHaveLength(1);
      expect(side()).toBe(343);
    },
  );

  it("RF-115 RF-129: a room that reports a size and then a zero one draws no code, and draws it again with the next real size", async () => {
    await openAt(375, 667, { width: 343, height: 380 });
    expect(images()).toHaveLength(1);
    await measureArea({ width: 0, height: 0 });
    expect(images()).toHaveLength(0);
    await measureArea({ width: 250, height: 380 });
    expect(images()).toHaveLength(1);
    expect(side()).toBe(250);
  });
});
