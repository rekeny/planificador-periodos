// F-01 (Codex review of 2026-11-18), RF-076: with the keyboard open, the field being typed in stays
// above it. KeyboardAvoidingView alone guessed the overlap from its own position, which is wrong
// under a native header and inside the iOS modal sheet, so on iOS the ScrollView adjusts its insets
// itself and the KeyboardAvoidingView adds no padding; Android keeps `behavior="height"`. Jest has
// no real keyboard: the real proof is the simulator (small-change-form-keyboard-offset.md).
//
// F-A1 (Maestro run on Android, 2026-11-21): on Android the window does not resize, so the field
// that was tapped stayed under the keyboard. When the keyboard has shown, the form scrolls the
// focused field above it (small-change-form-android-keyboard.md). The tests give the form a
// keyboard event and a focused field at a chosen height, and read the scroll it asks for.
//
// SMALL-20 (F-M-04, Maestro run of spec 002 on Android): the cause seen on the emulator is a race.
// `keyboardDidShow` starts an animated scroll while the form still has its full height, and the
// KeyboardAvoidingView then shrinks the form, which cancels the animation halfway and leaves the
// field under the keyboard. The form now scrolls again when its ScrollView's layout changes while
// the keyboard is open. Two groups of tests cover it:
// - the "real position" tests describe where things really are (the form's top on the screen, the
//   field on the screen and inside the scrollable content) and check that the form scrolls from the
//   position it is really at, not one remembered from scroll events. The re-scroll needs this,
//   wherever the first scroll stopped;
// - the layout tests check the re-scroll itself: a layout change with the keyboard open scrolls the
//   field above it again, and nothing scrolls once it is visible, after the keyboard hides, before
//   any keyboard, or on iOS.
//
// The rendered native views do not carry `behavior`, so KeyboardAvoidingView is replaced by a spy
// that renders a plain view and records the props it is given.
import "@/i18n";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { Platform, TextInput } from "react-native";

import { TeamForm } from "@/ui/team-form";

import {
  KEYBOARD_MARGIN as MARGIN,
  KEYBOARD_TOP,
  layOut,
  recordKeyboard,
  watchScroll,
} from "../support/keyboard-spies";

const AVOIDING_MODULE =
  "react-native/Libraries/Components/Keyboard/KeyboardAvoidingView";

jest.mock(
  "react-native/Libraries/Components/Keyboard/KeyboardAvoidingView",
  () => {
    const { View } =
      jest.requireActual<typeof import("react-native")>("react-native");
    const { createElement } =
      jest.requireActual<typeof import("react")>("react");
    const spy = jest.fn(
      (props: {
        testID?: string;
        style?: import("react-native").StyleProp<
          import("react-native").ViewStyle
        >;
        children?: React.ReactNode;
      }) =>
        createElement(
          View,
          { testID: props.testID, style: props.style },
          props.children,
        ),
    );
    return { __esModule: true, default: spy };
  },
);

const INITIAL = { name: "", category: "", defaultFormat: 6 } as const;

/** The `behavior` the form gave its KeyboardAvoidingView the last time it rendered. */
function avoidingBehavior(): unknown {
  const spy = jest.requireMock<{ default: jest.Mock }>(AVOIDING_MODULE).default;
  const props = spy.mock.calls.at(-1)?.[0] as { behavior?: unknown };
  return props.behavior;
}

function scrollAdjustsInsets(): unknown {
  return screen.getByTestId("form-scroll").props
    .automaticallyAdjustKeyboardInsets;
}

async function renderOn(os: "ios" | "android"): Promise<void> {
  jest.replaceProperty(Platform, "OS", os);
  await render(
    <TeamForm initialValues={INITIAL} onSave={() => ({ kind: "saved" })} />,
  );
}

afterEach(() => {
  jest.restoreAllMocks();
});

describe("form keyboard room (F-01, RF-076)", () => {
  it("RF-076 F-01: on iOS the form's ScrollView adjusts its insets for the keyboard", async () => {
    await renderOn("ios");
    expect(scrollAdjustsInsets()).toBe(true);
  });

  it("RF-076 F-01: on iOS the KeyboardAvoidingView adds no padding, so the keyboard is not made room for twice", async () => {
    await renderOn("ios");
    expect(avoidingBehavior()).toBeUndefined();
  });

  it("RF-076 F-01: on Android the KeyboardAvoidingView keeps behavior «height» and the ScrollView does not adjust insets", async () => {
    await renderOn("android");
    expect({
      behavior: avoidingBehavior(),
      adjusts: scrollAdjustsInsets(),
    }).toEqual({ behavior: "height", adjusts: false });
  });
});

/** The scroll events that reached the form, in order, as offsets from the top. */
async function scrollEvents(offsets: readonly number[]): Promise<void> {
  for (const y of offsets) {
    await fireEvent.scroll(screen.getByTestId("form-scroll"), {
      nativeEvent: { contentOffset: { x: 0, y } },
    });
  }
}

describe("form scrolls to the focused field on Android (F-A1, RF-076)", () => {
  it("RF-076 F-A1: on Android a field under the keyboard is scrolled up to just above it, with a margin", async () => {
    const scrollTo = watchScroll();
    const keyboard = recordKeyboard();
    await renderOn("android");
    layOut({ formTop: 0, fieldScreenTop: 700, fieldContentTop: 700 });
    keyboard.show();
    expect(scrollTo).toHaveBeenCalledTimes(1);
    expect(scrollTo).toHaveBeenCalledWith({
      y: 700 + 50 + MARGIN - KEYBOARD_TOP,
      animated: true,
    });
  });

  it("RF-076 F-A1: on Android the scroll adds the offset the form already has", async () => {
    const scrollTo = watchScroll();
    const keyboard = recordKeyboard();
    await renderOn("android");
    await scrollEvents([200]);
    layOut({ formTop: 0, fieldScreenTop: 700, fieldContentTop: 900 });
    keyboard.show();
    expect(scrollTo).toHaveBeenCalledWith({
      y: 200 + 700 + 50 + MARGIN - KEYBOARD_TOP,
      animated: true,
    });
  });

  // The form under a header (its top at 100) is really scrolled by 600, for instance after a fling
  // or a scroll the layout cut short, but the scroll events that reached it say nothing, 0, a
  // position it passed, or one beyond the real one.
  it.each([
    ["no scroll event reached the form", []],
    ["the last scroll event said 0", [0]],
    ["the last scroll event stopped halfway, at 150", [0, 150]],
    ["the last scroll event said 900, past the real position", [900]],
  ])(
    "RF-076 SMALL-20: on Android after a fling where %s, the form scrolls from its real position plus what the keyboard hides",
    async (_case, offsets: readonly number[]) => {
      const scrollTo = watchScroll();
      const keyboard = recordKeyboard();
      await renderOn("android");
      await scrollEvents(offsets);
      layOut({ formTop: 100, fieldScreenTop: 700, fieldContentTop: 1200 });
      keyboard.show();
      expect(scrollTo).toHaveBeenCalledTimes(1);
      expect(scrollTo).toHaveBeenCalledWith({
        y: 600 + 700 + 50 + MARGIN - KEYBOARD_TOP,
        animated: true,
      });
    },
  );

  it("RF-076 F-A1 SMALL-20: on Android a field that is already above the keyboard does not scroll the form, wherever it is scrolled", async () => {
    const scrollTo = watchScroll();
    const keyboard = recordKeyboard();
    await renderOn("android");
    layOut({ formTop: 100, fieldScreenTop: 300, fieldContentTop: 800 });
    keyboard.show();
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("RF-076 F-A1: on Android with no field focused the keyboard event scrolls nothing", async () => {
    const scrollTo = watchScroll();
    const keyboard = recordKeyboard();
    await renderOn("android");
    jest
      .spyOn(TextInput.State, "currentlyFocusedInput")
      .mockReturnValue(undefined);
    keyboard.show();
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("RF-076 F-A1 SMALL-20: on Android the form stops listening to the keyboard showing and hiding when it goes away", async () => {
    const keyboard = recordKeyboard();
    await renderOn("android");
    expect(keyboard.listening()).toEqual([
      "keyboardDidHide",
      "keyboardDidShow",
    ]);
    await screen.unmount();
    expect(keyboard.stopped()).toEqual(["keyboardDidHide", "keyboardDidShow"]);
  });

  it("RF-076 F-A1: on iOS the form does not listen to the keyboard, the system adjusts the insets", async () => {
    const scrollTo = watchScroll();
    const keyboard = recordKeyboard();
    await renderOn("ios");
    layOut({ formTop: 100, fieldScreenTop: 700, fieldContentTop: 1200 });
    keyboard.show();
    expect(keyboard.listening()).toEqual([]);
    expect(scrollTo).not.toHaveBeenCalled();
  });
});

/** The form's ScrollView gets a new size, as when the KeyboardAvoidingView shrinks it. */
async function formLaidOut(height: number): Promise<void> {
  await fireEvent(screen.getByTestId("form-scroll"), "layout", {
    nativeEvent: { layout: { x: 0, y: 0, width: 1080, height } },
  });
}

// SMALL-20, the race seen on the emulator: the keyboard shows while the form still has its full
// height, the form starts to scroll, and the KeyboardAvoidingView then shrinks the form, which
// cancels the animation. Here the keyboard's top is 500, and the form's top is at 100 on the screen.
describe("form scrolls again when its layout changes with the keyboard open (SMALL-20, RF-076)", () => {
  // Before the keyboard: the form is not scrolled and the field's bottom (850) plus the margin is
  // 366 under the keyboard. After the layout change the form is where the cut animation left it.
  it.each([
    ["stayed at 0", 0],
    ["stopped at 85", 85],
  ])(
    "RF-076 SMALL-20: on Android, when the form shrinks after the keyboard shows and its scroll %s, the form scrolls the field above the keyboard again",
    async (_case, stoppedAt: number) => {
      const scrollTo = watchScroll();
      const keyboard = recordKeyboard();
      await renderOn("android");
      layOut({ formTop: 100, fieldScreenTop: 800, fieldContentTop: 700 });
      keyboard.show(500);
      layOut({
        formTop: 100,
        fieldScreenTop: 800 - stoppedAt,
        fieldContentTop: 700,
      });
      await formLaidOut(578);
      expect(scrollTo).toHaveBeenCalledTimes(2);
      expect(scrollTo).toHaveBeenLastCalledWith({
        y: 800 + 50 + MARGIN - 500,
        animated: true,
      });
    },
  );

  it("RF-076 SMALL-20: on Android, a layout change once the field sits just above the keyboard does not scroll again", async () => {
    const scrollTo = watchScroll();
    const keyboard = recordKeyboard();
    await renderOn("android");
    layOut({ formTop: 100, fieldScreenTop: 800, fieldContentTop: 700 });
    keyboard.show(500);
    layOut({ formTop: 100, fieldScreenTop: 434, fieldContentTop: 700 });
    await formLaidOut(578);
    expect(scrollTo).toHaveBeenCalledTimes(1);
  });

  it("RF-076 SMALL-20: on Android, after the keyboard hides, a layout change does not scroll the form", async () => {
    const scrollTo = watchScroll();
    const keyboard = recordKeyboard();
    await renderOn("android");
    expect(keyboard.listening()).toContain("keyboardDidHide");
    layOut({ formTop: 100, fieldScreenTop: 800, fieldContentTop: 700 });
    keyboard.show(500);
    keyboard.hide();
    await formLaidOut(834);
    expect(scrollTo).toHaveBeenCalledTimes(1);
  });

  it("RF-076 SMALL-20: on Android, when the keyboard shows again after hiding, a layout change scrolls to the new keyboard's top", async () => {
    const scrollTo = watchScroll();
    const keyboard = recordKeyboard();
    await renderOn("android");
    layOut({ formTop: 100, fieldScreenTop: 800, fieldContentTop: 700 });
    keyboard.show(500);
    keyboard.hide();
    keyboard.show(400);
    await formLaidOut(478);
    expect(scrollTo).toHaveBeenCalledTimes(3);
    expect(scrollTo).toHaveBeenLastCalledWith({
      y: 800 + 50 + MARGIN - 400,
      animated: true,
    });
  });

  it("RF-076 SMALL-20: on Android, a layout change before any keyboard has shown does not scroll the form", async () => {
    const scrollTo = watchScroll();
    recordKeyboard();
    await renderOn("android");
    layOut({ formTop: 100, fieldScreenTop: 800, fieldContentTop: 700 });
    await formLaidOut(834);
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("RF-076 SMALL-20: on iOS a layout change does not scroll the form and the form listens to no keyboard event", async () => {
    const scrollTo = watchScroll();
    const keyboard = recordKeyboard();
    await renderOn("ios");
    layOut({ formTop: 100, fieldScreenTop: 800, fieldContentTop: 700 });
    keyboard.show(500);
    await formLaidOut(578);
    expect(keyboard.listening()).toEqual([]);
    expect(scrollTo).not.toHaveBeenCalled();
  });
});
