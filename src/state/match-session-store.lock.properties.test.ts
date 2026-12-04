// T012: the lock across whole sessions (RF-103, RF-109, RF-055), through the real session store on a
// real in-memory database, with the same random actions as match-session-store.sequences.properties
// .test.ts plus lock and unlock steps. While locked a step changes neither the grid, the history nor
// the database; lock and unlock change nothing but `locked`; and a lock and a question are never
// open together (E-063). The run count is the one of tests/setup/fast-check.ts.
import { assert, property } from "fast-check";
import type { MatchGrid } from "@/domain/grid";
import {
  mostStarters,
  savedGrid,
} from "../../tests/support/match-session-marks";
import { gridOf } from "../../tests/support/session-history-model";
import { sessionPlanArbitrary } from "../../tests/support/session-arbitraries";
import {
  reopenedStore,
  runPlan,
  type StepContext,
} from "../../tests/support/session-interpreter";

/** What the generator reached: a property that never gets here proves nothing. */
interface Reached {
  locks: number;
  refusedWhileLocked: number;
  lockRefusedByQuestion: number;
}

// lock() and unlock() read nothing and change nothing but `locked`: the same objects, the same flag.
function expectLockStep(
  { action, before, after }: StepContext,
  onDisk: MatchGrid,
  now: MatchGrid,
  reached: Reached,
): void {
  expect(after.grid).toBe(before.grid);
  expect(after.warnings).toBe(before.warnings);
  expect(after.view).toBe(before.view);
  expect(after.history).toBe(before.history);
  expect(after.saveFailed).toBe(before.saveFailed);
  expect(after.pending).toBe(before.pending);
  expect(now).toEqual(onDisk);
  // A lock is refused only while a question is open (E-063).
  const refused = action.type === "lock" && before.pending !== null;
  expect(after.locked).toBe(action.type === "lock" && !refused);
  reached.locks += action.type === "lock" && !refused ? 1 : 0;
  reached.lockRefusedByQuestion += refused ? 1 : 0;
}

// Any other step taken while locked is refused and touches nothing (RF-103).
function expectRefusedStep(
  { result, before, after }: StepContext,
  onDisk: MatchGrid,
  now: MatchGrid,
  reached: Reached,
): void {
  reached.refusedWhileLocked += 1;
  expect(after.locked).toBe(true);
  expect(result).toEqual({ kind: "unchanged" });
  expect(after.grid).toBe(before.grid);
  expect(after.history).toBe(before.history);
  expect(after.saveFailed).toBe(before.saveFailed);
  expect(after.pending).toBeNull();
  expect(now).toEqual(onDisk);
}

describe("match session, random sequences with the lock", () => {
  it("RF-103 RF-109 RF-055: a step taken while locked changes neither the grid, the history nor the database; lock and unlock change nothing else; locked and a pending question are never both set; no column goes above 5 X", () => {
    const reached: Reached = {
      locks: 0,
      refusedWhileLocked: 0,
      lockRefusedByQuestion: 0,
    };
    assert(
      property(sessionPlanArbitrary, (plan) => {
        let onDisk: MatchGrid | undefined;
        runPlan(plan, (step) => {
          const { action, before, after, session } = step;
          const now = savedGrid(session.db, session.matchId);
          // The first step starts unlocked, so `onDisk` is only read from the second one on.
          const previous = onDisk ?? now;
          expect(after.locked && after.pending !== null).toBe(false);
          if (action.type === "reopen") {
            expect(after.locked).toBe(false);
          } else if (action.type === "lock" || action.type === "unlock") {
            expectLockStep(step, previous, now, reached);
          } else if (before.locked) {
            expectRefusedStep(step, previous, now, reached);
          }
          expect(mostStarters(gridOf(after))).toBeLessThanOrEqual(5);
          onDisk = now;
        });
      }),
    );
    expect(reached.locks).toBeGreaterThan(0);
    expect(reached.refusedWhileLocked).toBeGreaterThan(0);
    expect(reached.lockRefusedByQuestion).toBeGreaterThan(0);
  }, 300_000);

  it("RF-108 RF-109: after every step a new store on the same database is unlocked and reads the grid the first one published", () => {
    assert(
      property(sessionPlanArbitrary, (plan) =>
        runPlan(plan, ({ session, after }) => {
          const fresh = reopenedStore(session).getState();
          expect(fresh.locked).toBe(false);
          expect(fresh.history).toEqual([]);
          expect(fresh.grid).toEqual(after.grid);
        }),
      ),
    );
  }, 300_000);
});
