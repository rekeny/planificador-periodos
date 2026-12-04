// Helpers of the lock tests of the match session (T012). This file holds no test calls. Expected API
// of the session store, on top of the earlier ones: the state field `locked: boolean` (memory only,
// false when a match is opened or closed) and the synchronous actions lock() and unlock(), which
// return nothing. While locked, ten actions answer `unchanged` and touch nothing (RF-103).
// "Reads and writes nothing" is checked with a spy on every function of the four repositories the
// session uses, so a new read or write added later is caught too.
import * as callUpRepository from "@/data/call-up-repository";
import * as gridRepository from "@/data/grid-repository";
import * as matchRepository from "@/data/match-repository";
import * as playerRepository from "@/data/player-repository";
import type { SaveResult } from "@/state/save-result";
import {
  savedCallUp,
  savedTeam,
  sessionWithBench,
} from "./match-session-call-up";
import { squadSpecs, writeMark } from "./match-session-fixtures";
import {
  allowMarkWrites,
  cellAt,
  failMarkWrites,
  snapshotOf,
} from "./match-session-marks";
import { reopened } from "./match-session-questions";

type Spied = Record<string, (...args: never[]) => unknown>;

/** Spies on every function the session could call in the data layer. Restore with jest.restoreAllMocks(). */
export function everyRepositorySpy(): Map<string, jest.SpyInstance> {
  const spies = new Map<string, jest.SpyInstance>();
  const modules = {
    "call-up": callUpRepository,
    grid: gridRepository,
    match: matchRepository,
    player: playerRepository,
  };
  for (const [label, module] of Object.entries(modules)) {
    for (const [name, value] of Object.entries(module)) {
      const writable =
        Object.getOwnPropertyDescriptor(module, name)?.writable === true;
      if (typeof value === "function" && writable) {
        // A spy that already exists (a second call in one test) starts counting again from zero.
        spies.set(
          `${label}.${name}`,
          jest.spyOn(module as Spied, name).mockClear(),
        );
      }
    }
  }
  return spies;
}

/** The repository functions that were called, with their number of calls: `{}` when nothing was. */
export function callsOf(spies: Map<string, jest.SpyInstance>) {
  return Object.fromEntries(
    [...spies]
      .filter(([, spy]) => spy.mock.calls.length > 0)
      .map(([name, spy]) => [name, spy.mock.calls.length]),
  );
}

/**
 * 10 players (row 0 is Ana), P1 with an X for rows 0 to 2, one overtime with an X for row 3, one
 * team player outside the call-up, one undo entry (a tap on row 6's P2), and the match open. With
 * `failedBefore` a tap on row 7's P1 fails to save first, so saveFailed is true. Rows are
 * positions of the call-up.
 */
export function busySession(failedBefore = false) {
  const session = sessionWithBench(squadSpecs(10), [["Reserva", "20"]], {
    overtimeCount: 1,
  });
  const { db, store, entryIds, matchId } = session;
  for (const row of [0, 1, 2]) {
    writeMark(db, entryIds[row] ?? 0, "P", 1, "starter");
  }
  writeMark(db, entryIds[3] ?? 0, "OT", 1, "starter");
  store.getState().openMatch(matchId);
  expect(store.getState().tapCell(cellAt(entryIds[6] ?? 0, "P2")).kind).toBe(
    "saved",
  );
  if (failedBefore) {
    failMarkWrites(db, "INSERT");
    store.getState().tapCell(cellAt(entryIds[7] ?? 0, "P1"));
    allowMarkWrites(db, "INSERT");
  }
  // The precondition of every test that uses it: one undo entry and the failure flag as asked.
  expect(store.getState().history).toHaveLength(1);
  expect(store.getState().saveFailed).toBe(failedBefore);
  expect(store.getState().locked).toBe(false);
  const bench = session.benched[0];
  if (bench === undefined)
    throw new Error("The team has no player outside the call-up");
  return { ...session, bench };
}
export type BusySession = ReturnType<typeof busySession>;

/** Everything a refused action must leave alone: state, database, call-up and team (RF-103). */
export function everythingOf(session: BusySession) {
  const { store, db, matchId, teamId } = session;
  const { pending, saveFailed, locked } = store.getState();
  return {
    ...snapshotOf(store, db, matchId),
    pending,
    saveFailed,
    locked,
    callUp: savedCallUp(db, matchId),
    team: savedTeam(db, teamId),
  };
}

/** What a new store on the same database reads: the app closed and opened again. */
export function afterRestart(session: BusySession) {
  return reopened(session.db, session.matchId).getState();
}

type Guarded = readonly [
  name: string,
  act: (session: BusySession) => SaveResult,
];

/** The ten actions that refuse to act while locked (RF-103), each aimed at something that works when free. */
export const GUARDED: readonly Guarded[] = [
  [
    "tapCell",
    ({ store, entryIds }) =>
      store.getState().tapCell(cellAt(entryIds[5] ?? 0, "P1")),
  ],
  [
    "openCellMenu",
    ({ store, entryIds }) =>
      store.getState().openCellMenu(cellAt(entryIds[0] ?? 0, "P1")),
  ],
  ["undo", ({ store }) => store.getState().undo()],
  ["addOvertime", ({ store }) => store.getState().addOvertime()],
  ["removeLastOvertime", ({ store }) => store.getState().removeLastOvertime()],
  ["addToCallUp", ({ store, bench }) => store.getState().addToCallUp(bench.id)],
  [
    "removeFromCallUp",
    ({ store, entryIds }) =>
      store.getState().removeFromCallUp(entryIds[9] ?? 0),
  ],
  [
    "createPlayerInMatch",
    ({ store }) =>
      store.getState().createPlayerInMatch({ name: "Marta", number: "50" }),
  ],
  ["changeFormat", ({ store }) => store.getState().changeFormat(8)],
  ["clearGrid", ({ store }) => store.getState().clearGrid()],
];
