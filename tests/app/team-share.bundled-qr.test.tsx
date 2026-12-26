/// <reference types="node" />
// F-003-08 (RF-113, RF-116, E-092, E-093): the share screen with the build of qrcode-generator that
// the app really runs. The package gives `dist/qrcode.js` to `require`, which is what Jest loads,
// and `dist/qrcode.mjs` to `import`, which is what Metro bundles. The two differ: the second has no
// `stringToBytesFuncs`, so on the iPhone every team, however small, was «too large» while every test
// passed. Here the library is replaced by the `.mjs` file itself, read from node_modules and turned
// into CommonJS in memory, because Jest does not transform `.mjs`. Teams are saved straight through
// the repositories, and the expected bytes are written by hand, not by the app's encoder.
import { screen } from "expo-router/testing-library";

import type { SharedTeam } from "@/domain/team-code";
import { createSquadStore } from "@/state/squad-store";
import { useMockSquadStore } from "../support/mock-app-stores";
import { resetMockDatabase } from "../support/mock-database";
import { paintedModules } from "../support/path-modules";
import { readModules } from "../support/qr-reading";
import { elementsNamed, type RenderedElement } from "../support/svg-double";
import {
  handBuiltText,
  player,
  teamOfBytes,
  worstTeam,
} from "../support/team-code-fixtures";
import { saveSharedTeam } from "../support/team-share-fixtures";
import {
  HINT,
  TOO_LARGE,
  images,
  labelOf,
  openShare,
} from "../support/team-share-screen";

/** How many codes the screen asked the bundled build for. */
let mockCodesAsked = 0;

jest.mock("qrcode-generator", () => {
  const fs = jest.requireActual<typeof import("node:fs")>("node:fs");
  const ts = jest.requireActual<typeof import("typescript")>("typescript");
  const root = "node_modules/qrcode-generator";
  const manifest = JSON.parse(fs.readFileSync(`${root}/package.json`, "utf8"));
  const file: string = manifest.exports.import;
  const source = fs.readFileSync(`${root}/${file}`, "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const build: Record<string, unknown> = {};
  new Function("exports", outputText)(build);
  const counted = new Proxy(build.default as () => unknown, {
    apply(target, self, args) {
      mockCodesAsked += 1;
      return Reflect.apply(target, self, args);
    },
  });
  return { ...build, __esModule: true, default: counted, loadedFile: file };
});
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

/** Drawing and reading a version 40 code takes about a third of a second; a loaded machine, seconds. */
const SLOW = 60_000;

let db: ReturnType<typeof resetMockDatabase>;

beforeEach(() => {
  mockCodesAsked = 0;
  db = resetMockDatabase();
  useMockSquadStore(createSquadStore(db));
});

/** The bytes of the code on the screen, read from its path as a camera would. */
function drawnBytes(): number[] {
  const drawn = (name: string): Record<string, unknown> => {
    const tree = screen.toJSON() as RenderedElement | RenderedElement[] | null;
    return elementsNamed(tree, name)[0]?.props ?? {};
  };
  const side = Number(String(drawn("Svg").viewBox).split(" ")[2]) - 8;
  const cells = paintedModules(String(drawn("Path").d), side + 8);
  const modules = cells.slice(4, side + 4).map((row) => row.slice(4, side + 4));
  const read = readModules(modules);
  if (read === null) throw new Error("jsQR found no code on the screen");
  return read.bytes;
}

/** The coach saves the team and presses «Compartir equipo»: its code is there, byte for byte. */
async function expectCodeOf(team: SharedTeam): Promise<void> {
  await openShare(saveSharedTeam(db, team));
  expect(screen.queryByText(TOO_LARGE)).toBeNull();
  expect(
    screen.getByRole("image", { name: labelOf(team.name) }),
  ).toBeOnTheScreen();
  expect(screen.getByText(HINT)).toBeOnTheScreen();
  expect(drawnBytes()).toEqual([...Buffer.from(handBuiltText(team), "utf8")]);
  // The code on the screen was made by the replaced library, not by the one `require` would give.
  expect(mockCodesAsked).toBeGreaterThan(0);
}

const SMALL: SharedTeam = {
  name: "A",
  category: null,
  defaultFormat: 4,
  players: [player("Juan", "7")],
};

const ACCENTED: SharedTeam = {
  name: "¡Águilas Ñandú!",
  category: "¿Alevín Ú?",
  defaultFormat: 8,
  players: [
    "Álvaro Núñez",
    "Éric Güell",
    "Íñigo Díaz",
    "Óscar Ramón",
    "Úrsula Mártir",
    "ÜNA PEÑA",
    "ÁÉÍÓÚÜÑ áéíóúüñ",
  ].map((name, i) => player(name, String(i + 1), i !== 2)),
};

// The first and last characters that take 1, 2, 3 and 4 bytes, and a few a coach may type.
const EVERY_LENGTH = "a\u007f\u0080\u07ff\u0800€ŝ\uffff\u{10000}🏀\u{10ffff}";

describe("the build of qrcode-generator that the app bundles", () => {
  it("RF-113 F-003-08: these tests load dist/qrcode.mjs, what Metro bundles, not the build Jest would load", () => {
    const bundled = jest.requireMock<{
      loadedFile: string;
      default: { stringToBytesFuncs?: unknown };
    }>("qrcode-generator");
    const required = jest.requireActual<{ stringToBytesFuncs?: unknown }>(
      "qrcode-generator",
    );
    expect(bundled.loadedFile).toBe("./dist/qrcode.mjs");
    expect(bundled.default.stringToBytesFuncs).toBeUndefined();
    expect(required.stringToBytesFuncs).toBeDefined();
  });
});

describe("share screen with the bundled build", () => {
  it("RF-113 F-003-08: a team of one player, without accents, shows its code", async () => {
    await expectCodeOf(SMALL);
  });

  it("RF-113 F-003-08: a team with accented names shows a code with their exact UTF-8 bytes", async () => {
    await expectCodeOf(ACCENTED);
  });

  it("RF-113 F-003-08: characters of one to four bytes are in the code as their exact UTF-8 bytes", async () => {
    await expectCodeOf({
      name: EVERY_LENGTH,
      category: "Ñoño 😀 €50",
      defaultFormat: 6,
      players: [player(EVERY_LENGTH, "00")],
    });
  });

  it(
    "RF-116 E-092 F-003-08: the largest team the app must share (20 players, 2,030 bytes) shows its code",
    async () => {
      const team = worstTeam(20);
      expect(Buffer.byteLength(handBuiltText(team))).toBe(2030);
      await expectCodeOf(team);
    },
    SLOW,
  );

  it(
    "RF-116 E-092 F-003-08: a team of exactly 2,331 bytes, the most one code holds, shows its code",
    async () => {
      const team = teamOfBytes(2331);
      expect(Buffer.byteLength(handBuiltText(team))).toBe(2331);
      await expectCodeOf(team);
    },
    SLOW,
  );

  it.each([
    ["of 2,332 bytes, one too many", teamOfBytes(2332)],
    ["of 24 players with the longest names", worstTeam(24)],
  ])("RF-116 E-093: a team %s still shows no code", async (_, team) => {
    await openShare(saveSharedTeam(db, team));
    expect(screen.getByText(TOO_LARGE)).toBeOnTheScreen();
    expect(images()).toHaveLength(0);
    expect(screen.queryByText(HINT)).toBeNull();
  });
});
