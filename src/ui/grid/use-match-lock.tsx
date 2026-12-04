import { useFocusEffect, usePreventRemove } from "expo-router";
import { useCallback, useEffect } from "react";
import { BackHandler } from "react-native";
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
  const { show } = hint;
  // Leaving while locked is refused and shows the hint: the header back button and the iOS swipe
  // end in a pop that `usePreventRemove` stops (RF-103, RF-105).
  usePreventRemove(locked, show);
  // Android Back: while this screen is focused and locked the press is consumed here, before the
  // router's own listener, which would let the app close when this is the only route (P-09).
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        () => {
          if (!store.getState().locked) return false;
          show();
          return true;
        },
      );
      return () => subscription.remove();
    }, [store, show]),
  );
  return {
    locked,
    onLock: () => store.getState().lock(),
    onUnlock: () => store.getState().unlock(),
    onLockedPress: hint.show,
    hintVisible: hint.visible,
  };
}
