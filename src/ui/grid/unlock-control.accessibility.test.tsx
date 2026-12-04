// T013 of spec 002 (RF-106, RF-107, E-062): the accessible side of the «Desbloquear» control: its
// role, label, hint and the action `unlock` that unlocks at once for VoiceOver and TalkBack. The
// hold and its bar are in unlock-control.test.tsx (same assumed API, see its first lines).
import "@/i18n";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import es from "@/i18n/es.json";
import { UnlockControl } from "@/ui/grid/unlock-control";

const HOLD_MS = 2000;
const HINT = "Mantén pulsado dos segundos para desbloquear.";

async function advance(ms: number): Promise<void> {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}

const control = () => screen.getByRole("button", { name: "Desbloquear" });
const press = (name: "pressIn" | "pressOut") => fireEvent(control(), name);
const unlockAction = (actionName = "unlock") =>
  fireEvent(control(), "accessibilityAction", { nativeEvent: { actionName } });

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

describe("unlock control, the accessible action", () => {
  it("RF-107 E-062: the accessible action unlock calls onUnlock at once and starts no timer of its own (every fireEvent leaves one timer of the testing library, so the count is compared with an action that does nothing)", async () => {
    const onUnlock = await renderControl();
    const start = jest.getTimerCount();
    await unlockAction("activate");
    const ignored = jest.getTimerCount() - start;
    expect(onUnlock).not.toHaveBeenCalled();
    const before = jest.getTimerCount();
    await unlockAction();
    expect(onUnlock).toHaveBeenCalledTimes(1);
    expect(jest.getTimerCount() - before).toBe(ignored);
  });

  it("RF-107 E-062: an accessible action with another name does nothing", async () => {
    const onUnlock = await renderControl();
    await unlockAction("activate");
    await unlockAction("longpress");
    await advance(5000);
    expect(onUnlock).not.toHaveBeenCalled();
  });

  it("RF-107 E-062: the control is a button labelled «Desbloquear» with the hint and exactly one action, unlock, labelled «Desbloquear»", async () => {
    await renderControl();
    expect(control().props.accessibilityRole).toBe("button");
    expect(control().props.accessibilityLabel).toBe("Desbloquear");
    expect(control().props.accessibilityHint).toBe(HINT);
    expect(control().props.accessibilityActions).toEqual([
      { name: "unlock", label: "Desbloquear" },
    ]);
  });

  it("RF-106: the control is at least 44 points high", async () => {
    await renderControl();
    const style = StyleSheet.flatten(control().props.style);
    expect(style.minHeight ?? style.height).toBeGreaterThanOrEqual(44);
  });

  it("RF-107: held 1,000 ms and then the accessible action, it unlocks once, and a later release does not unlock again", async () => {
    const onUnlock = await renderControl();
    await press("pressIn");
    await advance(1000);
    await unlockAction();
    expect(onUnlock).toHaveBeenCalledTimes(1);
    await advance(500);
    await press("pressOut");
    await advance(5000);
    expect(onUnlock).toHaveBeenCalledTimes(1);
  });

  it("RF-107: held 1,000 ms, the accessible action and the finger kept down, the hold does not unlock a second time", async () => {
    const onUnlock = await renderControl();
    await press("pressIn");
    await advance(1000);
    await unlockAction();
    await advance(HOLD_MS * 2);
    expect(onUnlock).toHaveBeenCalledTimes(1);
  });
});

describe("unlock control, texts", () => {
  it("RF-106 RF-107: es.json holds the label and the hint the control reads", () => {
    expect(es.grid.unlock).toBe("Desbloquear");
    expect(es.grid.unlockHint).toBe(HINT);
  });
});
