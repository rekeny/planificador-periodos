// T014 of spec 002 (RF-102, RF-106, RF-107): the grid buttons with the lock place, rendered on their
// own, in the toolbar and in the header. Assumed API of src/ui/grid/grid-toolbar.tsx: `GridButtons`
// gains `locked`, `onLock`, `onUnlock` and `inHeader`. «Bloquear» (`grid.lock`) comes right after
// «Deshacer»; while locked the same place holds the `UnlockControl` of T013, the same piece in the
// toolbar and in the header: role button, label «Desbloquear», the hint and the action `unlock`.
import "@/i18n";
import { act, fireEvent, render, screen } from "@testing-library/react-native";

import es from "@/i18n/es.json";
import { GridButtons } from "@/ui/grid/grid-toolbar";

function handlers() {
  return {
    onUndo: jest.fn(),
    onAddOvertime: jest.fn(),
    onRemoveOvertime: jest.fn(),
    onLock: jest.fn(),
    onUnlock: jest.fn(),
  };
}

async function renderButtons(
  inHeader: boolean,
  locked: boolean,
  fn = handlers(),
) {
  await render(
    <GridButtons
      canUndo
      canRemoveOvertime
      locked={locked}
      inHeader={inHeader}
      {...fn}
    />,
  );
  return fn;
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
])("grid buttons in %s", (_place, inHeader) => {
  it("RF-102: unlocked, «Bloquear» comes right after «Deshacer», and a press calls onLock once and nothing else", async () => {
    const fn = await renderButtons(inHeader, false);
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(4);
    const order = [
      "Deshacer",
      "Bloquear",
      "Añadir prórroga",
      "Quitar prórroga",
    ].map((name) => screen.getByRole("button", { name }));
    expect(buttons).toEqual(order);
    await fireEvent.press(screen.getByRole("button", { name: "Bloquear" }));
    expect(fn.onLock).toHaveBeenCalledTimes(1);
    expect(fn.onUnlock).not.toHaveBeenCalled();
    expect(fn.onUndo).not.toHaveBeenCalled();
    expect(fn.onAddOvertime).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Desbloquear" })).toBeNull();
  });

  it("RF-102 RF-106: locked, «Desbloquear» takes the place of «Bloquear», in the same position, and a press does not lock", async () => {
    const fn = await renderButtons(inHeader, true);
    const unlock = screen.getByRole("button", { name: "Desbloquear" });
    expect(screen.queryByRole("button", { name: "Bloquear" })).toBeNull();
    expect(screen.getAllByRole("button")).toHaveLength(4);
    expect(screen.getAllByRole("button").indexOf(unlock)).toBe(1);
    await fireEvent.press(unlock);
    expect(fn.onLock).not.toHaveBeenCalled();
  });

  it("RF-106 RF-107: the locked control has the hint and the action of T013: it is the same piece", async () => {
    const fn = await renderButtons(inHeader, true);
    const unlock = screen.getByRole("button", { name: "Desbloquear" });
    expect(unlock.props.accessibilityHint).toBe(
      "Mantén pulsado dos segundos para desbloquear.",
    );
    expect(unlock.props.accessibilityActions).toEqual([
      { name: "unlock", label: "Desbloquear" },
    ]);
    await fireEvent(unlock, "accessibilityAction", {
      nativeEvent: { actionName: "unlock" },
    });
    expect(fn.onUnlock).toHaveBeenCalledTimes(1);
  });

  it("RF-106: held 2,000 ms the locked control calls onUnlock once; held 1,000 ms it does not", async () => {
    const fn = await renderButtons(inHeader, true);
    const unlock = () => screen.getByRole("button", { name: "Desbloquear" });
    await fireEvent(unlock(), "pressIn");
    await act(async () => jest.advanceTimersByTime(1000));
    await fireEvent(unlock(), "pressOut");
    expect(fn.onUnlock).not.toHaveBeenCalled();
    await fireEvent(unlock(), "pressIn");
    await act(async () => jest.advanceTimersByTime(2000));
    expect(fn.onUnlock).toHaveBeenCalledTimes(1);
  });

  it("RF-102: «Deshacer», «Añadir prórroga» and «Quitar prórroga» still call their own handlers, locked or not, as before", async () => {
    const fn = await renderButtons(inHeader, false);
    await fireEvent.press(screen.getByRole("button", { name: "Deshacer" }));
    await fireEvent.press(
      screen.getByRole("button", { name: "Añadir prórroga" }),
    );
    await fireEvent.press(
      screen.getByRole("button", { name: "Quitar prórroga" }),
    );
    expect(fn.onUndo).toHaveBeenCalledTimes(1);
    expect(fn.onAddOvertime).toHaveBeenCalledTimes(1);
    expect(fn.onRemoveOvertime).toHaveBeenCalledTimes(1);
    expect(fn.onLock).not.toHaveBeenCalled();
  });
});

describe("grid buttons, texts", () => {
  it("RF-102: es.json holds grid.lock and grid.locked with the texts of the spec", () => {
    expect(es.grid).toMatchObject({
      lock: "Bloquear",
      locked: "Pantalla bloqueada",
    });
  });
});
