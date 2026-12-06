// What the warning tests read from a rendered grid. This file holds no test calls.
// How the warnings are drawn (spec 001 T059, changed by spec 002 T006 and T022; the accessible labels
// of the cells, the header titles «P1» and the counters stay as T054/T083 fixed them):
//   - colours: `src/ui/theme/warning-colors.ts` exports `LIGHT_RED`, `RED_ROW` and `WARNING_BANNER`. A
//     light red cell is the cell's own pressable (role button) with `backgroundColor: LIGHT_RED` in its
//     flattened style and no border of its own: its edges are the grid line of every cell, 1 point right
//     and bottom in `GRID_LINE` and 0 top and left (RF-099, RF-095; `cellsOffGridLines`). A player in red is a whole row (RF-098): the part of the
//     player column holding the name has `backgroundColor: RED_ROW` on the name's own View (the
//     nearest ancestor of the name Text that has a background) and every cell of the row, free periods
//     and overtimes included, has `backgroundColor: RED_ROW` on its pressable, except a light red
//     cell, which keeps its own fill. The text of a row is never red (RF-100). Any other row, cell or
//     name has none of these colours (nothing is coloured by default, RF-061, RF-096).
//   - header marks: a Text with testID `column-mark-<ColumnKey>` («column-mark-P3», «column-mark-OT1»)
//     whose only child is «!» or «≠» (from `grid.header.incompleteMark` / `inconsistentMark`), drawn
//     next to the title Text «P3», which stays its own Text. A column with no mark has no such Text.
//   - general warning: a Text with the text of `warning.ruleImpossible`, above the grid. The view that
//     holds it and the call-up range banner has testID `warning-banners` (present whenever one of
//     the two banners is drawn) and gets `onLayout` for `bannersHeight`.
//   - screen reader (spec 002 T007, RF-111): the name's Text is read as its name, and as its name followed
//     by `PLAYER_IN_RED_LABEL` while the row is in red; the label sits on the name's Text (or a view
//     above it), see `readAs`. Number, counter and the cells' labels never carry the phrase.
//   - legend: a view with testID `warning-legend` under the general warning, with `onLayout` for
//     `legendHeight`, holding exactly one Text per legend item with the text of `warning.<item>` and
//     no other Text (a swatch, if any, has no text). With nothing to explain it is not drawn.
import { screen, within } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import type { LegendItem } from "@/domain/legend";
import { GRID_LINE } from "@/ui/theme/grid-colors";
import { LIGHT_RED, RED_ROW } from "@/ui/theme/warning-colors";

/** What a screen reader adds to the name of a player in red (RF-111, `grid.playerInRedLabel`). */
export const PLAYER_IN_RED_LABEL = "no cumple la regla del tramo";

export const RULE_IMPOSSIBLE =
  "Con las casillas vacías que quedan en el tramo ya no se puede cumplir la regla para todos.";

export const LEGEND_TEXT: Record<LegendItem, string> = {
  lightRedCell: "Si la marcas, no descansará el mínimo del tramo.",
  playerInRed: "Fila en rojo: no cumple la regla del tramo.",
  incompletePeriod: "Periodo incompleto: tiene menos de 5 titulares.",
  inconsistentPeriod:
    "Periodo incoherente: hay un cambio pero menos de 5 titulares. ¿Has quitado la X de quien salió?",
};

export const BANNERS = "warning-banners";
export const LEGEND = "warning-legend";
const MARK_PREFIX = "column-mark-";

type Node = ReturnType<typeof screen.getByTestId>;

function flat(node: Node): Record<string, unknown> {
  return (StyleSheet.flatten(node.props.style) ?? {}) as Record<
    string,
    unknown
  >;
}

export const backgroundOf = (node: Node): unknown => flat(node).backgroundColor;
export const colourOf = (node: Node): unknown => flat(node).color;

const CELL_LABEL = /, (P|PR)\d+: /;

const labelOf = (cell: Node): string =>
  String(cell.props.accessibilityLabel).split(": ")[0] ?? "";

function cellsWhere(test: (cell: Node) => boolean): string[] {
  return screen
    .queryAllByRole("button", { name: CELL_LABEL })
    .filter(test)
    .map(labelOf)
    .sort();
}

/** The labels of the cells with the light red background, as «Jugador 1, P4», sorted. */
export const lightRedCells = (): string[] =>
  cellsWhere((cell) => backgroundOf(cell) === LIGHT_RED);

/** The labels of the cells drawn with the row-in-red background, sorted (RF-098). */
export const redCells = (): string[] =>
  cellsWhere((cell) => backgroundOf(cell) === RED_ROW);

/**
 * The cells whose edges are not exactly the grid line of every cell (RF-099, RF-095), sorted: 1 point on
 * the right and at the bottom in `GRID_LINE`, 0 on the top and the left. An edge is read from its own
 * key or, failing that, from `borderWidth` / `borderColor`. Empty when no cell has a border of its own.
 */
export const cellsOffGridLines = (): string[] =>
  cellsWhere((cell) => {
    const style = flat(cell);
    const width = (side: string) =>
      Number(style[`border${side}Width`] ?? style.borderWidth ?? 0);
    const colour = (side: string) =>
      style[`border${side}Color`] ?? style.borderColor;
    return !(
      width("Right") === 1 &&
      width("Bottom") === 1 &&
      width("Top") === 0 &&
      width("Left") === 0 &&
      colour("Right") === GRID_LINE &&
      colour("Bottom") === GRID_LINE
    );
  });

/** The cells of one player, in tree order, by the name in their labels, as «Jugador 1». */
export const cellsOf = (player: string): Node[] =>
  screen.queryAllByRole("button", {
    name: new RegExp(`^${player}${CELL_LABEL.source}`),
  });

/** The background of the player-column part of a row: the nearest one at or above the name's Text. */
export function rowBackgroundOf(name: Node): unknown {
  for (let node: Node | null = name; node !== null; node = node.parent) {
    const background = backgroundOf(node);
    if (background !== undefined) return background;
  }
  return undefined;
}

/** The names, among the texts «Jugador n», whose row is drawn in red, sorted (RF-098). */
export function redPlayers(): string[] {
  return screen
    .queryAllByText(/^Jugador \d+$/)
    .filter((name) => rowBackgroundOf(name) === RED_ROW)
    .map((name) => String(name.props.children))
    .sort();
}

/**
 * What VoiceOver and TalkBack read for a name's Text (RF-111): the accessibility label of the Text or
 * of the nearest enclosing view that has one, else the text itself. The separator between the name
 * and `PLAYER_IN_RED_LABEL` is not pinned: tests read it through `readingOf`.
 */
export function readAs(name: Node): string {
  for (let node: Node | null = name; node !== null; node = node.parent) {
    const label = node.props.accessibilityLabel ?? node.props["aria-label"];
    if (typeof label === "string") return label;
  }
  return String(name.props.children);
}

/** How a reading relates to the name and to the phrase of a player in red, to compare as data. */
export function readingOf(read: string, name: string) {
  return {
    startsWithName: read.startsWith(name),
    endsWithPhrase: read.endsWith(PLAYER_IN_RED_LABEL),
    phrases: read.split(PLAYER_IN_RED_LABEL).length - 1,
  };
}

/** The mark of every column that has one: { P1: "!", P3: "≠" }. */
export function headerMarks(): Record<string, string> {
  const marks: Record<string, string> = {};
  for (const mark of screen.queryAllByTestId(new RegExp(`^${MARK_PREFIX}`))) {
    marks[String(mark.props.testID).slice(MARK_PREFIX.length)] = String(
      mark.props.children,
    );
  }
  return marks;
}

/** The Texts of the legend, in order; empty when the legend is not drawn. */
export function legendTexts(): string[] {
  const legend = screen.queryByTestId(LEGEND);
  if (legend === null) return [];
  return within(legend)
    .queryAllByText(/./)
    .map((text) => String(text.props.children));
}

export function generalWarningShown(): boolean {
  return screen.queryByText(RULE_IMPOSSIBLE) !== null;
}

/** Everything the warnings draw on the grid, as plain data to compare. */
export function warningsDrawn() {
  return {
    lightRed: lightRedCells(),
    inRed: redPlayers(),
    marks: headerMarks(),
    general: generalWarningShown(),
    legend: legendTexts(),
  };
}

/** Where a text starts in the drawn tree: a smaller number is earlier (above) in the screen. */
export function positionOf(text: string): number {
  const at = JSON.stringify(screen.toJSON()).indexOf(JSON.stringify(text));
  if (at < 0) throw new Error(`«${text}» is not drawn`);
  return at;
}
