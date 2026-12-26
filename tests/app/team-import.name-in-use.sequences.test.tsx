// T020 of spec 003 (RF-118, RF-124, RF-126, RF-127, E-083, E-090, D108, D115): the name question in
// sequences: the same code again and again, a camera that repeats it, buttons pressed twice and a
// save that fails from the question.
import {
  act,
  fireEvent,
  screen,
  testRouter,
} from "expo-router/testing-library";

import type { AppDatabase } from "@/data/database-types";
import { listPlayers } from "@/data/player-repository";
import * as importRepository from "@/data/team-import-repository";
import { camera } from "../support/camera-double";
import { pressSave } from "../support/new-team-form";
import { pressRow } from "../support/player-screen";
import { presentations } from "../support/screen-presentation";
import { allowWrites, failWrites } from "../support/squad-fixtures";
import { CADETE_B, codeFor, ELEVEN } from "../support/team-import-fixtures";
import {
  CANCEL,
  expectBackOnList,
  expectSummary,
  isReading,
  newDevice,
  openImport,
  openList,
  playersMessage,
  pressCancel,
  pressImport,
  teamIdOf,
  teamNames,
} from "../support/team-import-screen";
import {
  CREATE,
  expectNoQuestion,
  expectQuestion,
  pressCreate,
} from "../support/team-import-name-in-use";
import {
  expectMessage,
  IMPORT_TEAM,
  press,
  SAVE_FAILED,
} from "../support/team-list-import";
import { dumpOf, saveSharedTeam } from "../support/team-share-fixtures";
import { pressTwiceAtOnce } from "../support/team-share-screen";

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

beforeEach(() => {
  db = newDevice();
});
afterEach(() => {
  jest.restoreAllMocks();
});

const playerNames = (teamId: number): string[] =>
  listPlayers(db, teamId)
    .map((one) => one.name)
    .sort();

/** «Alevín A» is on the device and its code has been read: the question is open. */
async function openNameQuestion(): Promise<void> {
  saveSharedTeam(db, { ...CADETE_B, name: "Alevín A" });
  await openImport();
  await camera.show(codeFor(ELEVEN));
  expectQuestion("Alevín A", "Alevín A (2)");
}

describe("name question, the same code again and again", () => {
  it("RF-124 RF-127 E-083: «Cadete B» is imported, read again as «(2)», renaming a player there leaves «Cadete B» alone, and a third time asks «(3)»", async () => {
    await openList();
    await press(IMPORT_TEAM);
    await camera.show(codeFor(CADETE_B));
    expectSummary("Cadete B", playersMessage(2));
    expectNoQuestion();
    await pressImport();
    await testRouter.back();
    expectBackOnList();

    await press(IMPORT_TEAM);
    await camera.show(codeFor(CADETE_B));
    expectQuestion("Cadete B", "Cadete B (2)");
    await pressCreate();
    const first = teamIdOf(db, "Cadete B");
    const second = teamIdOf(db, "Cadete B (2)");
    expect(second).not.toBe(first);
    expect(screen).toHavePathname(`/teams/${second}`);

    await pressRow("Juan");
    await fireEvent.changeText(screen.getByLabelText("Nombre"), "Julián");
    await pressSave();
    expect(screen).toHavePathname(`/teams/${second}`);
    expect(playerNames(second)).toEqual(["Ana", "Julián"]);
    expect(playerNames(first)).toEqual(["Ana", "Juan"]);

    await testRouter.back();
    expectBackOnList();
    await press(IMPORT_TEAM);
    await camera.show(codeFor(CADETE_B));
    expectQuestion("Cadete B", "Cadete B (3)");
    await pressCreate();
    expect(teamNames(db)).toEqual(["Cadete B", "Cadete B (2)", "Cadete B (3)"]);
    expect(playerNames(teamIdOf(db, "Cadete B (3)"))).toEqual(["Ana", "Juan"]);
  });

  it("RF-118 RF-127 D108: with the question open the camera is not reading, and a frame already on its way, even of another code, changes nothing", async () => {
    saveSharedTeam(db, { ...CADETE_B, name: "Alevín A" });
    await openImport();
    const before = dumpOf(db);
    const inFlight = camera.props().onBarcodeScanned;
    if (inFlight === undefined) throw new Error("The camera is not reading");
    await camera.show(codeFor(ELEVEN));

    expect(isReading()).toBe(false);
    await expect(camera.show(codeFor(ELEVEN))).rejects.toThrow("not reading");
    for (const code of [codeFor(ELEVEN), codeFor(CADETE_B)]) {
      await act(async () => inFlight({ type: "qr", data: code }));
    }
    expectQuestion("Alevín A", "Alevín A (2)");
    expect(dumpOf(db)).toEqual(before);
  });

  it("RF-118 RF-127 D108: after «Cancelar», «Importar equipo» reads the same code and asks again, and a free name asks the summary", async () => {
    saveSharedTeam(db, { ...CADETE_B, name: "Alevín A" });
    await openList();
    await press(IMPORT_TEAM);
    await camera.show(codeFor(ELEVEN));
    expectQuestion("Alevín A", "Alevín A (2)");
    await pressCancel();
    expectBackOnList();

    await press(IMPORT_TEAM);
    expectNoQuestion();
    expect(isReading()).toBe(true);
    await camera.show(codeFor(ELEVEN));
    expectQuestion("Alevín A", "Alevín A (2)");
    await pressCancel();

    await press(IMPORT_TEAM);
    await camera.show(codeFor(CADETE_B));
    expectSummary("Cadete B", playersMessage(2));
    expectNoQuestion();
    expect(teamNames(db)).toEqual(["Alevín A"]);
  });
});

/** As `pressTwiceAtOnce`, on two buttons: both handlers run before anything is drawn again. */
async function pressBoth(first: string, second: string): Promise<void> {
  const one = screen.getByRole("button", { name: first });
  const other = screen.getByRole("button", { name: second });
  await act(async () => {
    await Promise.all([fireEvent.press(one), fireEvent.press(other)]);
  });
}

describe("name question, buttons pressed twice", () => {
  it.each([
    [
      "«Crear» twice",
      () => pressTwiceAtOnce(screen.getByRole("button", { name: CREATE })),
    ],
    ["«Crear» and «Cancelar»", () => pressBoth(CREATE, CANCEL)],
  ])(
    "RF-126 RF-127: %s in the same tick creates one team and leaves the coach on its screen",
    async (_what, pressThem) => {
      await openNameQuestion();
      await pressThem();
      expect(teamNames(db)).toEqual(["Alevín A", "Alevín A (2)"]);
      expect(screen).toHavePathname(`/teams/${teamIdOf(db, "Alevín A (2)")}`);
      expect(presentations()).toEqual(["push", "push"]);
      expect(camera.views()).toBe(0);
    },
  );

  it("RF-128: «Cancelar» twice in the same tick goes back once, with nothing created", async () => {
    await openNameQuestion();
    const before = dumpOf(db);
    await pressTwiceAtOnce(screen.getByRole("button", { name: CANCEL }));
    expectBackOnList();
    expect(dumpOf(db)).toEqual(before);
  });
});

/** Each way the save can fail; the returned function lets the device recover. */
const SAVE_FAILURES: [string, (database: AppDatabase) => () => void][] = [
  [
    "the data layer throws",
    () => {
      const spy = jest
        .spyOn(importRepository, "createTeamWithPlayers")
        .mockImplementation(() => {
          throw new Error("disk full");
        });
      return () => spy.mockRestore();
    },
  ],
  [
    "the players cannot be written, after the team was",
    (database) => {
      failWrites(database, "players", "INSERT");
      return () => allowWrites(database, "players", "INSERT");
    },
  ],
];

describe("name question, the save fails", () => {
  it.each(SAVE_FAILURES)(
    "RF-126 E-090 D115: when %s after «Crear», the coach is on the list with the save message, nothing was created, and importing again asks and creates «(2)»",
    async (_what, breakSave) => {
      await openNameQuestion();
      const before = dumpOf(db);
      const recover = breakSave(db);
      await pressCreate();
      expectBackOnList();
      expectNoQuestion();
      expectMessage(SAVE_FAILED);
      expect(dumpOf(db)).toEqual(before);

      recover();
      await press(IMPORT_TEAM);
      await camera.show(codeFor(ELEVEN));
      expectQuestion("Alevín A", "Alevín A (2)");
      await pressCreate();
      expect(teamNames(db)).toEqual(["Alevín A", "Alevín A (2)"]);
    },
  );
});
