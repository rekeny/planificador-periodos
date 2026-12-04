// T015 of spec 002 (RF-103, RF-104, E-052, E-053): a grid cell while the screen is locked. Assumed
// API of src/ui/grid/grid-cell.tsx, on top of the one of T054 and T065: two new optional props,
// `locked?: boolean` and `onLockedPress?: () => void`. While `locked` is true a tap and a long press
// on any cell, empty or marked, call `onLockedPress` once and never `onTapCell` or `onLongPressCell`;
// the cell keeps its look and carries no native disabled state (F-M-03: on Android a disabled view is
// never a touch target, so the press would not arrive). The release that ends a long press
// is not also a tap. Unlocked (the prop missing or false) `onLockedPress` is never called. The hint
// itself is T016. The gesture is driven as in grid-cell.long-press.test.tsx.
import "react-native-gesture-handler/jestSetup";
import "@/i18n";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import type { CellState } from "@/domain/grid";
import { GridCell } from "@/ui/grid/grid-cell";
import { ROW_BASE } from "@/ui/theme/grid-colors";
import { nativeDisabled } from "../../../tests/support/native-disabled";
import { hold, longPressId } from "../../../tests/support/cell-long-press";
import {
  cellOf,
  type CellOptions,
} from "../../../tests/support/grid-cell-views";

const STATES: readonly CellState[] = ["empty", "starter", "sub"];

interface Handlers {
  readonly onTapCell: jest.Mock;
  readonly onLongPressCell: jest.Mock;
  readonly onLockedPress: jest.Mock;
}

function handlers(): Handlers {
  return {
    onTapCell: jest.fn(),
    onLongPressCell: jest.fn(),
    onLockedPress: jest.fn(),
  };
}

function element(
  options: CellOptions,
  locked: boolean | undefined,
  fn: Handlers,
) {
  const { view, name } = cellOf(options);
  return (
    <GestureHandlerRootView>
      <GridCell
        cell={view}
        playerName={name}
        rowBackground={ROW_BASE}
        cellWidth={44}
        rowHeight={44}
        onTapCell={fn.onTapCell}
        onLongPressCell={fn.onLongPressCell}
        locked={locked}
        onLockedPress={fn.onLockedPress}
      />
    </GestureHandlerRootView>
  );
}

async function renderCell(options: CellOptions, locked?: boolean) {
  const fn = handlers();
  await render(element(options, locked, fn));
  return { ...fn, id: longPressId(7, options.column ?? "P2") };
}

const button = () => screen.getByRole("button");

// What is drawn, without what only a screen reader gets: two drawings differ when their looks differ.
function look(): string {
  return JSON.stringify(screen.toJSON(), (key, value: unknown) =>
    ["accessibilityState", "aria-disabled", "accessibilityLabel"].includes(key)
      ? undefined
      : value,
  );
}

async function tapOnce(): Promise<void> {
  await fireEvent(button(), "pressIn");
  await fireEvent(button(), "pressOut");
  await fireEvent.press(button());
}

describe("grid cell, locked", () => {
  it.each(STATES)(
    "RF-103 E-052: a tap on a locked %s cell calls onLockedPress once and never onTapCell or onLongPressCell",
    async (state) => {
      const fn = await renderCell({ state }, true);
      await tapOnce();
      expect(fn.onLockedPress).toHaveBeenCalledTimes(1);
      expect(fn.onTapCell).not.toHaveBeenCalled();
      expect(fn.onLongPressCell).not.toHaveBeenCalled();
    },
  );

  it.each(STATES)(
    "RF-103 E-053: a long press on a locked %s cell calls onLockedPress once and never onLongPressCell or onTapCell",
    async (state) => {
      const fn = await renderCell({ state }, true);
      await hold(fn.id);
      expect(fn.onLockedPress).toHaveBeenCalledTimes(1);
      expect(fn.onLongPressCell).not.toHaveBeenCalled();
      expect(fn.onTapCell).not.toHaveBeenCalled();
    },
  );

  it.each(STATES)(
    "RF-103: the full press, hold and release on a locked %s cell is one call to onLockedPress, the release is not also a tap",
    async (state) => {
      const fn = await renderCell({ state }, true);
      await fireEvent(button(), "pressIn");
      await hold(fn.id);
      await fireEvent(button(), "pressOut");
      await fireEvent.press(button());
      expect(fn.onLockedPress).toHaveBeenCalledTimes(1);
      expect(fn.onTapCell).not.toHaveBeenCalled();
      expect(fn.onLongPressCell).not.toHaveBeenCalled();
    },
  );

  it.each([
    ["fails because the finger moved (the grid scrolls)", "fails"],
    ["is cancelled by the system", "isCancelled"],
    ["has begun but not yet activated", "isOnlyBegun"],
  ] as const)(
    "RF-104: a long press that %s on a locked cell calls nothing, so scrolling the grid never shows the hint",
    async (_name, finger) => {
      const fn = await renderCell({ state: "starter" }, true);
      await hold(fn.id, finger);
      expect(fn.onLockedPress).not.toHaveBeenCalled();
      expect(fn.onTapCell).not.toHaveBeenCalled();
      expect(fn.onLongPressCell).not.toHaveBeenCalled();
    },
  );

  it.each(STATES)(
    "RF-103 RF-104 E-052: a locked %s cell keeps the look it had and the same label, and carries no disabled state",
    async (state) => {
      const fn = handlers();
      await render(element({ state }, false, fn));
      const label = button().props.accessibilityLabel as string;
      const unlockedLook = look();
      expect(button()).toBeEnabled();
      expect(button().props.accessibilityState?.disabled).not.toBe(true);
      await screen.rerender(element({ state }, true, fn));
      expect(button()).toBeEnabled();
      expect(button().props.accessibilityState?.disabled).not.toBe(true);
      expect(button().props.accessibilityLabel).toBe(label);
      expect(look()).toBe(unlockedLook);
      expect(screen.getAllByRole("button")).toHaveLength(1);
    },
  );
});

describe("grid cell, locked, native state", () => {
  it.each(STATES)(
    "F-M-03 RF-103 RF-105: a locked %s cell has no accessibilityState.disabled, no aria-disabled and no disabled prop, so on Android it is a touch target and a press reaches onLockedPress",
    async (state) => {
      const fn = await renderCell({ state }, true);
      const props = button().props;
      expect(props.accessibilityState?.disabled).not.toBe(true);
      expect(props["aria-disabled"]).not.toBe(true);
      expect(props.disabled).not.toBe(true);
      expect(nativeDisabled(button())).toBe(false);
      expect(button().props.onStartShouldSetResponder?.()).toBe(true);
      await tapOnce();
      expect(fn.onLockedPress).toHaveBeenCalledTimes(1);
    },
  );
});

describe("grid cell, not locked", () => {
  it.each(
    STATES.flatMap((state) => [
      [state, "false"] as const,
      [state, "missing"] as const,
    ]),
  )(
    "RF-103: an unlocked %s cell, locked prop %s, taps through and never calls onLockedPress",
    async (state, how) => {
      const fn = await renderCell(
        { state },
        how === "false" ? false : undefined,
      );
      await tapOnce();
      await hold(fn.id);
      expect(fn.onLockedPress).not.toHaveBeenCalled();
      expect(fn.onTapCell).toHaveBeenCalledTimes(1);
    },
  );

  it("RF-103: unlocked again after a lock, a tap calls onTapCell and a long press on a marked cell calls onLongPressCell, with no further call to onLockedPress", async () => {
    const fn = handlers();
    await render(element({ state: "starter" }, true, fn));
    await fireEvent.press(button());
    expect(fn.onLockedPress).toHaveBeenCalledTimes(1);
    await screen.rerender(element({ state: "starter" }, false, fn));
    await tapOnce();
    await hold(longPressId(7, "P2"));
    expect(fn.onTapCell).toHaveBeenCalledTimes(1);
    expect(fn.onLongPressCell).toHaveBeenCalledTimes(1);
    expect(fn.onLockedPress).toHaveBeenCalledTimes(1);
  });
});
