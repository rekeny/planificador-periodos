// T020 of spec 003 (RF-127, E-076–E-081, E-097, E-098): which name the question shows and «Crear»
// saves. Every new name is written by hand: the first free number, a received name that ends in a
// number, what counts as the same name, the 40 characters and names that look like text codes.
import { screen } from "expo-router/testing-library";

import type { AppDatabase } from "@/data/database-types";
import { camera } from "../support/camera-double";
import {
  CUT_36,
  NAME_40,
  NAME_40_SPACE_36,
} from "../support/imported-team-name-fixtures";
import { CADETE_B, codeFor, ELEVEN } from "../support/team-import-fixtures";
import {
  expectSummary,
  newDevice,
  openImport,
  playersMessage,
  pressImport,
  teamIdOf,
  teamNames,
} from "../support/team-import-screen";
import {
  expectNoQuestion,
  expectQuestion,
  pressCreate,
} from "../support/team-import-name-in-use";
import { saveSharedTeam } from "../support/team-share-fixtures";
import { headerTitles } from "../support/team-screen";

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

/** Teams with these names on the device, then the code of a team named `received` is read. */
async function readWith(
  onDevice: readonly string[],
  received: string,
): Promise<void> {
  for (const name of onDevice) {
    saveSharedTeam(db, { ...CADETE_B, name });
  }
  await openImport();
  await camera.show(codeFor({ ...ELEVEN, name: received }));
}

/** «Crear»: the screen of the new team, named exactly `newName`, and no team lost. */
async function createAs(
  onDevice: readonly string[],
  newName: string,
): Promise<void> {
  await pressCreate();
  expect(screen).toHavePathname(`/teams/${teamIdOf(db, newName)}`);
  expect(headerTitles().at(-1)).toBe(newName);
  expect(teamNames(db)).toEqual([...onDevice, newName].sort());
}

describe("name question, the number", () => {
  it.each([
    [
      "RF-127 E-077: «Alevín A» and «(2)» taken give (3)",
      ["Alevín A", "Alevín A (2)"],
      "Alevín A",
      "Alevín A (3)",
    ],
    [
      "RF-127 E-079: a received «(2)» counts as its base name and gives (3)",
      ["Alevín A", "Alevín A (2)"],
      "Alevín A (2)",
      "Alevín A (3)",
    ],
    [
      "RF-127 E-078: the first free number, (2), before a taken (3)",
      ["Alevín A", "Alevín A (3)"],
      "Alevín A",
      "Alevín A (2)",
    ],
    [
      "RF-127 E-079: only «Cadete (2)» on the device and received again gives (3)",
      ["Cadete (2)"],
      "Cadete (2)",
      "Cadete (3)",
    ],
  ])("%s", async (_what, onDevice, received, newName) => {
    await readWith(onDevice, received);
    expectQuestion(received, newName);
    await createAs(onDevice, newName);
  });
});

describe("name question, what counts as the same name", () => {
  it("RF-127 E-080: «alevín a» in lower case is in use: the question names the received team and «Crear» saves «Alevín A (2)»", async () => {
    await readWith(["alevín a"], "Alevín A");
    expectQuestion("Alevín A", "Alevín A (2)");
    await createAs(["alevín a"], "Alevín A (2)");
  });

  it("RF-127 E-080: «Alevin A», with no accent, is another name: no question, the summary", async () => {
    await readWith(["Alevin A"], "Alevín A");
    expectSummary("Alevín A", playersMessage(11));
    expectNoQuestion();
    await pressImport();
    expect(teamNames(db)).toEqual(["Alevin A", "Alevín A"]);
  });

  it("RF-127 E-080: «Alevín A» of another category is in use all the same", async () => {
    saveSharedTeam(db, { ...CADETE_B, name: "Alevín A", category: "2015" });
    await openImport();
    await camera.show(codeFor(ELEVEN));
    expectQuestion("Alevín A", "Alevín A (2)");
  });
});

describe("name question, 40 characters", () => {
  it.each([
    [
      "RF-127 E-081: the first 36 characters and « (2)», 40 in all",
      [NAME_40],
      NAME_40,
      `${CUT_36} (2)`,
      40,
    ],
    [
      "RF-127 E-097: with a space as character 36, 35 characters and one single space before « (2)»",
      [NAME_40_SPACE_36],
      NAME_40_SPACE_36,
      "Colegio Santa María del Pilar Minis (2)",
      39,
    ],
    [
      "RF-127 E-098: with the cut «(2)» taken, the first 36 characters and « (3)»",
      [NAME_40, `${CUT_36} (2)`],
      NAME_40,
      `${CUT_36} (3)`,
      40,
    ],
  ])("%s", async (_what, onDevice, received, newName, length) => {
    expect(received).toHaveLength(40);
    expect(newName).toHaveLength(length);
    await readWith(onDevice, received);
    expectQuestion(received, newName);
    await createAs(onDevice, newName);
  });
});

describe("name question, names shown literally", () => {
  it.each([
    ["Los «niños»", "Los «niños» (2)"],
    ["{{newName}}", "{{newName}} (2)"],
    ["{{name}} $t(common.cancel)", "{{name}} $t(common.cancel) (2)"],
    ["Alevín {{count}} $& $1", "Alevín {{count}} $& $1 (2)"],
    [`<b>A & B</b> "x" 'y' /z`, `<b>A & B</b> "x" 'y' /z (2)`],
    ["Áéíóúüñ Ññ ¿Cadete? ¡Sí!", "Áéíóúüñ Ññ ¿Cadete? ¡Sí! (2)"],
  ])(
    "RF-127: «%s» shows as it is in the title and the message, with both buttons, and is saved as «%s»",
    async (name, newName) => {
      await readWith([name], name);
      expectQuestion(name, newName);
      await createAs([name], newName);
    },
  );
});
