// T012: isLocked, the guard the ten actions of the session start with (RF-103). It only reads the
// `locked` field of the state its host holds. The lock itself, through the real store, is in
// match-session-store.lock.test.ts.
import type { CallUpHost } from "@/state/match-session-call-up";
import { isLocked } from "@/state/match-session-lock";

const hostOf = (locked: boolean) =>
  ({ get: () => ({ locked }) }) as unknown as CallUpHost;

describe("isLocked", () => {
  it.each([true, false])(
    "RF-103: isLocked(host) answers %s when the host's state says locked is %s",
    (locked) => {
      expect(isLocked(hostOf(locked))).toBe(locked);
    },
  );
});
