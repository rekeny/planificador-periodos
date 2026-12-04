// Static checks of the two findings of the Codex review of phase 8 on the Maestro flow of the lock (spec 002,
// T019): F-C-02 (the hint asserted after each leaving attempt is the attempt's own, not the one left by an
// earlier press) and F-C-01 (E-057 proves a real scroll while locked: a cell that is off screen comes into
// view). Maestro is not run here; see s002-lock.test.ts for the rest of the flow.
import es from "@/i18n/es.json";
import { flowOf } from "../support/s002-flows";
import {
  ANA_PR3,
  BEA_P2,
  BEA_P6,
  EDGE_SWIPE,
  HINT,
  HOLD,
  OVERTIMES,
  UP_BUTTON,
  ana,
  overflowJourney,
  scrollJourney,
  swipeFrom,
  toScroll,
  toUndo,
  waitGone,
} from "../support/s002-lock-flow";
import { BACK, missingStep, notSee, see, tap } from "../support/us6-flow";

const flow = flowOf("002-lock.yaml");

describe("T019 Maestro flow of the lock: the findings F-C-01 and F-C-02 of the Codex review (spec 002, US4)", () => {
  it("F-C-02 RF-105 E-055: before each of the four leaving attempts the flow waits for the hint to be gone, so the hint it asserts is the one of that attempt", () => {
    expect(flow.present()).toBe(true);
    for (const platform of ["iOS", "Android"] as const) {
      const view = flow
        .steps()
        .filter((c) => c.platform === null || c.platform === platform)
        .filter((c) => !/^- runFlow:/.test(c.text));
      const attempts = view
        .map((c, index) => ({ c, index }))
        .filter(
          ({ c }) =>
            c.platform === platform &&
            (EDGE_SWIPE.test(c.text) ||
              c.text === BACK ||
              c.text === tap("Alevín A") ||
              c.text === tap(UP_BUTTON)),
        );
      expect(attempts).toHaveLength(2);
      for (const { index } of attempts) {
        expect({
          platform,
          before: waitGone(HINT).test(view[index - 1]?.text ?? ""),
        }).toEqual({ platform, before: true });
      }
    }
  });

  it("F-C-02 RF-105 E-055: the wait for the hint to go has a timeout longer than the 3 seconds the hint stays", () => {
    const waits = flow.commands().filter((line) => waitGone(HINT).test(line));
    expect(waits).toHaveLength(4);
    expect(waits.filter((line) => !/timeout: [5-9]\d{3}$/.test(line))).toEqual(
      [],
    );
  });

  it("F-C-01 RF-104 E-057: three overtimes are added after the holds and the undo, the screen is locked again, and nothing is scrolled before", () => {
    expect(
      missingStep([...toUndo, ...overflowJourney], flow.steps()),
    ).toBeNull();
    const all = flow.commands();
    const adds = all
      .map((line, index) => ({ line, index }))
      .filter(({ line }) => line === tap(es.grid.addOvertime));
    // One blocked press (E-054) and one blocked press while scrolling (E-057) bracket the three real ones.
    expect(adds).toHaveLength(OVERTIMES + 2);
    const firstHold = all.findIndex((line) => HOLD.test(line));
    const real = adds.slice(1, 1 + OVERTIMES).map(({ index }) => index);
    expect(real.every((index) => index > firstHold)).toBe(true);
    expect(all.filter((line) => line === tap(es.grid.lock))).toHaveLength(2);
    expect(all.filter((line) => /^- swipe:; direction:/.test(line))).toEqual(
      [],
    );
  });

  it("F-C-01 RF-104 E-057: locked, a cell that is off screen is not visible, one swipe that starts on a cell brings it into view, and the swipe back leaves the marks and the lock as they were", () => {
    expect(missingStep(toScroll, flow.steps())).toBeNull();
    expect(missingStep(scrollJourney, flow.steps())).toBeNull();
    const all = flow.commands();
    const lock = all.lastIndexOf(tap(es.grid.lock));
    const left = all.indexOf(swipeFrom(BEA_P2, "LEFT"));
    const right = all.indexOf(swipeFrom(BEA_P6, "RIGHT"));
    expect(lock).toBeGreaterThan(-1);
    expect(left).toBeGreaterThan(lock);
    expect(right).toBeGreaterThan(left);
    // Not visible at first, visible after the swipe, and nothing but that swipe moved the grid in between.
    const hidden = all.indexOf(notSee(ANA_PR3), lock);
    const shown = all.findIndex(
      (line, index) => index > left && see(ANA_PR3).test(line),
    );
    expect(hidden).toBeGreaterThan(lock);
    expect(hidden).toBeLessThan(left);
    expect(shown).toBeGreaterThan(left);
    expect(
      all
        .slice(hidden, shown)
        .filter((line) => /^- (?:swipe|scrollUntilVisible)/.test(line)),
    ).toEqual([swipeFrom(BEA_P2, "LEFT")]);
    // Back at the start it is off screen again and Ana's X is where it was.
    expect(all.indexOf(notSee(ANA_PR3), right)).toBeGreaterThan(right);
    expect(
      all.findIndex(
        (line, index) => index > right && see(ana("starter")).test(line),
      ),
    ).toBeGreaterThan(right);
    // The lock is never released between the lock and the end of the flow, and no swipe is a hold there.
    const locked = all.slice(lock);
    expect(locked.filter((line) => HOLD.test(line))).toEqual([]);
    expect(
      locked.filter(
        (line) =>
          /Desbloquear/.test(line) &&
          !line.includes("Mantén pulsado") &&
          !/^- assert(?:Not)?Visible: /.test(line),
      ),
    ).toEqual([]);
    expect(all.filter((line) => /^- swipe:; direction:/.test(line))).toEqual(
      [],
    );
  });
});
