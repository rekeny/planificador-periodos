// T013: the import session, one per reader screen: what it does with each text the camera reads
// (RF-118, RF-121, RF-122, D108, D128) and how the app builds it. The expected API is the one of
// plan.md, "State": createTeamImport(db, squad) and newTeamImport() of app-stores.ts. The summary and
// the name question are in team-import-store.questions.test.ts, failures in .failures.test.ts and
// sequences and interruptions in .sequences.test.ts.
import { readFileSync } from "node:fs";
import type { AppDatabase } from "@/data/database-types";
import type * as AppStores from "@/state/app-stores";
import { createSquadStore } from "@/state/squad-store";
import { codeOf } from "../../tests/support/team-code-fixtures";
import {
  codeFor,
  DAMAGED,
  deviceWith,
  ELEVEN,
  NUMBER_07,
  savedIdOf,
  spyOnListReads,
  stepOf,
  teamsOnDevice,
  VERSION_2,
  WEB_ADDRESS,
} from "../../tests/support/team-import-fixtures";
import {
  dumpOf,
  spyOnRepositoryWrites,
} from "../../tests/support/team-share-fixtures";
import { createTestDatabase } from "../../tests/support/test-database";

const mockGate: { db: AppDatabase | undefined } = { db: undefined };

jest.mock("@/data/database", () => ({
  getDatabase: () => {
    if (mockGate.db === undefined) {
      throw new Error("The database is not open yet");
    }
    return mockGate.db;
  },
  openAppDatabase: () => Promise.resolve(),
}));

function loadStores(): typeof AppStores {
  jest.resetModules();
  return jest.requireActual<typeof AppStores>("@/state/app-stores");
}

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const READING = { kind: "reading", message: null };
const NOT_A_TEAM = { kind: "reading", message: "notATeam" };
const NEWER = { kind: "reading", message: "newerVersion" };

describe("import session, a new reader", () => {
  it("RF-118: it is reading, with no message", () => {
    const { store } = deviceWith();
    expect(stepOf(store)).toStrictEqual(READING);
  });

  it("RF-118: two calls of newTeamImport() give two sessions that do not affect each other", () => {
    const stores = loadStores();
    mockGate.db = createTestDatabase();
    const first = stores.newTeamImport();
    const second = stores.newTeamImport();
    expect(second).not.toBe(first);

    first.getState().codeRead(WEB_ADDRESS);
    expect(stepOf(second)).toStrictEqual(READING);
    first.getState().codeRead(codeFor(ELEVEN));
    second.getState().codeRead(codeFor(ELEVEN));
    second.getState().cancel();
    expect(stepOf(first).kind).toBe("summary");
    expect(stepOf(second).kind).toBe("cancelled");
  });

  it("RF-118 RF-126: newTeamImport() saves in the open database and through the app's squad store", () => {
    const stores = loadStores();
    mockGate.db = createTestDatabase();
    const store = stores.newTeamImport();
    store.getState().codeRead(codeFor(ELEVEN));
    store.getState().confirm();
    const teamId = savedIdOf(store);
    expect(stores.getSquadStore().getState().teams).toMatchObject([
      { id: teamId, name: "Alevín A" },
    ]);
    expect(teamsOnDevice(mockGate.db)).toStrictEqual([ELEVEN]);
  });
});

describe("import session, confirming a summary", () => {
  it("RF-124 RF-126 E-067: confirm saves the received team with all its players and gives its ID", () => {
    const { db, squad, store } = deviceWith("Cadete B");
    store.getState().codeRead(codeFor(ELEVEN));
    store.getState().confirm();

    const teamId = savedIdOf(store);
    expect(stepOf(store)).toStrictEqual({ kind: "saved", teamId });
    expect(squad.getState().teams.map((t) => t.name)).toEqual([
      "Alevín A",
      "Cadete B",
    ]);
    expect(squad.getState().importFailure).toBeNull();
    const later = createSquadStore(db);
    later.getState().openTeam(teamId);
    expect(later.getState().team).toEqual({
      id: teamId,
      name: "Alevín A",
      category: "2014",
      defaultFormat: 6,
    });
    expect(teamsOnDevice(db)[1]).toStrictEqual(ELEVEN);
  });
});

describe("import session, a code that cannot be imported", () => {
  it.each([
    ["a web address", WEB_ADDRESS],
    ["an empty text", ""],
    ["a damaged code", DAMAGED],
    ["a code with a player numbered «07»", NUMBER_07],
    ["the prefix alone", "PLANPER:"],
    ["a code of 5 periods", codeOf('["Alevín A","",5,[]]')],
  ])(
    "RF-121 E-084 E-085: %s keeps reading with notATeam, without reading the list of teams or writing",
    (_case, text) => {
      const { db, squad, store } = deviceWith("Alevín A");
      const before = dumpOf(db);
      const squadBefore = squad.getState();
      const reads = spyOnListReads();
      const writes = spyOnRepositoryWrites();
      store.getState().codeRead(text);
      expect(stepOf(store)).toStrictEqual(NOT_A_TEAM);
      expect(reads).not.toHaveBeenCalled();
      expect(writes.calls()).toEqual([]);
      expect(squad.getState()).toBe(squadBefore);
      expect(dumpOf(db)).toEqual(before);
    },
  );

  it.each([VERSION_2, "PLANPER:99:whatever it holds"])(
    "RF-122 E-086: «%s» keeps reading with newerVersion, without reading the list of teams or writing",
    (text) => {
      const { db, squad, store } = deviceWith("Alevín A");
      const before = dumpOf(db);
      const reads = spyOnListReads();
      store.getState().codeRead(text);
      expect(stepOf(store)).toStrictEqual(NEWER);
      expect(reads).not.toHaveBeenCalled();
      expect(squad.getState().importFailure).toBeNull();
      expect(dumpOf(db)).toEqual(before);
    },
  );

  it("RF-121 RF-122 E-084 E-086: the message stays, each unreadable code giving its own, with no timer, until a code that can be imported is read", () => {
    jest.useFakeTimers();
    const { store } = deviceWith();
    const { codeRead } = store.getState();
    codeRead(WEB_ADDRESS);
    codeRead("https://example.org");
    expect(stepOf(store)).toStrictEqual(NOT_A_TEAM);
    codeRead(VERSION_2);
    expect(stepOf(store)).toStrictEqual(NEWER);
    codeRead(VERSION_2);
    expect(stepOf(store)).toStrictEqual(NEWER);
    codeRead(WEB_ADDRESS);
    expect(stepOf(store)).toStrictEqual(NOT_A_TEAM);

    jest.advanceTimersByTime(600_000);
    expect(stepOf(store)).toStrictEqual(NOT_A_TEAM);
    codeRead(VERSION_2);
    jest.advanceTimersByTime(600_000);
    expect(stepOf(store)).toStrictEqual(NEWER);
    expect(jest.getTimerCount()).toBe(0);

    codeRead(codeFor(ELEVEN));
    expect(stepOf(store)).toStrictEqual({
      kind: "summary",
      name: "Alevín A",
      playerCount: 11,
    });
  });

  it.each([
    ["1 MB of text", "a".repeat(1_048_576)],
    ["1 MB that starts like a code", `PLANPER:1:${"0".repeat(1_048_576)}`],
    ["NUL characters", "\u0000\u0000PLANPER:\u0000"],
    ["spaces only", "      "],
    ["emoji", "🏀".repeat(200)],
  ])("RF-121: %s gives notATeam and no exception", (_case, text) => {
    const { store } = deviceWith();
    expect(() => store.getState().codeRead(text)).not.toThrow();
    expect(stepOf(store)).toStrictEqual(NOT_A_TEAM);
  });
});

describe("import session, its source and its state", () => {
  it("RF-118 RF-121: it imports no react-native or interface, sets no timer and logs nothing", () => {
    const source = readFileSync("src/state/team-import-store.ts", "utf8");
    expect(source).not.toMatch(
      /["'](react-native|(@\/|\.\.\/)(ui|app))(\/[^"']*)?["']/,
    );
    expect(source).not.toMatch(/\b(setTimeout|setInterval)\s*\(/);
    expect(source).not.toMatch(/\bconsole\s*\./);
  });

  it("RF-118 RF-121: neither the text read nor the players received are in the state, in any step", () => {
    const { store } = deviceWith("Alevín A");
    const code = codeFor(ELEVEN);
    const expectHidden = (kind: string) => {
      expect(stepOf(store).kind).toBe(kind);
      const state = JSON.stringify(store.getState());
      for (const secret of ["PLANPER", "fbm.es", "Mateo", "Matea"]) {
        expect(state).not.toContain(secret);
      }
    };
    store.getState().codeRead(WEB_ADDRESS);
    expectHidden("reading");
    store.getState().codeRead(DAMAGED);
    expectHidden("reading");
    store.getState().codeRead(code);
    expectHidden("nameInUse");
    store.getState().confirm();
    expectHidden("saved");
  });
});
