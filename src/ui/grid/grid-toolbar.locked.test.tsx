// T015 of spec 002 (RF-103, RF-106, E-054): the grid buttons while the screen is locked, on their
// own, in the toolbar and in the header. Assumed API of src/ui/grid/grid-toolbar.tsx, on top of the
// one of T014: `GridButtons` gains `onLockedPress?: () => void`. While `locked` is true «Deshacer»,
// «Añadir prórroga» and «Quitar prórroga» have their text in `LOCKED_TEXT` and no native disabled
// state (F-M-03: on Android a disabled view is never a touch target), and every one stays pressable
// whatever its normal state: a press calls `onLockedPress` once and nothing else («Deshacer» with
// nothing to undo included, P-05).
// «Desbloquear» is never greyed. Unlocked everything is as in spec 001: «Deshacer» is disabled with
// nothing to undo, and `onLockedPress` is never called. The hint itself is T016.
import "@/i18n";
import {
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { GridButtons } from "@/ui/grid/grid-toolbar";
import { LOCKED_TEXT } from "@/ui/theme/grid-colors";
import { nativeDisabled } from "../../../tests/support/native-disabled";

const BLUE = "#1d4ed8";

interface Options {
  readonly inHeader: boolean;
  readonly locked?: boolean;
  readonly canUndo?: boolean;
  readonly canRemoveOvertime?: boolean;
}

function handlers() {
  return {
    onUndo: jest.fn(),
    onAddOvertime: jest.fn(),
    onRemoveOvertime: jest.fn(),
    onLock: jest.fn(),
    onUnlock: jest.fn(),
    onLockedPress: jest.fn(),
  };
}

async function renderButtons({
  inHeader,
  locked = false,
  canUndo = true,
  canRemoveOvertime = true,
}: Options) {
  const fn = handlers();
  await render(
    <GridButtons
      canUndo={canUndo}
      canRemoveOvertime={canRemoveOvertime}
      locked={locked}
      inHeader={inHeader}
      {...fn}
    />,
  );
  return fn;
}

const button = (name: string) => screen.getByRole("button", { name });

/** The colour of the text a button shows. */
function textColor(name: string): unknown {
  const [text] = within(button(name)).getAllByText(/./);
  return StyleSheet.flatten(text?.props.style)?.color;
}

/** Whether a finger reaches the button: what a Pressable that is not disabled answers. */
const pressable = (name: string): boolean =>
  button(name).props.onStartShouldSetResponder?.() === true;

const PLACES = [
  ["the toolbar", false],
  ["the header", true],
] as const;

describe.each(PLACES)("grid buttons, locked, in %s", (_place, inHeader) => {
  it.each([
    ["Deshacer", "onUndo"],
    ["Añadir prórroga", "onAddOvertime"],
    ["Quitar prórroga", "onRemoveOvertime"],
  ] as const)(
    "RF-103 E-054: locked, «%s» has its text in LOCKED_TEXT and no disabled state, and a press calls onLockedPress once and never %s",
    async (name, own) => {
      const fn = await renderButtons({ inHeader, locked: true });
      expect(textColor(name)).toBe(LOCKED_TEXT);
      expect(button(name)).toBeEnabled();
      expect(button(name).props.accessibilityState?.disabled).not.toBe(true);
      expect(pressable(name)).toBe(true);
      await fireEvent.press(button(name));
      expect(fn.onLockedPress).toHaveBeenCalledTimes(1);
      expect(fn[own]).not.toHaveBeenCalled();
      expect(fn.onLock).not.toHaveBeenCalled();
      expect(fn.onUnlock).not.toHaveBeenCalled();
    },
  );

  it("RF-103 (P-05): locked with nothing to undo, «Deshacer» is pressable and calls onLockedPress; unlocked it is disabled, not pressable, and calls nothing", async () => {
    const unlocked = await renderButtons({ inHeader, canUndo: false });
    expect(button("Deshacer")).toBeDisabled();
    expect(pressable("Deshacer")).toBe(false);
    await fireEvent.press(button("Deshacer"));
    expect(unlocked.onUndo).not.toHaveBeenCalled();
    expect(unlocked.onLockedPress).not.toHaveBeenCalled();
    await screen.unmount();

    const locked = await renderButtons({
      inHeader,
      locked: true,
      canUndo: false,
    });
    expect(button("Deshacer")).toBeEnabled();
    expect(textColor("Deshacer")).toBe(LOCKED_TEXT);
    expect(pressable("Deshacer")).toBe(true);
    await fireEvent.press(button("Deshacer"));
    expect(locked.onLockedPress).toHaveBeenCalledTimes(1);
    expect(locked.onUndo).not.toHaveBeenCalled();
  });

  it("F-M-03 RF-103 RF-105: locked, no button of the row carries accessibilityState.disabled, aria-disabled or a disabled prop, with or without history, and the three that can be blocked stay greyed", async () => {
    for (const canUndo of [true, false]) {
      await renderButtons({ inHeader, locked: true, canUndo });
      for (const node of screen.getAllByRole("button")) {
        expect(node.props.accessibilityState?.disabled).not.toBe(true);
        expect(node.props["aria-disabled"]).not.toBe(true);
        expect(nativeDisabled(node)).toBe(false);
      }
      for (const name of ["Deshacer", "Añadir prórroga", "Quitar prórroga"]) {
        expect(textColor(name)).toBe(LOCKED_TEXT);
      }
      await screen.unmount();
    }
  });

  it("F-M-03 RF-103: the native disabled state stays where spec 001 had it: unlocked «Deshacer» with nothing to undo is disabled, and the same button locked is not", async () => {
    const draw = (locked: boolean) => (
      <GridButtons
        canUndo={false}
        canRemoveOvertime
        locked={locked}
        inHeader={inHeader}
        {...handlers()}
      />
    );
    await render(draw(false));
    expect(nativeDisabled(button("Deshacer"))).toBe(true);
    expect(nativeDisabled(button("Añadir prórroga"))).toBe(false);
    await screen.rerender(draw(true));
    expect(nativeDisabled(button("Deshacer"))).toBe(false);
    await screen.rerender(draw(false));
    expect(nativeDisabled(button("Deshacer"))).toBe(true);
  });

  it("RF-103: locked without an overtime, «Quitar prórroga» is not drawn and «Añadir prórroga» is greyed and pressable", async () => {
    const fn = await renderButtons({
      inHeader,
      locked: true,
      canRemoveOvertime: false,
    });
    expect(
      screen.queryByRole("button", { name: "Quitar prórroga" }),
    ).toBeNull();
    expect(textColor("Añadir prórroga")).toBe(LOCKED_TEXT);
    expect(pressable("Añadir prórroga")).toBe(true);
    await fireEvent.press(button("Añadir prórroga"));
    expect(fn.onLockedPress).toHaveBeenCalledTimes(1);
    expect(fn.onAddOvertime).not.toHaveBeenCalled();
  });

  it("RF-103 RF-106: «Desbloquear» is never greyed: enabled, pressable, not in LOCKED_TEXT, and a quick press calls neither onLockedPress nor onUnlock", async () => {
    const fn = await renderButtons({ inHeader, locked: true });
    expect(button("Desbloquear")).toBeEnabled();
    expect(pressable("Desbloquear")).toBe(true);
    expect(textColor("Desbloquear")).not.toBe(LOCKED_TEXT);
    await fireEvent(button("Desbloquear"), "pressIn");
    await fireEvent(button("Desbloquear"), "pressOut");
    await fireEvent.press(button("Desbloquear"));
    expect(fn.onLockedPress).not.toHaveBeenCalled();
    expect(fn.onUnlock).not.toHaveBeenCalled();
  });

  it("RF-103 RF-102: «Bloquear», shown while unlocked, is not greyed and its press calls onLock and not onLockedPress", async () => {
    const fn = await renderButtons({ inHeader });
    expect(button("Bloquear")).toBeEnabled();
    expect(textColor("Bloquear")).toBe(BLUE);
    await fireEvent.press(button("Bloquear"));
    expect(fn.onLock).toHaveBeenCalledTimes(1);
    expect(fn.onLockedPress).not.toHaveBeenCalled();
  });

  it("RF-103: unlocked, no button ever calls onLockedPress, each calls its own handler and none is greyed but «Deshacer» with nothing to undo", async () => {
    const fn = await renderButtons({ inHeader });
    for (const name of ["Deshacer", "Añadir prórroga", "Quitar prórroga"]) {
      expect(button(name)).toBeEnabled();
      expect(textColor(name)).toBe(BLUE);
      expect(pressable(name)).toBe(true);
      await fireEvent.press(button(name));
    }
    expect(fn.onUndo).toHaveBeenCalledTimes(1);
    expect(fn.onAddOvertime).toHaveBeenCalledTimes(1);
    expect(fn.onRemoveOvertime).toHaveBeenCalledTimes(1);
    expect(fn.onLockedPress).not.toHaveBeenCalled();
  });

  it("RF-103: lock and unlock again on the same buttons: the greying goes with the lock and the own handlers work again", async () => {
    const fn = handlers();
    const draw = (locked: boolean) => (
      <GridButtons
        canUndo
        canRemoveOvertime
        locked={locked}
        inHeader={inHeader}
        {...fn}
      />
    );
    await render(draw(true));
    await fireEvent.press(button("Añadir prórroga"));
    expect(fn.onLockedPress).toHaveBeenCalledTimes(1);
    await screen.rerender(draw(false));
    expect(button("Añadir prórroga")).toBeEnabled();
    expect(textColor("Añadir prórroga")).toBe(BLUE);
    await fireEvent.press(button("Añadir prórroga"));
    expect(fn.onAddOvertime).toHaveBeenCalledTimes(1);
    expect(fn.onLockedPress).toHaveBeenCalledTimes(1);
  });
});
