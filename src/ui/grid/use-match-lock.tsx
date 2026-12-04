import { useEffect } from "react";
import { useStore } from "zustand";

import { useLockHint } from "@/ui/grid/lock-hint";
import type { getMatchSessionStore } from "@/state/app-stores";

export interface MatchLock {
  readonly locked: boolean;
  readonly onLock: () => void;
  readonly onUnlock: () => void;
  // A press on anything blocked: it shows the hint on how to unlock (RF-105).
  readonly onLockedPress: () => void;
  readonly hintVisible: boolean;
}

/** The lock of the match screen: `locked` from the session store and the two actions (RF-102, RF-106). */
export function useMatchLock(
  store: ReturnType<typeof getMatchSessionStore>,
): MatchLock {
  const locked = useStore(store, (state) => state.locked);
  const hint = useLockHint();
  const { hide } = hint;
  // Unlocking takes the hint away at once (RF-105, RF-106).
  useEffect(() => {
    if (!locked) hide();
  }, [locked, hide]);
  return {
    locked,
    onLock: () => store.getState().lock(),
    onUnlock: () => store.getState().unlock(),
    onLockedPress: hint.show,
    hintVisible: hint.visible,
  };
}
