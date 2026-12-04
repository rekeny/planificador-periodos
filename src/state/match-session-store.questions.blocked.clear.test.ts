// T010, clearGrid joins the blocked-actions tests (RF-089, RF-094, D78, E-065, D3-7 of spec 001): with
// a question pending (each of the four kinds) it answers `unchanged`, reads and writes nothing, pushes
// no undo entry, leaves saveFailed as it was and leaves the question open; once the question is
// cancelled it clears. Without an open match it is unchanged too. The setup repeats the one of
// match-session-store.questions.blocked.menu.test.ts on purpose: a shared helper would go in tests/support/.
import {
  expectNoRepositoryCall,
  repositorySpies,
} from "../../tests/support/match-session-clear";
import {
  allowMarkWrites,
  cellAt,
  failMarkWrites,
  fillColumn,
  openedSession,
  savedMarks,
  snapshotOf,
} from "../../tests/support/match-session-marks";
import { sessionWith } from "../../tests/support/match-session-fixtures";
import {
  FULL_P2,
  P3_WITH_SUB,
} from "../../tests/support/match-session-questions";

const UNCHANGED = { kind: "unchanged" };

afterEach(() => jest.restoreAllMocks());

type Kind =
  "subOrStarter" | "chooseReplaced" | "confirmRemoveStarter" | "cellMenu";
const KINDS: Kind[] = [
  "subOrStarter",
  "chooseReplaced",
  "confirmRemoveStarter",
  "cellMenu",
];

/**
 * 8 players, P2 with 5 X (rows 1 to 5), P3 with 5 X (rows 0 to 4) and a circled X (row 5), one
 * overtime with Ana's X, one undo entry (a tap on row 6's P1), then the question of `kind` open. With
 * `failedBefore` the tap on row 7's P1 before the question fails to save, so saveFailed is true.
 */
function questionOpen(kind: Kind, failedBefore: boolean) {
  const session = openedSession(
    8,
    [...FULL_P2, ...P3_WITH_SUB, ...fillColumn("OT1", [0])],
    { overtimeCount: 1 },
  );
  const { store, db, entryIds } = session;
  store.getState().tapCell(cellAt(entryIds[6] ?? 0, "P1"));
  if (failedBefore) {
    failMarkWrites(db, "INSERT");
    store.getState().tapCell(cellAt(entryIds[7] ?? 0, "P1"));
    allowMarkWrites(db, "INSERT");
  }
  const ana = cellAt(entryIds[0] ?? 0, "P2");
  const eva = entryIds[4] ?? 0;
  const open: Record<Kind, () => void> = {
    subOrStarter: () => store.getState().tapCell(ana),
    chooseReplaced: () => {
      store.getState().tapCell(ana);
      store.getState().answerStarter();
    },
    confirmRemoveStarter: () => store.getState().tapCell(cellAt(eva, "P3")),
    cellMenu: () => store.getState().openCellMenu(cellAt(eva, "P2")),
  };
  open[kind]();
  // The precondition of every test below: the question is open and the history has its one entry.
  expect(store.getState().pending?.kind).toBe(kind);
  expect(store.getState().history).toHaveLength(1);
  expect(store.getState().saveFailed).toBe(failedBefore);
  return session;
}

function stateOf({ store, db, matchId }: ReturnType<typeof questionOpen>) {
  const { pending, saveFailed } = store.getState();
  return { ...snapshotOf(store, db, matchId), pending, saveFailed };
}

describe("match session, clearGrid while a question is pending", () => {
  it.each(KINDS)(
    "RF-089 E-065: with %s open clearGrid is unchanged, reads and writes nothing, and the question is still open",
    (kind) => {
      const session = questionOpen(kind, false);
      const before = stateOf(session);
      const spies = repositorySpies();
      expect(session.store.getState().clearGrid()).toEqual(UNCHANGED);
      expectNoRepositoryCall(spies);
      expect(stateOf(session)).toEqual(before);
      expect(session.store.getState().pending?.kind).toBe(kind);
      expect(session.store.getState().view?.canClearGrid).toBe(true);
    },
  );

  it.each(KINDS)(
    "RF-089 E-065 RF-085: with %s open after a failed save, clearGrid is unchanged and saveFailed stays true",
    (kind) => {
      const session = questionOpen(kind, true);
      const before = stateOf(session);
      expect(session.store.getState().clearGrid()).toEqual(UNCHANGED);
      expect(stateOf(session)).toEqual(before);
      expect(session.store.getState().saveFailed).toBe(true);
      expect(session.store.getState().pending?.kind).toBe(kind);
    },
  );

  it.each(KINDS)(
    "RF-089 E-065: after cancelQuestion with %s open the clear works: no mark left, in memory and on disk, and one more undo entry",
    (kind) => {
      const session = questionOpen(kind, false);
      const { store, db, matchId } = session;
      store.getState().cancelQuestion();
      expect(store.getState().pending).toBeNull();
      expect(store.getState().clearGrid()).toEqual({ kind: "saved" });
      expect(store.getState().grid?.marks).toEqual({});
      expect(savedMarks(db, matchId)).toEqual([]);
      expect(store.getState().history).toHaveLength(2);
    },
  );
});

describe("match session, clearGrid without an open match", () => {
  it("RF-094: a closed store, a match that does not exist and a match closed again answer unchanged and call no repository", () => {
    const { store, matchId } = sessionWith([["Ana", "1"]]);
    const spies = repositorySpies();
    const refused = () => {
      spies.reads.mockClear();
      spies.writes.mockClear();
      expect(store.getState().clearGrid()).toEqual(UNCHANGED);
      expectNoRepositoryCall(spies);
    };
    refused();
    store.getState().openMatch(987_654);
    expect(store.getState().status).toBe("notFound");
    refused();
    store.getState().openMatch(matchId);
    store.getState().closeMatch();
    expect(store.getState().status).toBe("closed");
    refused();
    expect(store.getState().history).toEqual([]);
  });

  it("RF-094: two clearGrid calls in a row give saved and then unchanged, with one undo entry", () => {
    const { store } = openedSession(8, fillColumn("P1", [0, 1, 2]));
    expect(store.getState().clearGrid()).toEqual({ kind: "saved" });
    const spies = repositorySpies();
    expect(store.getState().clearGrid()).toEqual(UNCHANGED);
    expectNoRepositoryCall(spies);
    expect(store.getState().history).toHaveLength(1);
  });
});
