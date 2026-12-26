// T007 (S18, rule 2 of tasks.md): when the write of a membership fails, the squad store's addPlayer,
// setPlayerActive and importTeam and the match session's createPlayerInMatch answer saveFailed and
// leave memory and disk as they were (RF-082, RF-085). The failure is a real SQLite trigger on
// `memberships` (inserts and updates); nothing is mocked. The tests where the read before the
// write throws are the existing ones, green unchanged.
import { sql } from "drizzle-orm";
import type { AppDatabase } from "@/data/database-types";
import { expectMirror } from "../../tests/data/membership-mirror";
import {
  savedCallUp,
  savedTeam,
  sessionWithBench,
} from "../../tests/support/match-session-call-up";
import {
  addPlayers,
  ALEVIN,
  idOf,
  newSquad,
} from "../../tests/support/squad-fixtures";
import { USUAL_TEAM } from "../../tests/support/team-code-fixtures";
import { dumpOf } from "../../tests/support/team-share-fixtures";

function failMembershipWrites(db: AppDatabase): void {
  for (const operation of ["INSERT", "UPDATE"]) {
    db.run(
      sql.raw(
        `CREATE TRIGGER fail_${operation}_memberships BEFORE ${operation} ON memberships ` +
          `BEGIN SELECT RAISE(ABORT, 'disk full'); END`,
      ),
    );
  }
}

function allowMembershipWrites(db: AppDatabase): void {
  for (const operation of ["INSERT", "UPDATE"]) {
    db.run(sql.raw(`DROP TRIGGER fail_${operation}_memberships`));
  }
}

function playersOnDisk(db: AppDatabase): number {
  return (
    db.all<{ n: number }>(sql`select count(*) as n from players`)[0]?.n ?? -1
  );
}

/** «Alevín A» open with Juan 7 in a squad store, a listener on the store, and what a failure must not touch. */
function squadDevice() {
  const { db, store } = newSquad();
  store.getState().createTeam(ALEVIN);
  store.getState().loadTeams();
  store.getState().openTeam(idOf(db, ALEVIN.name));
  addPlayers(store, [["Juan", "7"]]);
  const listener = jest.fn();
  store.subscribe(listener);
  return { db, store, listener, state: store.getState(), dump: dumpOf(db) };
}

type Squad = ReturnType<typeof squadDevice>;

const SQUAD_ACTIONS: readonly (readonly [string, (at: Squad) => unknown])[] = [
  [
    "addPlayer",
    (at) => at.store.getState().addPlayer({ name: "Ana", number: "4" }),
  ],
  [
    "setPlayerActive",
    (at) =>
      at.store
        .getState()
        .setPlayerActive(at.store.getState().players[0]?.id ?? 0, false),
  ],
  [
    "importTeam",
    (at) => at.store.getState().importTeam(USUAL_TEAM, "Cadete B"),
  ],
];

describe("squad store, a membership write that fails", () => {
  it.each(SQUAD_ACTIONS)(
    "RF-082 RF-085: when the membership write of %s throws it answers saveFailed and leaves memory and disk as they were",
    (_name, act) => {
      const at = squadDevice();
      failMembershipWrites(at.db);
      expect(act(at)).toEqual({ kind: "saveFailed" });
      expect(at.listener).not.toHaveBeenCalled();
      expect(at.store.getState()).toBe(at.state);
      expect(dumpOf(at.db)).toEqual(at.dump);
    },
  );

  it.each(SQUAD_ACTIONS)(
    "RF-082 RF-085: after a failed membership write of %s the retry, with the device working again, saves it with its membership",
    (_name, act) => {
      const at = squadDevice();
      failMembershipWrites(at.db);
      act(at);
      allowMembershipWrites(at.db);
      expect(act(at)).toMatchObject({ kind: "saved" });
      expectMirror(at.db, playersOnDisk(at.db));
    },
  );
});

describe("match session, a membership write that fails", () => {
  const CALLED_UP = [
    ["Eva", "10"],
    ["Ana", "3"],
  ] as const;

  function opened() {
    const session = sessionWithBench(CALLED_UP, [["Carla", "5"]]);
    session.store.getState().openMatch(session.matchId);
    return session;
  }

  it("RF-035 RF-082 RF-085: createPlayerInMatch answers saveFailed and leaves no player, no membership, no entry and the view as it was", () => {
    const { store, db, matchId, teamId } = opened();
    const before = store.getState();
    const dump = dumpOf(db);
    failMembershipWrites(db);
    expect(
      store.getState().createPlayerInMatch({ name: "Nuria", number: "20" }),
    ).toEqual({ kind: "saveFailed" });
    expect(store.getState().saveFailed).toBe(true);
    expect(store.getState().view).toEqual(before.view);
    expect(store.getState().grid).toEqual(before.grid);
    expect(savedTeam(db, teamId)).toHaveLength(3);
    expect(savedCallUp(db, matchId)).toHaveLength(2);
    expect(dumpOf(db)).toEqual(dump);
  });

  it("RF-035 RF-082 RF-085: after a failed membership write the retry creates Nuria once, with her membership and her entry", () => {
    const { store, db, matchId, teamId } = opened();
    failMembershipWrites(db);
    expect(
      store.getState().createPlayerInMatch({ name: "Nuria", number: "20" }),
    ).toEqual({ kind: "saveFailed" });
    allowMembershipWrites(db);
    expect(
      store.getState().createPlayerInMatch({ name: "Nuria", number: "20" }),
    ).toEqual({ kind: "saved" });
    expect(savedTeam(db, teamId)).toHaveLength(4);
    expect(savedCallUp(db, matchId)).toHaveLength(3);
    expectMirror(db, 4);
  });
});
