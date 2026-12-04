// Steps of the tests of leaving a locked match screen (T017 of spec 002). This file holds no test
// calls. It adds to match-screen-lock.ts, match-screen-grid.ts and duplicate-grid.ts without
// changing them. Assumed screen (`/matches/<id>`): while locked, anything that would take the coach
// out of the match (the router's back, which is what the header back button and the iOS swipe end
// in, and the Android Back button) leaves the grid on top, still locked, and shows and announces
// the hint of T016. Jest has no native header: the header back button is not drawn, so its tint is
// read from the header config of the screen on top (`RNSScreenStackHeaderConfig`, prop `color`,
// which is `headerTintColor` or the navigator's default).
import { screen, waitFor } from "expo-router/testing-library";
import { AccessibilityInfo } from "react-native";

import es from "@/i18n/es.json";
import {
  HOLD_MS,
  holdUnlock,
  liftFinger,
  lockButtons,
} from "./match-screen-lock";

export const HINT = es.grid.lockedHint;

export const hintShown = (): boolean => screen.queryByText(HINT) !== null;

/** Replaces `announceForAccessibility` with a spy that does nothing; `jest.restoreAllMocks()` undoes it. */
export function spyOnAnnounce(): jest.SpyInstance {
  const announce = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
  announce.mockClear();
  announce.mockImplementation(() => undefined);
  return announce;
}

/** The tint of the header of the screen on top: `headerTintColor`, or the default when it is not set. */
export function headerTint(): unknown {
  const configs = screen.container.queryAll(
    (node) => node.type === "RNSScreenStackHeaderConfig",
  );
  const top = configs.at(-1);
  if (top === undefined) throw new Error("No header config on the screen");
  return top.props.color;
}

/** Holds «Desbloquear» for 2,000 ms and waits until «Bloquear» is back. */
export async function unlockByHolding(): Promise<void> {
  await holdUnlock(HOLD_MS, false);
  await waitFor(() => expect(lockButtons()).toHaveLength(1));
  await liftFinger();
}
