// T009b: a failure at each step of deleting a team that has players who are in another team
// (RF-142, RF-082). Failures of the deletes are real SQLite triggers; the failure of the read is a
// spy that throws once on the first `select`, whether it is made on the database or on the
// transaction. Nothing of the repository is replaced, so a delete that stays half done shows.
import { deleteTeam, getTeam } from "@/data/team-repository";
import type { AppDatabase } from "@/data/database-types";
import { failureOf } from "../../tests/data/schema-fixtures";
import {
  dump,
  playerNames,
  sharedWorld,
  teamsOfPlayer,
} from "../../tests/data/shared-delete-fixtures";
import {
  allowDeletesOf,
  failDeletesOf,
  rowsOfTeam,
} from "../../tests/data/team-delete-fixtures";

/** The next `select`, on the database or on a transaction it opens, throws this error once. */
function failNextSelect(db: AppDatabase, error: Error): () => void {
  let armed = true;
  const fail = () => {
    if (!armed) return undefined;
    armed = false;
    throw error;
  };
  const real = db.transaction.bind(db) as (
    body: (tx: unknown) => unknown,
    config?: unknown,
  ) => unknown;
  const selectSpy = jest.spyOn(db, "select").mockImplementation(fail as never);
  const transactionSpy = jest.spyOn(db, "transaction").mockImplementation(((
    body: (tx: object) => unknown,
    config?: unknown,
  ) =>
    real((tx) => {
      jest
        .spyOn(tx as object, "select" as never)
        .mockImplementation(fail as never);
      return body(tx as object);
    }, config)) as never);
  return () => {
    selectSpy.mockRestore();
    transactionSpy.mockRestore();
  };
}

describe("a failure halfway through deleting a team with shared players", () => {
  // S8
  it.each([
    "marks",
    "call_up_entries",
    "matches",
    "memberships",
    "players",
    "teams",
  ] as const)(
    "RF-142 RF-082: a failing delete of %s leaves every table, the shared player rows included, as it was, and deleting again removes the team whole",
    (table) => {
      const w = sharedWorld();
      const before = dump(w.db);
      failDeletesOf(w.db, table);
      expect(failureOf(() => deleteTeam(w.db, w.alevin))).toMatch(/disk full/);
      expect(dump(w.db)).toEqual(before);
      expect(teamsOfPlayer(w.db, w.juan)).toEqual([w.alevin, w.infantil]);

      allowDeletesOf(w.db, table);
      deleteTeam(w.db, w.alevin);
      expect(getTeam(w.db, w.alevin)).toBeUndefined();
      expect(rowsOfTeam(w.db, w.alevin).memberships).toEqual([]);
      expect(playerNames(w.db)).toEqual(["Juan", "Pepe"]);
      expect(teamsOfPlayer(w.db, w.juan)).toEqual([w.infantil]);
    },
  );

  // S9
  it("RF-142 RF-082: a throw in the read of the team's player IDs makes deleteTeam throw and changes nothing, and the next try deletes the team whole", () => {
    const w = sharedWorld();
    const before = dump(w.db);
    const restore = failNextSelect(w.db, new Error("read failed"));
    try {
      expect(() => deleteTeam(w.db, w.alevin)).toThrow("read failed");
    } finally {
      restore();
    }
    expect(dump(w.db)).toEqual(before);
    deleteTeam(w.db, w.alevin);
    expect(getTeam(w.db, w.alevin)).toBeUndefined();
    expect(playerNames(w.db)).toEqual(["Juan", "Pepe"]);
  });

  // S9
  it("RF-142 RF-082: when only the last step fails, deleting the players left in no team, the team's deletion is rolled back too", () => {
    const w = sharedWorld();
    const before = dump(w.db);
    failDeletesOf(w.db, "players");
    expect(failureOf(() => deleteTeam(w.db, w.alevin))).toMatch(/disk full/);
    expect(getTeam(w.db, w.alevin)).toBeDefined();
    expect(rowsOfTeam(w.db, w.alevin).matches).toHaveLength(2);
    expect(rowsOfTeam(w.db, w.alevin).memberships).toHaveLength(4);
    expect(dump(w.db)).toEqual(before);
  });
});
