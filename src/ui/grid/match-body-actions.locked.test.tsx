// T015 of spec 002 (RF-103, E-054): the match screen's own buttons «Convocatoria» and «Editar» while
// the screen is locked. Assumed API of src/ui/grid/match-body-actions.tsx, on top of the existing
// one: `ActionButton` gains `locked?: boolean` and `onLockedPress?: () => void`. While `locked` is
// true the button keeps its place with its text in `LOCKED_TEXT` (and, in the body, its grey fill) and
// no native disabled state (F-M-03: on Android a disabled view is never a touch target), stays pressable, and a press calls `onLockedPress` once and never its own `onPress` (so no route
// opens). Unlocked it is as in spec 001 and never calls `onLockedPress`. The hint itself is T016.
import "@/i18n";
import {
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import es from "@/i18n/es.json";
import { ActionButton } from "@/ui/grid/match-body-actions";
import { HEADER_ROW, LOCKED_TEXT } from "@/ui/theme/grid-colors";
import { nativeDisabled } from "../../../tests/support/native-disabled";

const LABEL = es.callUp.title;

const PLACES = [
  ["the body", false, "#ffffff"],
  ["the header", true, "#1d4ed8"],
] as const;

async function renderButton(inHeader: boolean, locked: boolean | undefined) {
  const onPress = jest.fn();
  const onLockedPress = jest.fn();
  await render(
    <ActionButton
      label={LABEL}
      inHeader={inHeader}
      onPress={onPress}
      locked={locked}
      onLockedPress={onLockedPress}
    />,
  );
  return { onPress, onLockedPress };
}

const button = () => screen.getByRole("button", { name: LABEL });
const textColor = (): unknown =>
  StyleSheet.flatten(within(button()).getByText(LABEL).props.style)?.color;
const pressable = (): boolean =>
  button().props.onStartShouldSetResponder?.() === true;

describe.each(PLACES)("action button in %s", (_place, inHeader, normal) => {
  it("RF-103 E-054: locked, it has its text in LOCKED_TEXT and no disabled state, stays pressable, and a press calls onLockedPress once and never onPress", async () => {
    const fn = await renderButton(inHeader, true);
    expect(textColor()).toBe(LOCKED_TEXT);
    expect(button()).toBeEnabled();
    expect(button().props.accessibilityState?.disabled).not.toBe(true);
    expect(pressable()).toBe(true);
    await fireEvent.press(button());
    expect(fn.onLockedPress).toHaveBeenCalledTimes(1);
    expect(fn.onPress).not.toHaveBeenCalled();
  });

  it("F-M-03 RF-103 RF-105: locked, it has no accessibilityState.disabled, no aria-disabled and no disabled prop, and stays greyed: its text in LOCKED_TEXT and, in the body, its fill in HEADER_ROW", async () => {
    await renderButton(inHeader, true);
    expect(button().props.accessibilityState?.disabled).not.toBe(true);
    expect(button().props["aria-disabled"]).not.toBe(true);
    expect(nativeDisabled(button())).toBe(false);
    expect(textColor()).toBe(LOCKED_TEXT);
    const fill = StyleSheet.flatten(button().props.style)?.backgroundColor;
    if (inHeader) expect(fill).toBeUndefined();
    else expect(fill).toBe(HEADER_ROW);
  });

  it.each([false, undefined])(
    "RF-103: unlocked (locked prop %s), it keeps its normal colour and state, a press calls onPress once and onLockedPress never",
    async (locked) => {
      const fn = await renderButton(inHeader, locked);
      expect(textColor()).toBe(normal);
      expect(button()).toBeEnabled();
      expect(pressable()).toBe(true);
      await fireEvent.press(button());
      expect(fn.onPress).toHaveBeenCalledTimes(1);
      expect(fn.onLockedPress).not.toHaveBeenCalled();
    },
  );

  it("RF-103: locked and unlocked again, the colour and the own press come back and onLockedPress is not called by it", async () => {
    const onPress = jest.fn();
    const onLockedPress = jest.fn();
    const draw = (locked: boolean) => (
      <ActionButton
        label={LABEL}
        inHeader={inHeader}
        onPress={onPress}
        locked={locked}
        onLockedPress={onLockedPress}
      />
    );
    await render(draw(true));
    await fireEvent.press(button());
    expect(onLockedPress).toHaveBeenCalledTimes(1);
    await screen.rerender(draw(false));
    expect(textColor()).toBe(normal);
    await fireEvent.press(button());
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onLockedPress).toHaveBeenCalledTimes(1);
  });
});
