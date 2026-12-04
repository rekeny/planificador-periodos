import { useStore } from "zustand";

import type { getMatchSessionStore } from "@/state/app-stores";

export interface MatchLock {
  readonly locked: boolean;
  readonly onLock: () => void;
  readonly onUnlock: () => void;
  // A press on anything blocked; the hint of T016 hangs from here, until then it shows nothing.
  readonly onLockedPress: () => void;
}

/** The lock of the match screen: `locked` from the session store and the two actions (RF-102, RF-106). */
export function useMatchLock(
  store: ReturnType<typeof getMatchSessionStore>,
): MatchLock {
  const locked = useStore(store, (state) => state.locked);
  return {
    locked,
    onLock: () => store.getState().lock(),
    onUnlock: () => store.getState().unlock(),
    onLockedPress: () => undefined,
  };
}
