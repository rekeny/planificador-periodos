// T016 of spec 002 (RF-105, E-052, E-054): the hint on how to unlock, on its own and with Jest fake
// timers. Assumed API of src/ui/grid/lock-hint.tsx (plan.md, "The lock"):
//   - `useLockHint()` returns `{ visible, show, hide }`. `show()` makes the hint visible, restarts a
//     single 3,000 ms `setTimeout` that hides it (one hint and one timer however many presses) and
//     announces `grid.lockedHint` with `AccessibilityInfo.announceForAccessibility` each time (so
//     VoiceOver and TalkBack read it on both platforms, review P-06). `hide()` hides it at once and
//     clears the timer. The timer is cleared on unmount.
//   - `LockHint({ visible })` (the prop name is the Test designer's reading of the plan, which gives
//     no signature) draws nothing while `visible` is false; else a view that is absolutely
//     positioned at the bottom centre, with `pointerEvents="none"`, holding the text in white,
//     16 points, on `HINT_BACKGROUND`. It has no `accessibilityLiveRegion`.
// The screen is in tests/app/match-screen.lock.hint*.test.tsx.
import "@/i18n";
import { act, render, renderHook, screen } from "@testing-library/react-native";
import { AccessibilityInfo, StyleSheet } from "react-native";

import es from "@/i18n/es.json";
import { LockHint, useLockHint } from "@/ui/grid/lock-hint";
import { watchHintTimers } from "../../../tests/support/hint-timers";
import { HINT_BACKGROUND, HINT_TEXT } from "@/ui/theme/grid-colors";

const HINT =
  "Pantalla bloqueada. Mantén pulsado “Desbloquear” para desbloquearla.";
const SHOWN_MS = 3000;

type Node = ReturnType<typeof screen.getByText>;
type Style = Record<string, unknown>;

const styleOf = (node: Node): Style =>
  (StyleSheet.flatten(node.props.style) ?? {}) as Style;

async function advance(ms: number): Promise<void> {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}

async function renderHint() {
  return renderHook(() => useLockHint());
}

let announce: jest.SpyInstance;
let timers: ReturnType<typeof watchHintTimers>;

beforeEach(() => {
  jest.useFakeTimers();
  // The jest setup of React Native may already replace this function by a mock, which keeps its calls.
  announce = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
  announce.mockClear();
  announce.mockImplementation(() => undefined);
  timers = watchHintTimers();
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe("useLockHint, the hook", () => {
  it("RF-105: it starts hidden, announces nothing and holds no timer", async () => {
    const { result } = await renderHint();
    expect(result.current.visible).toBe(false);
    expect(announce).not.toHaveBeenCalled();
    expect(timers.pending()).toBe(0);
  });

  it("RF-105 E-052: show makes it visible and announces the text once; it is still visible at 2,999 ms and gone at 3,000 ms", async () => {
    const { result } = await renderHint();
    await act(async () => result.current.show());
    expect(result.current.visible).toBe(true);
    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith(HINT);
    await advance(SHOWN_MS - 1);
    expect(result.current.visible).toBe(true);
    await advance(1);
    expect(result.current.visible).toBe(false);
    expect(announce).toHaveBeenCalledTimes(1);
    expect(timers.pending()).toBe(0);
  });

  it("RF-105: a second show at 2,000 ms restarts the time (still visible at 4,999 ms, gone at 5,000 ms), announces again and leaves one timer", async () => {
    const { result } = await renderHint();
    await act(async () => result.current.show());
    await advance(2000);
    await act(async () => result.current.show());
    expect(announce).toHaveBeenCalledTimes(2);
    expect(announce).toHaveBeenLastCalledWith(HINT);
    expect(timers.pending()).toBe(1);
    await advance(SHOWN_MS - 1);
    expect(result.current.visible).toBe(true);
    await advance(1);
    expect(result.current.visible).toBe(false);
  });

  it("RF-105: ten shows in a row leave one visible hint and one pending timer, ten announcements, and it is gone 3,000 ms after the last", async () => {
    const { result } = await renderHint();
    for (let press = 0; press < 10; press += 1) {
      await act(async () => result.current.show());
      await advance(100);
    }
    expect(result.current.visible).toBe(true);
    expect(timers.pending()).toBe(1);
    expect(announce).toHaveBeenCalledTimes(10);
    await advance(SHOWN_MS - 100 - 1);
    expect(result.current.visible).toBe(true);
    await advance(1);
    expect(result.current.visible).toBe(false);
    expect(timers.pending()).toBe(0);
  });

  it("RF-105 RF-106: hide makes it gone at once and clears the timer; a later show works as the first", async () => {
    const { result } = await renderHint();
    await act(async () => result.current.show());
    expect(timers.pending()).toBe(1);
    await act(async () => result.current.hide());
    expect(result.current.visible).toBe(false);
    expect(timers.pending()).toBe(0);
    await advance(5000);
    expect(result.current.visible).toBe(false);
    await act(async () => result.current.show());
    expect(result.current.visible).toBe(true);
    await advance(SHOWN_MS - 1);
    expect(result.current.visible).toBe(true);
    await advance(1);
    expect(result.current.visible).toBe(false);
  });

  it("RF-105: hide when nothing is shown does nothing and announces nothing", async () => {
    const { result } = await renderHint();
    await act(async () => result.current.hide());
    expect(result.current.visible).toBe(false);
    expect(timers.pending()).toBe(0);
    expect(announce).not.toHaveBeenCalled();
  });

  it("RF-105: unmounting with the hint showing clears its timer, and 5,000 ms later nothing is updated and console.error was not called", async () => {
    const error = jest.spyOn(console, "error").mockImplementation(() => {});
    const { result, unmount } = await renderHint();
    await act(async () => result.current.show());
    expect(timers.pending()).toBe(1);
    await unmount();
    expect(timers.pending()).toBe(0);
    await advance(5000);
    expect(error).not.toHaveBeenCalled();
  });
});

/** The host views and texts from the text up to the root of what was rendered, the text first. */
function hostChain(): Node[] {
  const chain: Node[] = [];
  for (let node: Node | null = screen.getByText(HINT); node !== null;) {
    // The root the testing library adds has an empty type and is not part of the hint.
    if (typeof node.type === "string" && node.type !== "") chain.push(node);
    node = node.parent;
  }
  return chain;
}

const touchesPassThrough = (node: Node): boolean =>
  (node.props.pointerEvents ?? styleOf(node).pointerEvents) === "none";

/** Horizontally centred: both sides pinned with the content centred, or the view centred itself. */
function centred(style: Style): boolean {
  const pinned =
    style.left === 0 && style.right === 0 && style.alignItems === "center";
  return pinned || style.alignSelf === "center";
}

describe("LockHint, the component", () => {
  it("RF-105: it draws nothing while it is not visible and the text when it is", async () => {
    const view = await render(<LockHint visible={false} />);
    expect(screen.queryByText(HINT)).toBeNull();
    await view.rerender(<LockHint visible />);
    expect(screen.getByText(HINT)).toBeOnTheScreen();
    await view.rerender(<LockHint visible={false} />);
    expect(screen.queryByText(HINT)).toBeNull();
  });

  it("RF-105: its root is absolutely positioned at the bottom, centred, and lets touches through", async () => {
    await render(<LockHint visible />);
    const root = hostChain().at(-1);
    if (root === undefined) throw new Error("The hint drew nothing");
    const style = styleOf(root);
    expect(style.position).toBe("absolute");
    expect(typeof style.bottom).toBe("number");
    expect(style.bottom as number).toBeGreaterThanOrEqual(0);
    expect(style.top).toBeUndefined();
    expect(centred(style)).toBe(true);
    expect(touchesPassThrough(root)).toBe(true);
  });

  it("RF-105: the text is white, 16 points, on HINT_BACKGROUND (a view of the hint has that background)", async () => {
    await render(<LockHint visible />);
    const text = styleOf(screen.getByText(HINT));
    expect(text.color).toBe(HINT_TEXT);
    expect(HINT_TEXT).toBe("#ffffff");
    expect(text.fontSize).toBe(16);
    const backgrounds = hostChain().map(
      (node) => styleOf(node).backgroundColor,
    );
    expect(backgrounds).toContain(HINT_BACKGROUND);
  });

  it("RF-105: nothing of the hint has an accessibilityLiveRegion, so TalkBack reads it once, through the announcement", async () => {
    await render(<LockHint visible />);
    const all = screen.container.queryAll(() => true);
    expect(all.length).toBeGreaterThan(0);
    for (const node of all) {
      expect(node.props.accessibilityLiveRegion).toBeUndefined();
      expect(node.props["aria-live"]).toBeUndefined();
    }
  });
});

describe("the text of the hint", () => {
  it("RF-105: es.json holds grid.lockedHint with the text of the spec (D74), curly quotes included", () => {
    expect((es.grid as Record<string, unknown>).lockedHint).toBe(HINT);
  });
});
