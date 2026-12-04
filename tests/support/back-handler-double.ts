// Test double of the Android Back button (T017 of spec 002). This file holds no test calls. Jest runs
// as iOS, where React Native's `BackHandler.addEventListener` does nothing and returns a
// subscription that removes nothing, so no `hardwareBackPress` listener could ever be called. This
// replaces `addEventListener` with a version that records the listeners (the ones of the app and
// the one of Expo Router's `useBackButton`, which registers at the root) and `press()` presses Back
// as Android does: the last registered listener first, stopping at the first one that returns
// `true`; if none does, the system closes the app (`exited`). Call `installBackHandlerDouble()` in
// the test, before the screens are rendered: a listener registered before it is not seen. It spies
// on `BackHandler`, so `jest.restoreAllMocks()` in `afterEach` puts the real one back.
import { act } from "@testing-library/react-native";
import { BackHandler } from "react-native";

type Listener = () => boolean | undefined;

export interface BackPress {
  /** What each listener that was called returned, in the order they were called. */
  readonly results: readonly boolean[];
  /** A listener returned `true`: the press was handled and the app stays open. */
  readonly consumed: boolean;
  /** No listener handled it: Android would close the app. */
  readonly exited: boolean;
}

export interface BackHandlerDouble {
  /** How many `hardwareBackPress` listeners are registered now. */
  readonly listeners: () => number;
  /** One press of the Android Back button or gesture, with the updates it causes. */
  readonly press: () => Promise<BackPress>;
}

export function installBackHandlerDouble(): BackHandlerDouble {
  const registered: Listener[] = [];
  jest.spyOn(BackHandler, "addEventListener").mockImplementation(((
    eventName: string,
    listener: Listener,
  ) => {
    if (eventName === "hardwareBackPress") registered.push(listener);
    return {
      remove: () => {
        const index = registered.indexOf(listener);
        if (index >= 0) registered.splice(index, 1);
      },
    };
  }) as unknown as typeof BackHandler.addEventListener);
  return {
    listeners: () => registered.length,
    press: async () => {
      const results: boolean[] = [];
      await act(async () => {
        for (const listener of [...registered].reverse()) {
          const handled = Boolean(listener());
          results.push(handled);
          if (handled) break;
        }
      });
      const consumed = results.includes(true);
      return { results, consumed, exited: !consumed };
    },
  };
}
