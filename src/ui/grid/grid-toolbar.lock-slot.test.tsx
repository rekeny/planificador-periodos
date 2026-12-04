// F-M-01 of spec 002 (RF-106, RF-109), a bug found on a Release build on the iPhone 17 simulator:
// hold «Desbloquear» for 2 s, and at 2 s the screen unlocks while the finger is still down. The
// `UnlockControl` that holds the touch responder was unmounted and «Bloquear» took its place in the
// lock slot, so React Native was left with a dead responder and swallowed the next tap («Deshacer»,
// or a cell, did nothing the first time). Jest has no responder system, so these tests do not
// reproduce the lost tap; they pin the fix that does not depend on it: the lock slot keeps ONE host
// `Pressable` mounted from locked to unlocked, so the touch that started on «Desbloquear» ends on a
// control that still exists. The cost of that fix is that the release of the same touch would
// now reach «Bloquear»'s `onPress` and lock again: the release after an unlock must not press.
// React Native ends a touch as `onPressOut` and then `onPress`, which is the order used here.
import "@/i18n";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";

import { GridButtons } from "@/ui/grid/grid-toolbar";

const HOLD_MS = 2000;

type Host = ReturnType<typeof screen.getByRole>;

interface Spies {
  readonly onUndo: jest.Mock;
  readonly onLock: jest.Mock;
  readonly onUnlock: jest.Mock;
  readonly onLockedPress: jest.Mock;
}

/** Like the screen: `onLock` and `onUnlock` flip `locked`, so a stray press really re-locks. */
function Harness({
  inHeader,
  startLocked,
  spies,
}: {
  readonly inHeader: boolean;
  readonly startLocked: boolean;
  readonly spies: Spies;
}) {
  const [locked, setLocked] = useState(startLocked);
  return (
    <GridButtons
      canUndo
      canRemoveOvertime={false}
      inHeader={inHeader}
      locked={locked}
      onUndo={spies.onUndo}
      onAddOvertime={jest.fn()}
      onRemoveOvertime={jest.fn()}
      onLock={() => {
        spies.onLock();
        setLocked(true);
      }}
      onUnlock={() => {
        spies.onUnlock();
        setLocked(false);
      }}
      onLockedPress={spies.onLockedPress}
    />
  );
}

async function renderHarness(inHeader: boolean, startLocked: boolean) {
  const spies: Spies = {
    onUndo: jest.fn(),
    onLock: jest.fn(),
    onUnlock: jest.fn(),
    onLockedPress: jest.fn(),
  };
  await render(
    <Harness inHeader={inHeader} startLocked={startLocked} spies={spies} />,
  );
  return spies;
}

async function advance(ms: number): Promise<void> {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}

const button = (name: string) => screen.getByRole("button", { name });

/** The same host element, compared with `===` (so a failure does not print two whole trees). */
const sameHost = (a: Host, b: Host): boolean => a === b;

/** The finger goes down on «Desbloquear» and stays there until the screen unlocks at 2 s. */
async function holdUntilUnlocked(): Promise<Host> {
  const control = button("Desbloquear");
  await fireEvent(control, "pressIn");
  await advance(HOLD_MS);
  return control;
}

beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(() => {
  jest.useRealTimers();
});

describe.each([
  ["the toolbar", false],
  ["the header", true],
])("F-M-01, the lock slot in %s", (_place, inHeader) => {
  it("F-M-01 RF-106: the host pressable under the finger survives the unlock at 2 s: the same instance now reads «Bloquear»", async () => {
    const spies = await renderHarness(inHeader, true);
    const heldControl = await holdUntilUnlocked();
    expect(spies.onUnlock).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "Desbloquear" })).toBeNull();
    expect(sameHost(button("Bloquear"), heldControl)).toBe(true);
  });

  it("F-M-01 RF-106: the touch that held «Desbloquear» ends after the unlock (pressOut, then press): it does not lock again", async () => {
    const spies = await renderHarness(inHeader, true);
    const heldControl = await holdUntilUnlocked();
    await advance(1000); // the finger stays down a moment longer, as a coach's does
    await fireEvent(heldControl, "pressOut");
    await fireEvent.press(heldControl);
    expect(spies.onLock).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Desbloquear" })).toBeNull();
    expect(sameHost(button("Bloquear"), heldControl)).toBe(true);
    expect(spies.onUnlock).toHaveBeenCalledTimes(1);
  });

  it("F-M-01 RF-106 RF-109: a press on «Deshacer» while the first finger is still down works at once, and the late release of the first finger does nothing", async () => {
    const spies = await renderHarness(inHeader, true);
    const heldControl = await holdUntilUnlocked();
    await fireEvent.press(button("Deshacer"));
    expect(spies.onUndo).toHaveBeenCalledTimes(1);
    expect(spies.onLockedPress).not.toHaveBeenCalled();
    await fireEvent(heldControl, "pressOut");
    await fireEvent.press(heldControl);
    expect(spies.onLock).not.toHaveBeenCalled();
    expect(spies.onUndo).toHaveBeenCalledTimes(1);
  });

  it("F-M-01 RF-106 RF-109: after that release a new press on «Bloquear» does lock, once, and «Desbloquear» is back", async () => {
    const spies = await renderHarness(inHeader, true);
    const heldControl = await holdUntilUnlocked();
    await fireEvent(heldControl, "pressOut");
    await fireEvent.press(heldControl);
    expect(spies.onLock).not.toHaveBeenCalled();
    await fireEvent(button("Bloquear"), "pressIn");
    await fireEvent(button("Bloquear"), "pressOut");
    await fireEvent.press(button("Bloquear"));
    expect(spies.onLock).toHaveBeenCalledTimes(1);
    expect(button("Desbloquear")).toBeTruthy();
  });

  it("F-M-01 RF-106: unlock with the finger down, release, lock, and a second full hold unlocks again: two unlocks in all, no stale hold state", async () => {
    const spies = await renderHarness(inHeader, true);
    const heldControl = await holdUntilUnlocked();
    await fireEvent(heldControl, "pressOut");
    await fireEvent.press(heldControl);
    await fireEvent.press(button("Bloquear"));
    expect(spies.onLock).toHaveBeenCalledTimes(1);
    await fireEvent(button("Desbloquear"), "pressIn");
    await advance(HOLD_MS - 100);
    expect(spies.onUnlock).toHaveBeenCalledTimes(1);
    await advance(100);
    expect(spies.onUnlock).toHaveBeenCalledTimes(2);
    expect(button("Bloquear")).toBeTruthy();
  });

  it("F-M-01 RF-106 RF-107: a touch on «Desbloquear» that slides off (pressOut, no press), then the accessible unlock: the next touch on «Bloquear» still locks", async () => {
    const spies = await renderHarness(inHeader, true);
    await fireEvent(button("Desbloquear"), "pressIn");
    await advance(1000);
    await fireEvent(button("Desbloquear"), "pressOut");
    expect(spies.onUnlock).not.toHaveBeenCalled();
    await fireEvent(button("Desbloquear"), "accessibilityAction", {
      nativeEvent: { actionName: "unlock" },
    });
    expect(spies.onUnlock).toHaveBeenCalledTimes(1);
    await fireEvent(button("Bloquear"), "pressIn");
    await fireEvent(button("Bloquear"), "pressOut");
    await fireEvent.press(button("Bloquear"));
    expect(spies.onLock).toHaveBeenCalledTimes(1);
  });

  it("F-M-01 RF-106: the finger down 10 more seconds after the unlock does not unlock or lock again", async () => {
    const spies = await renderHarness(inHeader, true);
    const heldControl = await holdUntilUnlocked();
    await advance(10_000);
    await fireEvent(heldControl, "pressOut");
    await fireEvent.press(heldControl);
    await advance(5000);
    expect(spies.onUnlock).toHaveBeenCalledTimes(1);
    expect(spies.onLock).not.toHaveBeenCalled();
  });

  it("F-M-01 RF-102: unlocked, a touch on «Bloquear» starts no hold: held 5 s it never calls onUnlock, and its release locks once", async () => {
    const spies = await renderHarness(inHeader, false);
    await fireEvent(button("Bloquear"), "pressIn");
    await advance(5000);
    expect(spies.onUnlock).not.toHaveBeenCalled();
    await fireEvent(button("Bloquear"), "pressOut");
    await fireEvent.press(button("Bloquear"));
    expect(spies.onLock).toHaveBeenCalledTimes(1);
    expect(spies.onUnlock).not.toHaveBeenCalled();
  });

  it("F-M-01 RF-106: lock, then release early (1,000 ms) on «Desbloquear»: still locked, no lock call from the release, and the next hold unlocks", async () => {
    const spies = await renderHarness(inHeader, false);
    await fireEvent.press(button("Bloquear"));
    expect(spies.onLock).toHaveBeenCalledTimes(1);
    await fireEvent(button("Desbloquear"), "pressIn");
    await advance(1000);
    await fireEvent(button("Desbloquear"), "pressOut");
    await fireEvent.press(button("Desbloquear"));
    expect(spies.onUnlock).not.toHaveBeenCalled();
    expect(spies.onLock).toHaveBeenCalledTimes(1);
    await fireEvent(button("Desbloquear"), "pressIn");
    await advance(HOLD_MS);
    expect(spies.onUnlock).toHaveBeenCalledTimes(1);
  });
});
