// Steps of the lock tests of the match screen (T014 of spec 002). This file holds no test calls. It
// adds to match-screen-grid.ts without changing it. Assumed screen (`/matches/<id>`): «Bloquear»
// (`grid.lock`) is a button right after «Deshacer», in the native header (tablet, phone in
// landscape) or in the toolbar after the grid cells (phone in portrait); while locked, the same
// place holds «Desbloquear» (the `UnlockControl`, held for 2,000 ms) and the corner of the grid
// reads «Pantalla bloqueada» (`grid.locked`). The lock place is the button, or the wrapper around
// it, that is a child of the row of buttons; it has a `minWidth`, the same locked and unlocked.
// Jest has no layout engine: widths are read as configuration (flattened styles).
import { act } from "@testing-library/react-native";
import { fireEvent, screen, within } from "expo-router/testing-library";
import { StyleSheet } from "react-native";

import { VIEWPORT } from "./grid-viewport";
import { afterGrid, inHeader } from "./match-screen-grid";

export const LOCK = "Bloquear";
export const UNLOCK = "Desbloquear";
export const LOCKED_CORNER = "Pantalla bloqueada";
export const HOLD_MS = 2000;

type Node = ReturnType<typeof screen.getByRole>;
export type Style = Record<string, unknown>;

export const styleOf = (node: Node): Style =>
  (StyleSheet.flatten(node.props.style) ?? {}) as Style;

const isHost = (node: Node): boolean => typeof node.type === "string";

/** Moves the fake clock, with the updates it causes. */
export async function advance(ms: number): Promise<void> {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}

export const lockButtons = () =>
  screen.queryAllByRole("button", { name: LOCK });
export const unlockButtons = () =>
  screen.queryAllByRole("button", { name: UNLOCK });
export const lockButton = () => screen.getByRole("button", { name: LOCK });
export const unlockButton = () => screen.getByRole("button", { name: UNLOCK });

/** Whether the corner of the grid says the screen is locked. */
export const cornerShown = (): boolean =>
  screen.queryByText(LOCKED_CORNER) !== null;

/** Whether the lock place shows «Desbloquear» and not «Bloquear». */
export const isLockedLook = (): boolean =>
  unlockButtons().length === 1 && lockButtons().length === 0;

/** A touch on «Bloquear»: the finger goes down, comes up, and the press follows, as React Native sends it. */
export async function pressLock(): Promise<void> {
  await fireEvent(lockButton(), "pressIn");
  await fireEvent(lockButton(), "pressOut");
  await fireEvent.press(lockButton());
}

/**
 * Lifts the finger that is down on the lock place: `pressOut`, then `press`, which is how a touch
 * ends. The place holds one and the same control locked or unlocked, so it is whichever shows now
 * (F-M-01). A touch that began on «Desbloquear» must end before the next touch on the place begins.
 */
export async function liftFinger(): Promise<void> {
  const place = unlockButtons()[0] ?? lockButtons()[0];
  if (place === undefined) throw new Error("No lock place on the screen");
  await fireEvent(place, "pressOut");
  await fireEvent.press(place);
}

/** The finger on «Desbloquear» for `ms`; with `release` it lifts afterwards, even if it unlocked. */
export async function holdUnlock(ms: number, release = true): Promise<void> {
  await fireEvent(unlockButton(), "pressIn");
  await advance(ms);
  if (release) await liftFinger();
}

/** A quick press and release, as the double tap of a screen reader sends it. */
export async function quickPress(): Promise<void> {
  await fireEvent(unlockButton(), "pressIn");
  await fireEvent(unlockButton(), "pressOut");
  await fireEvent.press(unlockButton());
}

/** The accessible name of a button: its label, or the text it shows. */
export function nameOf(button: Node): string {
  const label: unknown = button.props.accessibilityLabel;
  if (typeof label === "string") return label;
  const [text] = within(button).getAllByText(/./);
  return String(text?.props.children);
}

/** The buttons in the native header, in tree order. */
export const headerNames = (): string[] =>
  screen
    .queryAllByRole("button")
    .filter((button) => inHeader(button))
    .map(nameOf);

/** The buttons that come after the grid (the toolbar of a phone in portrait), in tree order. */
export const toolbarNames = (): string[] =>
  screen
    .queryAllByRole("button")
    .filter((button) => !inHeader(button) && afterGrid(button))
    .map(nameOf);

const countButtons = (node: Node): number =>
  within(node).queryAllByRole("button").length;

/** The row of buttons the element belongs to: the nearest host above it with more than one button. */
export function rowOf(button: Node): Node {
  let node = button.parent;
  while (node !== null) {
    if (isHost(node) && countButtons(node) > 1) return node;
    node = node.parent;
  }
  throw new Error("The button has no row of buttons");
}

/** The lock place: the button, or what wraps it, that sits directly in the row of buttons. */
export function slotRoot(button: Node): Node {
  const row = rowOf(button);
  let node: Node = button;
  while (node.parent !== null && node.parent !== row) node = node.parent;
  return node;
}

/** The `minWidth` of the lock place: the nearest host, from the button up to its row, that sets one. */
export function slotMinWidth(button: Node): unknown {
  const row = rowOf(button);
  let node: Node | null = button;
  while (node !== null && node !== row) {
    if (isHost(node) && typeof styleOf(node).minWidth === "number") {
      return styleOf(node).minWidth;
    }
    node = node.parent;
  }
  return undefined;
}

function walk(node: Node, skip: ReadonlySet<Node>): unknown[] {
  if (skip.has(node)) return ["LOCK PLACE"];
  const kids = node.children
    .filter((child): child is Node => typeof child !== "string")
    .flatMap((child) => walk(child, skip));
  if (!isHost(node)) return kids;
  if (node.props.testID === VIEWPORT) return ["GRID"];
  return [{ type: node.type, testID: node.props.testID, children: kids }];
}

/**
 * The host tree of the whole screen, with the grid and the lock place left out: what must be the
 * same locked and unlocked (no element above or below the grid comes or goes, RF-110).
 */
export function screenShape(): unknown[] {
  const place = lockButtons()[0] ?? unlockButtons()[0];
  if (place === undefined) throw new Error("No lock place on the screen");
  return walk(screen.container, new Set([slotRoot(place)]));
}

/** The grid container's flattened style: what its size depends on. */
export const gridContainerStyle = (): Style =>
  styleOf(screen.getByTestId(VIEWPORT));
