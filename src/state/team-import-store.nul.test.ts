// F-003-10 = SEC-003-03 on the import path: a received code whose team name, category or a player
// name holds U+0000 is refused at the reader with the message of E-084, and nothing is saved. Jest's
// SQLite keeps the whole text, unlike the device's, which cuts it: what is pinned here is that the
// code never reaches the database. The domain half is in team-code-validation.nul.test.ts.
import { codeOf } from "../../tests/support/team-code-fixtures";
import {
  ELEVEN,
  codeFor,
  deviceWith,
  savedIdOf,
  stepOf,
  teamsOnDevice,
} from "../../tests/support/team-import-fixtures";
import {
  dumpOf,
  spyOnRepositoryWrites,
} from "../../tests/support/team-share-fixtures";
import type { SharedTeam } from "@/domain/team-code";

afterEach(() => {
  jest.restoreAllMocks();
});

const NUL = "\u0000";
const NOT_A_TEAM = { kind: "reading", message: "notATeam" };

/** The code of a team with these texts and two players, the second one with `second` as name. */
function codeWith(name: string, category: string, second: string): string {
  return codeOf(
    JSON.stringify([
      name,
      category,
      6,
      [
        ["Juan", "7", 1],
        [second, "00", 0],
      ],
    ]),
  );
}

const PLACES = [
  ["at the start", (text: string) => `${NUL}${text}`],
  ["in the middle", (text: string) => `${text}${NUL}x`],
  ["at the end", (text: string) => `${text}${NUL}`],
  ["and nothing else", () => NUL],
] as const;

const FIELDS = [
  ["team name", (bad: string) => codeWith(bad, "2014", "Ana")],
  ["category", (bad: string) => codeWith("Cadete B", bad, "Ana")],
  ["player name", (bad: string) => codeWith("Cadete B", "2014", bad)],
] as const;

const CASES = FIELDS.flatMap(([field, code]) =>
  PLACES.map(([place, put]) => [field, place, code(put("Alevín A"))] as const),
);

/** A device that already has «Alevín A», the name a cut text could take without the question. */
function watchedDevice() {
  const device = deviceWith("Alevín A");
  const before = dumpOf(device.db);
  const writes = spyOnRepositoryWrites();
  expect(writes.watched.length).toBeGreaterThan(0);
  return { ...device, before, writes };
}

describe("import session, a code with U+0000", () => {
  it.each(CASES)(
    "RF-121 RF-124 E-085 F-003-10: a %s with U+0000 %s is refused at the reader and nothing is saved",
    (_field, _place, text) => {
      const { store, db, before, writes } = watchedDevice();

      store.getState().codeRead(text);
      expect(stepOf(store)).toStrictEqual(NOT_A_TEAM);
      // Nothing to answer: «Importar» or «Crear» on no question saves nothing.
      store.getState().confirm();

      expect(stepOf(store)).toStrictEqual(NOT_A_TEAM);
      expect(writes.calls()).toEqual([]);
      expect(dumpOf(db)).toEqual(before);
    },
  );

  it("RF-121 RF-124 E-085 F-003-10: after the refused code the reader reads a good one and saves only that team", () => {
    const { store, db } = deviceWith();
    const good: SharedTeam = ELEVEN;

    store.getState().codeRead(codeWith(`Alevín A${NUL}x`, "2014", "Ana"));
    store.getState().codeRead(codeFor(good));
    store.getState().confirm();

    savedIdOf(store);
    expect(teamsOnDevice(db)).toStrictEqual([good]);
  });
});
