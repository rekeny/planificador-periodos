// Steps of the tests of «Limpiar cuadrícula» in the match details (T011 of spec 002, RF-089 to RF-094).
// This file holds no test calls. It adds to match-details.ts and match-details-actions.ts without
// changing them. Assumed screen (`/matches/<id>/edit`, src/app/matches/[matchId]/edit.tsx):
//   - a button «Limpiar cuadrícula» (`grid.clear`) inside the details' scroll container, after
//     «Guardar» and before «Borrar partido», with the outline style of «Borrar partido»; it is
//     `disabled` (greyed with LOCKED_TEXT) while the session's `view.canClearGrid` is false;
//   - pressing it while active opens ONE confirmation (a `Modal` made by `ChoiceDialog` in confirm mode)
//     with `confirm.clearGrid.*`, which closes only with its own buttons; confirming calls the
//     session's `clearGrid()`: `saved` and `unchanged` close the dialog and stay on the details,
//     `saveFailed` closes it and shows `error.saveFailed` (an alert) under the button.
import {
  fireEvent,
  screen,
  testRouter,
  within,
} from "expo-router/testing-library";
import { StyleSheet } from "react-native";

import type { MarkSeed } from "./match-details-actions";
import { pressInDialog } from "./match-details-actions";
import { cellButtons } from "./match-screen-grid";
import { waitForPathname } from "./new-match-save";

export const CLEAR_BUTTON = "Limpiar cuadrícula";
export const CLEAR_TITLE = "¿Limpiar la cuadrícula?";
export const CLEAR_MESSAGE = "Se borrarán todas las marcas del partido.";
export const CLEAR_CONFIRM = "Limpiar";
export const CLEAR_DIALOG_TEXTS = [
  CLEAR_TITLE,
  CLEAR_MESSAGE,
  "Cancelar",
  CLEAR_CONFIRM,
];
/** The colour of the label of «Borrar partido» and of the active clear button (the outline style). */
export const OUTLINE_RED = "#b00020";

/** E-034: 6 periods, P1 to P5 with 5 X each (rows 0 to 4) and P6 with 4 X and a circled X. 10 players. */
export const E034_MARKS: readonly MarkSeed[] = [
  ...[1, 2, 3, 4, 5].flatMap((period) =>
    [0, 1, 2, 3, 4].map((row): MarkSeed => [row, "P", period, "starter"]),
  ),
  [0, "P", 6, "starter"],
  [1, "P", 6, "starter"],
  [2, "P", 6, "starter"],
  [3, "P", 6, "starter"],
  [4, "P", 6, "sub"],
];

/** E-039: P1 with 3 X. */
export const THREE_X_IN_P1: readonly MarkSeed[] = [
  [0, "P", 1, "starter"],
  [1, "P", 1, "starter"],
  [2, "P", 1, "starter"],
];

/** The «Limpiar cuadrícula» of the details: exactly one, the grid under the details is hidden. */
export function clearButton(): ReturnType<typeof screen.getByRole> {
  return screen.getByRole("button", { name: CLEAR_BUTTON });
}

export async function pressClear(): Promise<void> {
  await fireEvent.press(clearButton());
}

/** The confirm button of the open confirmation, read inside its `Modal`. */
export async function confirmClear(): Promise<void> {
  await pressInDialog(CLEAR_CONFIRM);
}

/** The shape of a button as the eye sees it, to compare two buttons: border, radius and height. */
export function outlineOf(node: ReturnType<typeof screen.getByRole>) {
  const { borderWidth, borderColor, borderRadius, minHeight } =
    (StyleSheet.flatten(node.props.style) ?? {}) as Record<string, unknown>;
  return { borderWidth, borderColor, borderRadius, minHeight };
}

/** The colour of the label of a button. */
export function labelColour(
  node: ReturnType<typeof screen.getByRole>,
): unknown {
  const label = within(node).getByText(CLEAR_BUTTON);
  return (StyleSheet.flatten(label.props.style) as { color?: unknown }).color;
}

/** From the details back to the grid under it. */
export async function backToGrid(matchId = 1): Promise<void> {
  await testRouter.back();
  await waitForPathname(`/matches/${matchId}`);
}

/**
 * The Texts of the details' scroll container, in the tree order, that are the clear button's label or
 * the save error (the grid under the details shows its own error too, outside this container).
 */
export function clearLabelAndErrors(error: string): string[] {
  return screen
    .getByTestId("form-scroll")
    .queryAll(
      (node) =>
        node.type === "Text" &&
        (node.props.children === CLEAR_BUTTON || node.props.children === error),
    )
    .map((node) => String(node.props.children));
}

/** Whether every cell of the (focused) grid reads «casilla vacía». */
export function allCellsEmpty(): boolean {
  return cellButtons().every((cell) =>
    String(cell.props.accessibilityLabel).endsWith("casilla vacía"),
  );
}
