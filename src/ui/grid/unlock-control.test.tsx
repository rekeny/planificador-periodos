// T013 of spec 002 (RF-106, RF-107, E-056, E-062): the «Desbloquear» control, on its own and with
// Jest fake timers. Assumed API of src/ui/grid/unlock-control.tsx (plan.md, "The lock"):
// `UnlockControl({ onUnlock })`, a `Pressable` (role button, label «Desbloquear») that fills a
// 4-point bar from empty to full in 2,000 ms while it is held (`onPressIn`) and calls `onUnlock`
// once when the bar is full; `onPressOut` (the release, or the finger leaving) stops the animation
// and empties the bar at once. The bar is the view with the `testID` `unlock-progress`, drawn
// inside the track, the view with the `testID` `unlock-track`; the bar's `width` is a percentage
// string ("0%" to "100%") driven by `Animated.timing` with `useNativeDriver: false`. The accessible
// action `unlock` calls `onUnlock` at once.
import "@/i18n";
import {
  act,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react-native";
import { Animated, StyleSheet } from "react-native";

import { UnlockControl } from "@/ui/grid/unlock-control";
import { UNLOCK_PROGRESS, UNLOCK_TRACK } from "@/ui/theme/grid-colors";

const HOLD_MS = 2000;
/** One animation frame is about 16 ms, so a reading is within a few points of the exact value. */
const TOLERANCE = 3;

async function advance(ms: number): Promise<void> {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}

const control = () => screen.getByRole("button", { name: "Desbloquear" });
const press = (name: "pressIn" | "pressOut") => fireEvent(control(), name);

/** The bar's width as a number of points of percentage: "25%" is 25. */
function barPercent(): number {
  const width = StyleSheet.flatten(
    screen.getByTestId("unlock-progress").props.style,
  ).width;
  expect(typeof width).toBe("string");
  expect(width).toMatch(/^\d+(\.\d+)?%$/);
  return parseFloat(String(width));
}

async function renderControl(onUnlock = jest.fn()) {
  await render(<UnlockControl onUnlock={onUnlock} />);
  return onUnlock;
}

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe("unlock control, the clock", () => {
  it("RF-106: Animated.timing with useNativeDriver false runs under Jest fake timers and finishes at 2,000 ms (the premise of the other tests)", async () => {
    const progress = new Animated.Value(0);
    const done = jest.fn();
    const width = progress.interpolate({
      inputRange: [0, 1],
      outputRange: ["0%", "100%"],
    });
    await render(<Animated.View testID="probe" style={{ width }} />);
    const read = () =>
      StyleSheet.flatten(screen.getByTestId("probe").props.style).width;
    Animated.timing(progress, {
      toValue: 1,
      duration: HOLD_MS,
      useNativeDriver: false,
    }).start(done);
    await advance(1000);
    expect(parseFloat(String(read()))).toBeCloseTo(50, -1);
    expect(done).not.toHaveBeenCalled();
    await advance(1000);
    expect(read()).toBe("100%");
    expect(done).toHaveBeenCalledTimes(1);
    expect(done).toHaveBeenCalledWith({ finished: true });
  });
});

describe("unlock control, the hold", () => {
  it("RF-106 E-056: held 1,000 ms and released, it does not unlock and the bar is empty after the release", async () => {
    const onUnlock = await renderControl();
    await press("pressIn");
    await advance(1000);
    expect(barPercent()).toBeGreaterThan(40);
    await press("pressOut");
    expect(onUnlock).not.toHaveBeenCalled();
    expect(barPercent()).toBe(0);
    await advance(5000);
    expect(onUnlock).not.toHaveBeenCalled();
    expect(barPercent()).toBe(0);
  });

  it("RF-106 E-056: held 2,000 ms, it calls onUnlock once", async () => {
    const onUnlock = await renderControl();
    await press("pressIn");
    await advance(HOLD_MS - 100);
    expect(onUnlock).not.toHaveBeenCalled();
    await advance(100);
    expect(onUnlock).toHaveBeenCalledTimes(1);
  });

  it("RF-106: the bar is 4 points high, UNLOCK_PROGRESS over an UNLOCK_TRACK track, inside the control", async () => {
    await renderControl();
    const track = within(control()).getByTestId("unlock-track");
    const bar = within(track).getByTestId("unlock-progress");
    const style = StyleSheet.flatten(bar.props.style);
    expect(style.height).toBe(4);
    expect(style.backgroundColor).toBe(UNLOCK_PROGRESS);
    expect(StyleSheet.flatten(track.props.style).backgroundColor).toBe(
      UNLOCK_TRACK,
    );
  });

  it.each([
    [0, 0],
    [500, 25],
    [1000, 50],
    [1500, 75],
  ])(
    "RF-106: progress is visible, after %i ms of holding the bar is about %i %%",
    async (elapsed, expected) => {
      await renderControl();
      expect(barPercent()).toBe(0);
      await press("pressIn");
      await advance(elapsed);
      expect(Math.abs(barPercent() - expected)).toBeLessThanOrEqual(TOLERANCE);
    },
  );

  it("RF-106: the bar is full when the control unlocks", async () => {
    await renderControl();
    await press("pressIn");
    await advance(HOLD_MS);
    expect(barPercent()).toBe(100);
  });

  it("RF-106: released at 1,999 ms it does not unlock", async () => {
    const onUnlock = await renderControl();
    await press("pressIn");
    await advance(HOLD_MS - 1);
    await press("pressOut");
    await advance(5000);
    expect(onUnlock).not.toHaveBeenCalled();
  });

  it("RF-106: held to 2,000 ms and 10 more seconds with the finger down, it unlocks once only", async () => {
    const onUnlock = await renderControl();
    await press("pressIn");
    await advance(HOLD_MS);
    expect(onUnlock).toHaveBeenCalledTimes(1);
    await advance(10_000);
    await press("pressOut");
    await advance(5000);
    expect(onUnlock).toHaveBeenCalledTimes(1);
  });

  it("RF-106: a quick press and release, as a VoiceOver or TalkBack double tap, does not unlock", async () => {
    const onUnlock = await renderControl();
    await press("pressIn");
    await press("pressOut");
    await fireEvent.press(control());
    await advance(5000);
    expect(onUnlock).not.toHaveBeenCalled();
    expect(barPercent()).toBe(0);
  });

  it("RF-106: held 1,500 ms, released and held 1,500 ms again, it does not unlock; the second hold starts from an empty bar; a full hold then unlocks once", async () => {
    const onUnlock = await renderControl();
    await press("pressIn");
    await advance(1500);
    await press("pressOut");
    expect(barPercent()).toBe(0);
    await press("pressIn");
    await advance(100);
    expect(barPercent()).toBeGreaterThan(0);
    expect(barPercent()).toBeLessThanOrEqual(8);
    await advance(1400);
    expect(onUnlock).not.toHaveBeenCalled();
    await press("pressOut");
    expect(barPercent()).toBe(0);
    await press("pressIn");
    await advance(HOLD_MS);
    expect(onUnlock).toHaveBeenCalledTimes(1);
  });

  it("RF-106: the finger leaving the control at 1,000 ms (pressOut) does not unlock and empties the bar at once", async () => {
    const onUnlock = await renderControl();
    await press("pressIn");
    await advance(1000);
    await press("pressOut");
    expect(barPercent()).toBe(0);
    await advance(HOLD_MS);
    expect(onUnlock).not.toHaveBeenCalled();
  });

  it("RF-106: two pressIn with no pressOut between them (a repeated event) are one hold: one call, 2,000 ms after the first", async () => {
    const onUnlock = await renderControl();
    await press("pressIn");
    await advance(500);
    await press("pressIn");
    expect(Math.abs(barPercent() - 25)).toBeLessThanOrEqual(TOLERANCE);
    await advance(1400);
    expect(onUnlock).not.toHaveBeenCalled();
    await advance(100);
    expect(onUnlock).toHaveBeenCalledTimes(1);
    await advance(5000);
    expect(onUnlock).toHaveBeenCalledTimes(1);
  });
});

describe("unlock control, interruptions", () => {
  it("RF-106: unmounted during a hold, onUnlock is never called and nothing is logged", async () => {
    const error = jest.spyOn(console, "error").mockImplementation(() => {});
    const onUnlock = jest.fn();
    const { unmount } = await render(<UnlockControl onUnlock={onUnlock} />);
    await press("pressIn");
    await advance(1000);
    await unmount();
    await advance(5000);
    expect(onUnlock).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
  });

  it("RF-106: a re-render with a new onUnlock during a hold does not call it early, and at 2,000 ms only the new one is called", async () => {
    const first = jest.fn();
    const second = jest.fn();
    const { rerender } = await render(<UnlockControl onUnlock={first} />);
    await press("pressIn");
    await advance(1000);
    await rerender(<UnlockControl onUnlock={second} />);
    expect(first).not.toHaveBeenCalled();
    expect(second).not.toHaveBeenCalled();
    await advance(900);
    expect(second).not.toHaveBeenCalled();
    await advance(100);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it("RF-106: a re-render during a hold does not restart or empty the bar", async () => {
    const onUnlock = jest.fn();
    const { rerender } = await render(<UnlockControl onUnlock={onUnlock} />);
    await press("pressIn");
    await advance(1000);
    await rerender(<UnlockControl onUnlock={jest.fn()} />);
    expect(Math.abs(barPercent() - 50)).toBeLessThanOrEqual(TOLERANCE);
  });
});
