// T013: the import session across several actions and across readers: one reading per code (D108),
// the same code on purpose twice (E-083), a reader that is dropped (RF-120, RF-130) and actions in the
// wrong step. The random sequences are in team-import-store.properties.test.ts.
import type { AppDatabase } from "@/data/database-types";
import { listPlayers } from "@/data/player-repository";
import type * as AppStores from "@/state/app-stores";
import { idOf } from "../../tests/support/squad-fixtures";
import {
  CADETE_B,
  codeFor,
  deviceWith,
  ELEVEN,
  savedIdOf,
  spyOnListReads,
  stepOf,
  VERSION_2,
  WEB_ADDRESS,
} from "../../tests/support/team-import-fixtures";
import { dumpOf } from "../../tests/support/team-share-fixtures";
import { createTestDatabase } from "../../tests/support/test-database";

const mockGate: { db: AppDatabase | undefined } = { db: undefined };

jest.mock("@/data/database", () => ({
  getDatabase: () => mockGate.db,
  openAppDatabase: () => Promise.resolve(),
}));

afterEach(() => {
  jest.restoreAllMocks();
});

describe("import session, sequences", () => {
  it("RF-121 RF-123: after a code that is not a team, a valid one gives the summary with no message, and cancel closes it", () => {
    const { store } = deviceWith();
    store.getState().codeRead(WEB_ADDRESS);
    store.getState().codeRead(codeFor(ELEVEN));
    expect(stepOf(store)).toStrictEqual({
      kind: "summary",
      name: "Alevín A",
      playerCount: 11,
    });
    store.getState().cancel();
    expect(stepOf(store)).toStrictEqual({ kind: "cancelled" });
  });

  it("RF-124 RF-127 E-083: the same code read by a new reader after each import creates «Cadete B», «(2)» and asks for «(3)», as separate teams", () => {
    const { db, squad, store, reader } = deviceWith();
    store.getState().codeRead(codeFor(CADETE_B));
    expect(stepOf(store).kind).toBe("summary");
    store.getState().confirm();

    const second = reader();
    second.getState().codeRead(codeFor(CADETE_B));
    expect(stepOf(second)).toStrictEqual({
      kind: "nameInUse",
      name: "Cadete B",
      newName: "Cadete B (2)",
    });
    second.getState().confirm();
    expect(savedIdOf(second)).not.toBe(savedIdOf(store));

    squad.getState().openTeam(savedIdOf(second));
    const juan = squad.getState().players.find((p) => p.name === "Juan");
    squad
      .getState()
      .updatePlayer(juan?.id ?? 0, { name: "Juanito", number: "7" });
    expect(
      listPlayers(db, idOf(db, "Cadete B")).map((p) => p.name),
    ).toStrictEqual(["Juan", "Ana"]);

    const third = reader();
    third.getState().codeRead(codeFor(CADETE_B));
    expect(stepOf(third)).toMatchObject({ newName: "Cadete B (3)" });
  });

  it("RF-118 E-083: the same code read twice in a row opens one question after one read of the list of teams", () => {
    const { store } = deviceWith("Cadete B");
    const reads = spyOnListReads();
    const listener = jest.fn();
    store.subscribe(listener);
    const { codeRead } = store.getState();
    codeRead(codeFor(ELEVEN));
    codeRead(codeFor(ELEVEN));
    expect(stepOf(store).kind).toBe("summary");
    expect(listener).toHaveBeenCalledTimes(1);
    expect(reads).toHaveBeenCalledTimes(1);
  });

  it.each([null, WEB_ADDRESS, VERSION_2])(
    "RF-118 RF-121: confirm and cancel while reading (after %s) change nothing, the message included",
    (text) => {
      const { db, squad, store } = deviceWith("Cadete B");
      if (text !== null) store.getState().codeRead(text);
      const step = stepOf(store);
      const before = dumpOf(db);
      const squadBefore = squad.getState();
      const listener = jest.fn();
      store.subscribe(listener);
      store.getState().confirm();
      store.getState().cancel();
      expect(stepOf(store)).toBe(step);
      expect(listener).not.toHaveBeenCalled();
      expect(squad.getState()).toBe(squadBefore);
      expect(dumpOf(db)).toEqual(before);
    },
  );

  it.each(["confirm", "cancel"] as const)(
    "RF-118: after %s, no code is read again, whatever it is",
    (action) => {
      const { db, store } = deviceWith();
      store.getState().codeRead(codeFor(ELEVEN));
      store.getState()[action]();
      const step = stepOf(store);
      const before = dumpOf(db);
      const reads = spyOnListReads();
      for (const text of [codeFor(ELEVEN), codeFor(CADETE_B), WEB_ADDRESS]) {
        store.getState().codeRead(text);
      }
      expect(stepOf(store)).toBe(step);
      expect(reads).not.toHaveBeenCalled();
      expect(dumpOf(db)).toEqual(before);
    },
  );
});

describe("import session, a reader that is left", () => {
  it.each([
    ["summary", "Cadete B"],
    ["nameInUse", "Alevín A"],
  ])(
    "RF-120 RF-130: dropped in the %s step without confirm, the device is as before and a new reader remembers nothing",
    (kind, existing) => {
      jest.resetModules();
      const stores = jest.requireActual<typeof AppStores>("@/state/app-stores");
      const db = createTestDatabase();
      mockGate.db = db;
      stores.getSquadStore().getState().createTeam({
        name: existing,
        category: null,
        defaultFormat: 6,
      });
      const before = dumpOf(db);
      const left = stores.newTeamImport();
      left.getState().codeRead(codeFor(ELEVEN));
      expect(stepOf(left).kind).toBe(kind);

      const next = stores.newTeamImport();
      expect(stepOf(next)).toStrictEqual({ kind: "reading", message: null });
      next.getState().confirm();
      expect(dumpOf(db)).toEqual(before);
      expect(stores.getSquadStore().getState().importFailure).toBeNull();
    },
  );
});
