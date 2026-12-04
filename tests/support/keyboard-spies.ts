// Spies of the keyboard tests of the forms inside a route (T072). This file holds no test calls.
// tests/app/form-scroll.keyboard.test.tsx uses them too. Jest has no real keyboard or layout, so a
// test gives the form keyboard events and a focused field laid out at chosen places, and reads the
// scroll the form asks for (RF-076, F-01, F-A1, SMALL-20).
import { Keyboard, ScrollView, TextInput } from "react-native";
import type { KeyboardEvent } from "react-native";

export const KEYBOARD_TOP = 600;
export const KEYBOARD_MARGIN = 16;

type Handler = (event: KeyboardEvent) => void;

/**
 * Records what the form listens to on `Keyboard`, so a test can send the events itself. `listening`
 * and `stopped` give the event names sorted, so they do not depend on the order of subscription.
 */
export function recordKeyboard(): {
  show: (screenY?: number) => void;
  hide: () => void;
  listening: () => string[];
  stopped: () => string[];
  removed: jest.Mock;
} {
  const handlers = new Map<string, Handler>();
  const removed = jest.fn();
  jest.spyOn(Keyboard, "addListener").mockImplementation((name, handler) => {
    handlers.set(name, handler as Handler);
    return {
      remove: () => {
        removed(name);
      },
    };
  });
  return {
    show: (screenY = KEYBOARD_TOP) => {
      handlers.get("keyboardDidShow")?.({
        endCoordinates: { screenY, screenX: 0, width: 1080, height: 400 },
      } as KeyboardEvent);
    },
    hide: () => {
      handlers.get("keyboardDidHide")?.({
        endCoordinates: { screenY: 2400, screenX: 0, width: 1080, height: 0 },
      } as KeyboardEvent);
    },
    listening: () => [...handlers.keys()].sort(),
    stopped: () => removed.mock.calls.map((call) => String(call[0])).sort(),
    removed,
  };
}

/** The scroll the form asks for. The ScrollView mock shares one `scrollTo` between tests, so it starts clean. */
export function watchScroll(): jest.SpyInstance {
  const spy = jest.spyOn(ScrollView.prototype, "scrollTo");
  spy.mockClear();
  return spy;
}

type Measured = (x: number, y: number, width: number, height: number) => void;

/**
 * Where things sit, in points. `formTop` is the top of the form's scroll area on the screen; the
 * focused field is drawn from `fieldScreenTop` on the screen and from `fieldContentTop` inside the
 * scrollable content. The form is really scrolled by `fieldContentTop - (fieldScreenTop - formTop)`,
 * whatever its scroll events said.
 */
export interface Layout {
  readonly formTop: number;
  readonly fieldScreenTop: number;
  readonly fieldContentTop: number;
  readonly fieldHeight?: number;
}

/**
 * Lays the form out as `layout` says and focuses the field. The ScrollView answers for its own
 * place on the screen, its content view (`getInnerViewRef`) for where the content starts on the
 * screen, and the field for where it is on the screen (`measureInWindow`) and inside that content
 * view (`measureLayout`).
 */
export function layOut(layout: Layout): void {
  const { formTop, fieldScreenTop, fieldContentTop } = layout;
  const height = layout.fieldHeight ?? 50;
  const formInWindow = (done: Measured): void => {
    done(0, formTop, 1080, 1600);
  };
  const content = {
    measureInWindow: (done: Measured) => {
      done(0, fieldScreenTop - fieldContentTop, 1080, 3000);
    },
  };
  jest
    .spyOn(ScrollView.prototype, "measureInWindow")
    .mockImplementation((...args: unknown[]) => {
      formInWindow(args[0] as Measured);
    });
  jest
    .spyOn(ScrollView.prototype, "getNativeScrollRef")
    .mockReturnValue({ measureInWindow: formInWindow });
  jest.spyOn(ScrollView.prototype, "getInnerViewRef").mockReturnValue(content);
  jest.spyOn(TextInput.State, "currentlyFocusedInput").mockReturnValue({
    measureInWindow: (done: Measured) => {
      done(0, fieldScreenTop, 300, height);
    },
    measureLayout: (
      relativeTo: unknown,
      onSuccess: Measured,
      onFail?: () => void,
    ) => {
      if (relativeTo === content) {
        onSuccess(0, fieldContentTop, 300, height);
      } else {
        onFail?.();
      }
    },
  } as never);
}

/**
 * The field the coach is typing in, drawn from `top` down for `height` points, in a form whose
 * scroll area starts at the top of the screen and is not scrolled: the field's place in the
 * content is its place on the screen.
 */
export function focusFieldAt(top: number, height = 50): void {
  layOut({
    formTop: 0,
    fieldScreenTop: top,
    fieldContentTop: top,
    fieldHeight: height,
  });
}
