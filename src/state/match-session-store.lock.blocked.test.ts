// T012: while the match is locked, ten actions of the session answer `unchanged` (RF-103): tapCell,
// openCellMenu, undo, addOvertime, removeLastOvertime, addToCallUp, removeFromCallUp,
// createPlayerInMatch, changeFormat and clearGrid. A refused action reads and writes nothing, pushes
// and drops no undo entry, leaves saveFailed as it was and never answers `invalid`. Real in-memory
// SQLite and the real domain; "reads and writes nothing" is a spy on every repository function, and
// also the proof of the failure tests below: every read and write fails, and nothing even tries
// (E-052, E-053, E-054). The lock itself is in match-session-store.lock.test.ts.
import { breakReads } from "../../tests/support/match-session-fixtures";
import {
  deactivatePlayer,
  failWrites,
} from "../../tests/support/match-session-call-up";
import {
  afterRestart,
  busySession,
  callsOf,
  everyRepositorySpy,
  everythingOf,
  GUARDED,
  type BusySession,
} from "../../tests/support/match-session-lock";
import {
  cellAt,
  failMarkWrites,
  failOvertimeWrites,
  savedOvertimes,
} from "../../tests/support/match-session-marks";

const UNCHANGED = { kind: "unchanged" };

afterEach(() => jest.restoreAllMocks());

/** A session locked after the setup of busySession, with its state taken once locked. */
function locked(failedBefore = false) {
  const session = busySession(failedBefore);
  session.store.getState().lock();
  expect(session.store.getState().locked).toBe(true);
  return session;
}

/** Calls `act` on the locked session and checks that nothing was read, written or changed. */
function expectRefused(
  session: BusySession,
  act: (session: BusySession) => unknown,
) {
  const before = everythingOf(session);
  const spies = everyRepositorySpy();
  expect(act(session)).toEqual(UNCHANGED);
  expect(callsOf(spies)).toEqual({});
  expect(everythingOf(session)).toEqual(before);
  expect(session.store.getState().locked).toBe(true);
}

describe("match session, the ten guarded actions while locked", () => {
  it.each(
    GUARDED.flatMap(([name, act]) =>
      [false, true].map((failed): [string, boolean, typeof act] => [
        name,
        failed,
        act,
      ]),
    ),
  )(
    "RF-103 E-052: %s (saveFailed was %s) is unchanged, reads and writes nothing, pushes and drops no undo entry and leaves saveFailed as it was",
    (_name, failedBefore, act) => {
      const session = locked(failedBefore);
      expectRefused(session, act);
      expect(session.store.getState().saveFailed).toBe(failedBefore);
      expect(session.store.getState().history).toHaveLength(1);
      // A new store on the same database reads exactly what the first one holds.
      const fresh = afterRestart(session);
      expect(fresh.grid).toEqual(session.store.getState().grid);
    },
  );
});

describe("match session, locked: odd data", () => {
  it("RF-103 E-054: with an overtime and a history, undo, addOvertime and removeLastOvertime are unchanged: one overtime, the same history", () => {
    const session = locked();
    const { store, db, matchId } = session;
    const history = store.getState().history;
    expect(savedOvertimes(db, matchId)).toBe(1);
    for (const act of [
      () => store.getState().undo(),
      () => store.getState().addOvertime(),
      () => store.getState().removeLastOvertime(),
    ]) {
      expectRefused(session, act);
    }
    expect(store.getState().grid?.overtimeCount).toBe(1);
    expect(savedOvertimes(db, matchId)).toBe(1);
    expect(store.getState().history).toBe(history);
  });

  it("RF-103: addToCallUp and removeFromCallUp with ids that exist and with ids that do not are always unchanged, never invalid", () => {
    const session = locked();
    const { store, bench, entryIds } = session;
    for (const playerId of [bench.id, 987_654, 0, -1]) {
      expectRefused(session, () => store.getState().addToCallUp(playerId));
    }
    for (const entryId of [entryIds[9] ?? 0, entryIds[0] ?? 0, 987_654, 0]) {
      expectRefused(session, () => store.getState().removeFromCallUp(entryId));
    }
  });

  it("RF-103: createPlayerInMatch with valid and with invalid input is unchanged, not `invalid`", () => {
    const session = locked();
    const { store } = session;
    for (const input of [
      { name: "Marta", number: "50" },
      { name: "", number: "7" },
      { name: "   ", number: "" },
      { name: "Marta", number: "1000" },
    ]) {
      expectRefused(session, () => store.getState().createPlayerInMatch(input));
    }
  });

  it("RF-103: changeFormat to the same format and to each other one is unchanged and the format stays 6", () => {
    const session = locked();
    const { store } = session;
    for (const format of [6, 4, 8] as const) {
      expectRefused(session, () => store.getState().changeFormat(format));
    }
    expect(store.getState().grid?.format).toBe(6);
  });

  it("RF-103 E-053: a long press on Ana's X in P1 is unchanged and no menu opens; on an empty cell and on a cell that does not exist too", () => {
    const session = locked();
    const { store, entryIds } = session;
    for (const cell of [
      cellAt(entryIds[0] ?? 0, "P1"),
      cellAt(entryIds[5] ?? 0, "P4"),
      cellAt(987_654, "P1"),
      cellAt(entryIds[0] ?? 0, "P9"),
    ]) {
      expectRefused(session, () => store.getState().openCellMenu(cell));
      expect(store.getState().pending).toBeNull();
    }
  });

  it("RF-103: clearGrid with marks and tapCell on a cell that does not exist are unchanged and keep every mark", () => {
    const session = locked();
    const { store } = session;
    expectRefused(session, () => store.getState().clearGrid());
    expectRefused(session, () =>
      store.getState().tapCell(cellAt(987_654, "P1")),
    );
    expect(Object.keys(store.getState().grid?.marks ?? {})).toHaveLength(5);
  });
});

describe("match session, locked: what still works", () => {
  it("RF-103: refreshCandidates() still works while locked, and does not unlock", () => {
    const { store, db, bench } = locked();
    expect(store.getState().view?.playersToAdd.map((p) => p.id)).toEqual([
      bench.id,
    ]);
    deactivatePlayer(db, bench.id);
    store.getState().refreshCandidates();
    expect(store.getState().view?.playersToAdd).toEqual([]);
    expect(store.getState().locked).toBe(true);
  });

  it("RF-103: the answers to a question, with nothing pending, are unchanged as before and leave the lock on", () => {
    const session = locked();
    const { store, entryIds } = session;
    const answers = [
      () => store.getState().answerSub(),
      () => store.getState().answerStarter(),
      () => store.getState().chooseReplaced(entryIds[0] ?? 0),
      () => store.getState().confirmRemove(),
      () => store.getState().chooseCellMenuOption("sub"),
    ];
    for (const answer of answers) {
      expectRefused(session, answer);
    }
    store.getState().cancelQuestion();
    expect(store.getState().pending).toBeNull();
    expect(store.getState().locked).toBe(true);
  });
});

/** Every write of the session fails and the players cannot be read, as on a full or broken device. */
function armTraps({ db }: BusySession) {
  failMarkWrites(db, "INSERT");
  failMarkWrites(db, "DELETE");
  failWrites(db, "call_up_entries", "INSERT");
  failWrites(db, "call_up_entries", "DELETE");
  failWrites(db, "players", "INSERT");
  failOvertimeWrites(db);
  breakReads(db, "players");
}

describe("match session, locked: mistakes", () => {
  it("RF-103: with every write failing and the players unreadable, a locked action is unchanged and saveFailed stays false: nothing was attempted", () => {
    // The control: the same traps on an unlocked session make a tap fail, so they are armed.
    const control = busySession();
    armTraps(control);
    expect(
      control.store.getState().tapCell(cellAt(control.entryIds[5] ?? 0, "P1")),
    ).toEqual({ kind: "saveFailed" });
    const session = locked();
    armTraps(session);
    for (const [, act] of GUARDED) {
      expect(act(session)).toEqual(UNCHANGED);
      expect(session.store.getState().saveFailed).toBe(false);
    }
    expect(session.store.getState().locked).toBe(true);
    expect(session.store.getState().history).toHaveLength(1);
  });
});
