// Counts the timers of the lock hint (T016 of spec 002). This file holds no test calls.
// `jest.getTimerCount()` also counts the timers the testing library starts on every `act`, so it
// cannot tell how many timers the hint holds. This watches `setTimeout` and `clearTimeout` and
// counts only the calls of exactly 3,000 ms (the time the hint stays, RF-105) that were not cleared
// and whose time has not come. Call it after `jest.useFakeTimers()` and, in a screen test, after `openPlan`:
// `renderRouter` calls `jest.useFakeTimers()` again, which replaces the two functions. `jest.restoreAllMocks()`
// puts them back, and must run before `jest.useRealTimers()`.
export const HINT_MS = 3000;

export function watchHintTimers(): { pending: () => number } {
  const made: { id: unknown; due: number }[] = [];
  const cleared = new Set<unknown>();
  const realSet = globalThis.setTimeout;
  const realClear = globalThis.clearTimeout;
  jest.spyOn(globalThis, "setTimeout").mockImplementation(((
    handler: Parameters<typeof setTimeout>[0],
    ms?: number,
  ) => {
    const id: unknown = realSet(handler, ms);
    if (ms === HINT_MS) made.push({ id, due: Date.now() + HINT_MS });
    return id;
  }) as unknown as typeof setTimeout);
  jest.spyOn(globalThis, "clearTimeout").mockImplementation(((id: unknown) => {
    cleared.add(id);
    realClear(id as Parameters<typeof clearTimeout>[0]);
  }) as unknown as typeof clearTimeout);
  return {
    pending: () =>
      made.filter((timer) => !cleared.has(timer.id) && timer.due > Date.now())
        .length,
  };
}
