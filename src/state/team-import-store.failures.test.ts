// T013: what the import session does when the device fails (RF-126, E-090, E-099, D115, D116, R1):
// the step is `failed`, the squad store is told which failure the list of teams reports, nothing is
// written and nothing is read again. The failures are real SQLite: triggers, renamed tables and a
// stored row the app cannot read.
import { sql } from "drizzle-orm";
import {
  allowWrites,
  breakReads,
  failWrites,
} from "../../tests/support/squad-fixtures";
import {
  codeFor,
  deviceWith,
  ELEVEN,
  spyOnListReads,
  stepOf,
} from "../../tests/support/team-import-fixtures";
import type { Device } from "../../tests/support/team-import-fixtures";
import {
  dumpOf,
  mendReads,
  spyOnConsole,
  spyOnRepositoryWrites,
} from "../../tests/support/team-share-fixtures";

afterEach(() => {
  jest.restoreAllMocks();
});

const FAILED = { kind: "failed" };

/** A device whose code of ELEVEN opens that question, with the list loaded and no failure yet. */
function deviceAt(kind: "summary" | "nameInUse") {
  const device = deviceWith(kind === "summary" ? "Cadete B" : "Alevín A");
  device.squad.getState().loadTeams();
  return {
    ...device,
    before: dumpOf(device.db),
    teams: device.squad.getState().teams,
  };
}

/** After a failure nothing moves: not with the same code, confirm or cancel. */
function expectStopped({ db, store }: Device): void {
  const step = stepOf(store);
  const dump = dumpOf(db);
  const listener = jest.fn();
  store.subscribe(listener);
  const reads = spyOnListReads();
  store.getState().codeRead(codeFor(ELEVEN));
  store.getState().confirm();
  store.getState().cancel();
  expect(stepOf(store)).toBe(step);
  expect(listener).not.toHaveBeenCalled();
  expect(reads).not.toHaveBeenCalled();
  expect(dumpOf(db)).toEqual(dump);
}

describe("import session, the save fails", () => {
  it.each([
    ["summary", "teams"],
    ["summary", "players"],
    ["nameInUse", "teams"],
    ["nameInUse", "players"],
  ] as const)(
    "RF-126 E-090: from the %s step, a failing insert into %s gives failed and saveFailed, and nothing is created, even once the device recovers",
    (kind, table) => {
      const at = deviceAt(kind);
      const logged = spyOnConsole();
      at.store.getState().codeRead(codeFor(ELEVEN));
      failWrites(at.db, table, "INSERT");
      at.store.getState().confirm();

      expect(stepOf(at.store)).toStrictEqual(FAILED);
      expect(at.squad.getState().importFailure).toBe("saveFailed");
      expect(at.squad.getState().teams).toBe(at.teams);
      expect(dumpOf(at.db)).toEqual(at.before);
      expect(logged()).toBe(0);

      allowWrites(at.db, table, "INSERT");
      expectStopped(at);
      expect(dumpOf(at.db)).toEqual(at.before);
    },
  );

  it("RF-126 E-090: the list cannot be read just before the write: failed with saveFailed, not readFailed, and nothing written", () => {
    const at = deviceAt("summary");
    at.store.getState().codeRead(codeFor(ELEVEN));
    const writes = spyOnRepositoryWrites();
    breakReads(at.db, "teams");
    at.store.getState().confirm();

    expect(stepOf(at.store)).toStrictEqual(FAILED);
    expect(at.squad.getState().importFailure).toBe("saveFailed");
    expect(writes.calls()).toEqual([]);
    mendReads(at.db, "teams");
    expect(dumpOf(at.db)).toEqual(at.before);
    expectStopped(at);
  });

  it("RF-126 E-090: a list that cannot be read before the write leaves no team, although writing would work", () => {
    const at = deviceAt("summary");
    at.store.getState().codeRead(codeFor(ELEVEN));
    at.db.run(sql`PRAGMA ignore_check_constraints = ON`);
    at.db.run(
      sql`INSERT INTO teams (name, category, default_format) VALUES ('Raro', NULL, 5)`,
    );
    at.db.run(sql`PRAGMA ignore_check_constraints = OFF`);
    const dump = dumpOf(at.db);
    at.store.getState().confirm();

    expect(stepOf(at.store)).toStrictEqual(FAILED);
    expect(at.squad.getState().importFailure).toBe("saveFailed");
    expect(dumpOf(at.db)).toEqual(dump);
  });
});

describe("import session, the list of teams cannot be read to check the name", () => {
  it.each(["summary", "nameInUse"] as const)(
    "RF-126 E-099: a code that would give the %s step gives failed and readFailed, writes nothing and is not read again",
    (kind) => {
      const at = deviceAt(kind);
      const writes = spyOnRepositoryWrites();
      const logged = spyOnConsole();
      const kinds: string[] = [];
      at.store.subscribe((state) => kinds.push(state.step.kind));
      breakReads(at.db, "teams");
      expect(() => at.store.getState().codeRead(codeFor(ELEVEN))).not.toThrow();

      expect(stepOf(at.store)).toStrictEqual(FAILED);
      expect(kinds).toEqual(["failed"]);
      expect(at.squad.getState().importFailure).toBe("readFailed");
      expect(at.squad.getState().teams).toBe(at.teams);
      expect(writes.calls()).toEqual([]);
      expect(logged()).toBe(0);
      mendReads(at.db, "teams");
      expect(dumpOf(at.db)).toEqual(at.before);
      expectStopped(at);
    },
  );
});
