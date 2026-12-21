// T012: a failed import leaves memory and disk as they were (RF-126, E-090, rule 2 of tasks.md), and
// the failure that the list of teams reports (RF-126, E-090, E-099, R1). The failures are real
// SQLite: renamed tables, triggers and a stored row the app cannot read. Nothing is mocked; the
// spies on the repository writes let the real functions through.
import { sql } from "drizzle-orm";
import type { AppDatabase } from "@/data/database-types";
import type { ImportFailure } from "@/state/squad-team-import";
import {
  allowWrites,
  breakReads,
  failWrites,
  newSquad,
  teamNames,
} from "../../tests/support/squad-fixtures";
import { ALEVIN, USUAL_TEAM } from "../../tests/support/team-code-fixtures";
import {
  dumpOf,
  mendReads,
  saveSharedTeam,
  spyOnConsole,
  spyOnRepositoryWrites,
} from "../../tests/support/team-share-fixtures";

afterEach(() => {
  jest.restoreAllMocks();
});

const WRITE = "team-import-repository.ts:createTeamWithPlayers";

/** A device with «Cadete B», its list loaded, and everything a failed call must not touch. */
function device() {
  const { db, store } = newSquad();
  saveSharedTeam(db, { ...ALEVIN, name: "Cadete B" });
  store.getState().loadTeams();
  const listener = jest.fn();
  store.subscribe(listener);
  const before = { dump: dumpOf(db), state: store.getState() };
  return { db, store, listener, before };
}

/** The same memory (not one notification) and the same disk as before the call. */
function expectUntouched(at: ReturnType<typeof device>): void {
  expect(at.listener).not.toHaveBeenCalled();
  expect(at.store.getState()).toBe(at.before.state);
  expect(at.store.getState().importFailure).toBeNull();
  expect(dumpOf(at.db)).toEqual(at.before.dump);
}

function importUsual(at: ReturnType<typeof device>) {
  return at.store.getState().importTeam(USUAL_TEAM, USUAL_TEAM.name);
}

/** A row the list of teams cannot read, although a new team could still be written. */
function spoilTheList(db: AppDatabase): void {
  db.run(sql`PRAGMA ignore_check_constraints = ON`);
  db.run(
    sql`INSERT INTO teams (name, category, default_format) VALUES ('Raro', NULL, 5)`,
  );
  db.run(sql`PRAGMA ignore_check_constraints = OFF`);
}

describe("squad store, importTeam when the read before the write fails", () => {
  it("RF-126 E-090: it answers saveFailed without trying to write, logs nothing and leaves everything as it was", () => {
    const at = device();
    const spies = spyOnRepositoryWrites();
    const logged = spyOnConsole();
    breakReads(at.db, "teams");
    expect(importUsual(at)).toEqual({ kind: "saveFailed" });
    expect(spies.calls()).toEqual([]);
    expect(logged()).toBe(0);
    mendReads(at.db, "teams");
    expectUntouched(at);

    // The control: the spy does see the write of an import that works.
    expect(importUsual(at).kind).toBe("saved");
    expect(spies.calls().filter((call) => call === WRITE)).toHaveLength(1);
  });

  it("RF-126 E-090: the list is read first, so when it cannot be read no team is left on the disk, although writing would work", () => {
    const at = device();
    spoilTheList(at.db);
    const dump = dumpOf(at.db);
    expect(importUsual(at)).toEqual({ kind: "saveFailed" });
    expect(dumpOf(at.db)).toEqual(dump);
    expect(at.listener).not.toHaveBeenCalled();
    expect(at.store.getState()).toBe(at.before.state);
  });
});

describe("squad store, importTeam when the write fails", () => {
  it.each(["teams", "players"] as const)(
    "RF-126 E-090: a failing insert into %s answers saveFailed, leaves memory and disk as they were, and a retry saves one team",
    (table) => {
      const at = device();
      const logged = spyOnConsole();
      failWrites(at.db, table, "INSERT");
      expect(importUsual(at)).toEqual({ kind: "saveFailed" });
      expect(importUsual(at)).toEqual({ kind: "saveFailed" });
      expectUntouched(at);
      expect(logged()).toBe(0);

      allowWrites(at.db, table, "INSERT");
      expect(importUsual(at).kind).toBe("saved");
      expect(teamNames(at.store)).toEqual(["Alevín A", "Cadete B"]);
    },
  );

  it("RF-126 E-090: a failure on the 11th player leaves no team and none of the 10 before it", () => {
    const at = device();
    const eleventh = USUAL_TEAM.players[10]?.number;
    at.db.run(
      sql.raw(
        `CREATE TRIGGER refuse_one BEFORE INSERT ON players WHEN new.number = '${eleventh}' ` +
          `BEGIN SELECT RAISE(ABORT, 'disk full'); END`,
      ),
    );
    expect(importUsual(at)).toEqual({ kind: "saveFailed" });
    expectUntouched(at);
  });
});

describe("squad store, the failure that the list of teams reports", () => {
  it("RF-126: it starts as null, also after reading teams", () => {
    const { db, store } = newSquad();
    expect(store.getState().importFailure).toBeNull();
    const id = saveSharedTeam(db, ALEVIN);
    store.getState().loadTeams();
    store.getState().openTeam(id);
    expect(store.getState().importFailure).toBeNull();
  });

  it.each<ImportFailure>(["saveFailed", "readFailed"])(
    "RF-126 E-090 E-099: markImportFailure(«%s») sets that failure and clearImportFailure sets null again",
    (failure) => {
      const at = device();
      at.store.getState().markImportFailure(failure);
      expect(at.store.getState().importFailure).toBe(failure);
      at.store.getState().clearImportFailure();
      expect(at.store.getState().importFailure).toBeNull();
      expect(at.listener).toHaveBeenCalledTimes(2);
    },
  );

  it("RF-126 E-090 E-099: the second failure replaces the first, and clearing when there is none tells the screens nothing", () => {
    const at = device();
    at.store.getState().markImportFailure("saveFailed");
    at.store.getState().markImportFailure("readFailed");
    expect(at.store.getState().importFailure).toBe("readFailed");
    at.store.getState().markImportFailure("saveFailed");
    expect(at.store.getState().importFailure).toBe("saveFailed");
    at.store.getState().clearImportFailure();
    at.listener.mockClear();
    at.store.getState().clearImportFailure();
    expect(at.listener).not.toHaveBeenCalled();
    expect(at.store.getState().importFailure).toBeNull();
  });

  it("RF-126 E-090 E-099: marking and clearing write nothing and keep the list of teams, also with the database unreadable", () => {
    const at = device();
    const spies = spyOnRepositoryWrites();
    breakReads(at.db, "players");
    breakReads(at.db, "teams");
    at.store.getState().markImportFailure("readFailed");
    expect(at.store.getState().importFailure).toBe("readFailed");
    expect(at.store.getState().teams).toBe(at.before.state.teams);
    at.store.getState().markImportFailure("saveFailed");
    at.store.getState().clearImportFailure();
    expect(at.store.getState().importFailure).toBeNull();
    expect(spies.calls()).toEqual([]);
    mendReads(at.db, "teams");
    mendReads(at.db, "players");
    expect(dumpOf(at.db)).toEqual(at.before.dump);
  });
});
