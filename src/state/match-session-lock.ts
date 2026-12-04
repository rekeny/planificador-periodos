import type { CallUpHost } from "@/state/match-session-call-up";
import type { MatchSessionState } from "@/state/match-session-store";

type Actions = Pick<MatchSessionState, "lock" | "unlock">;

/** True while the match screen is locked: the guard every changing action starts with (RF-103). */
export function isLocked(host: CallUpHost): boolean {
  return host.get().locked;
}

/**
 * The lock is memory only (RF-108): it reads and writes no database, and publishes no grid, warnings,
 * view or history (RF-109). It is refused while a question is open or the session is not open (E-063).
 */
export function createLockActions(host: CallUpHost): Actions {
  return {
    lock() {
      const { status, pending, locked } = host.get();
      if (status === "open" && pending === null && !locked) {
        host.set({ locked: true });
      }
    },
    unlock() {
      if (host.get().locked) {
        host.set({ locked: false });
      }
    },
  };
}
