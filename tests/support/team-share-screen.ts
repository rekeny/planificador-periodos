// Steps of the share-screen tests (T010 of spec 003). This file holds no test calls.
// CONTRACT the Implementer must meet (tests pin behaviour, not mechanism; Jest has no layout engine,
// so the two measured views are found by test ID, as the grid viewport of spec 001 is):
//   1. `src/app/teams/[teamId]/share.tsx` draws, for a team that has a code, one View with testID
//      "share-content" that holds everything the screen draws: a View with testID "share-code-area"
//      (the room for the code, with `onLayout`, `flex: 1` or `flexGrow` of 1 so it takes what is
//      left) and, outside that area, the hint and the button «Cerrar». «share-content» is a column
//      when the window is taller than wide (the hint and the button under the code) and a row when
//      it is wider than tall (beside it); the code comes first in the tree either way.
//   2. `TeamQrCode` is drawn inside «share-code-area» with `size` equal to the shorter side of the
//      size that area last reported, and nothing is drawn while that size has a zero side (before
//      the first report included). The window size may be read from `useWindowDimensions` or from an
//      `onLayout` of «share-content»: the tests turn the window and also report to «share-content».
//   3. The team screen draws «Compartir equipo» as a button after the row that holds «Nuevo partido»
//      and «Nuevo jugador», outside that row.
// The code is read back from what the screen drew: the `d` of the one Path (react-native-svg is
// replaced by tests/support/svg-double.tsx in every screen test), painted with `paintedModules`
// and read with jsQR and the real `decodeTeamCode`.
import { router } from "expo-router";
import {
  act,
  fireEvent,
  renderRouter,
  screen,
  testRouter,
  waitFor,
} from "expo-router/testing-library";
import { StyleSheet } from "react-native";
import type { ViewStyle } from "react-native";

import type { SharedTeam } from "@/domain/team-code";
import { decodeTeamCode } from "@/domain/team-code-decode";
import { paintedModules } from "./path-modules";
import { readModules } from "./qr-reading";
import { elementsNamed } from "./svg-double";
import type { RenderedElement } from "./svg-double";
import { player } from "./team-code-fixtures";
import { openTeamAlone } from "./team-screen";

export const SHARE = "Compartir equipo";
export const CLOSE = "Cerrar";
export const HINT =
  "Abre “Importar equipo” en el otro dispositivo y apunta la cámara a este código.";
export const TOO_LARGE =
  "Este equipo tiene demasiados datos para un solo código.";
export const NOT_FOUND = "No se ha encontrado: puede que se haya borrado.";
export const AREA = "share-code-area";
export const CONTENT = "share-content";
export const labelOf = (name: string): string => `Código QR del equipo ${name}`;

export type Element = ReturnType<typeof screen.getByTestId>;

/** E-067: Alevín A, 10 active players and Luis, number 00, deactivated, in database order. */
export const ALEVIN_A: SharedTeam = {
  name: "Alevín A",
  category: "2014",
  defaultFormat: 6,
  players: [
    ["Mateo", "9"],
    ["Hugo", "4"],
    ["Pablo", "12"],
    ["Álex", "7"],
    ["Luis", "00"],
    ["Iván", "15"],
    ["Sergio", "3"],
    ["Dani", "21"],
    ["Marc", "10"],
    ["Nico", "5"],
    ["Rubén", "8"],
  ].map(([name, number]) =>
    player(name as string, number as string, name !== "Luis"),
  ),
};

export interface Area {
  readonly width: number;
  readonly height: number;
}
export const DEFAULT_AREA: Area = { width: 300, height: 340 };

/** What the device reports for the view with that test ID, as after a layout pass. */
export async function reportLayout(
  testID: string,
  { width, height }: Area,
): Promise<void> {
  await fireEvent(screen.getByTestId(testID), "layout", {
    nativeEvent: { layout: { x: 0, y: 0, width, height } },
  });
}

/** The room for the code reports its size, when the screen has one (a team too large has none). */
export async function measureArea(area: Area = DEFAULT_AREA): Promise<void> {
  if (screen.queryByTestId(AREA) !== null) await reportLayout(AREA, area);
}

/** The window turns or changes: the window events and the report of «share-content», if it asks. */
export async function reportContent(
  width: number,
  height: number,
): Promise<void> {
  const content = screen.queryByTestId(CONTENT);
  if (typeof content?.props.onLayout === "function") {
    await reportLayout(CONTENT, { width, height });
  }
}

export async function pressShare(): Promise<void> {
  await fireEvent.press(screen.getByRole("button", { name: SHARE }));
}

/**
 * Presses the same button twice before anything is drawn again, as a double tap does: both handlers
 * run in the same turn, so the second one sees the screen as it was for the first.
 */
export async function pressTwiceAtOnce(
  button: ReturnType<typeof screen.getByRole>,
): Promise<void> {
  await act(async () => {
    await Promise.all([fireEvent.press(button), fireEvent.press(button)]);
  });
}

export async function pressClose(): Promise<void> {
  await fireEvent.press(screen.getByRole("button", { name: CLOSE }));
}

/** The team screen as the only route, «Compartir equipo» pressed, the room for the code measured. */
export async function openShare(
  teamId: number,
  area: Area = DEFAULT_AREA,
): Promise<void> {
  await openTeamAlone(teamId);
  await pressShare();
  await waitFor(() => expect(screen).toHavePathname(`/teams/${teamId}/share`));
  await measureArea(area);
}

/**
 * The share route as the only screen. It is reached by navigation inside the app, because a link
 * never opens it (RF-117): the app starts on the list and the route takes its place.
 */
export async function openShareAlone(id: number | string): Promise<void> {
  await renderRouter("./src/app");
  await act(async () => undefined);
  await act(async () =>
    router.replace({
      pathname: "/teams/[teamId]/share",
      params: { teamId: String(id) },
    }),
  );
  // NotFound is also what other screens show: it must be this route that is in front.
  expect(screen).toHavePathname(`/teams/${id}/share`);
  expect(testRouter.canGoBack()).toBe(false);
}

export const images = (): Element[] => screen.queryAllByRole("image");

function oneElement(name: string): RenderedElement {
  const found = elementsNamed(
    screen.toJSON() as RenderedElement | RenderedElement[] | null,
    name,
  );
  if (found.length !== 1) throw new Error(`${found.length} ${name} drawn`);
  return found[0] as RenderedElement;
}

/** `width` and `height` the one drawn Svg was given. */
export function codeSize(): { width: unknown; height: unknown } {
  const { width, height } = oneElement("Svg").props;
  return { width, height };
}

/** The `viewBox` of the one drawn Svg, as text. */
export function codeViewBox(): string {
  return String(oneElement("Svg").props.viewBox);
}

/** The text of the code on the screen, read from its path as a camera would. */
export function drawnText(): string {
  const side = String(oneElement("Svg").props.viewBox).split(" ")[2];
  const n = Number(side) - 8;
  const cells = paintedModules(String(oneElement("Path").props.d), n + 8);
  const modules = cells.slice(4, n + 4).map((row) => row.slice(4, n + 4));
  const read = readModules(modules);
  if (read === null) throw new Error("jsQR found no code on the screen");
  return read.text;
}

/** The team the code on the screen carries, read with the real decoder. */
export function drawnTeam(): SharedTeam {
  const reading = decodeTeamCode(drawnText());
  if (reading.kind !== "team") throw new Error(`not a team: ${reading.kind}`);
  return reading.team;
}

export function ancestorsOf(element: Element): Element[] {
  const found: Element[] = [];
  for (let up = element.parent; up !== null; up = up.parent) found.push(up);
  return found;
}

export const styleOf = (element: Element): ViewStyle =>
  (StyleSheet.flatten(element.props.style) ?? {}) as ViewStyle;

/** Every Console error and warning that mentions a store update while rendering. */
export function renderingWarnings(spy: jest.SpyInstance): string[] {
  return spy.mock.calls
    .map((call) => String(call[0]))
    .filter((text) => /Cannot update a component/.test(text));
}

/** `fetch` is a spy that answers nothing: any call is a network call (RF-117). */
export function spyOnFetch(): jest.Mock {
  const fetchSpy = jest.fn();
  Object.defineProperty(globalThis, "fetch", {
    value: fetchSpy,
    configurable: true,
    writable: true,
  });
  return fetchSpy;
}

/** Lets the pending effects and microtasks of the screen settle. */
export async function settle(): Promise<void> {
  await act(async () => undefined);
}

/** An element and everything under it, in tree order. */
function treeOf(root: Element): Element[] {
  return [
    root,
    ...root.children.flatMap((child) =>
      typeof child === "string" ? [] : treeOf(child),
    ),
  ];
}

/**
 * The rank of each element among those given, by its place in the tree under `root` (the content
 * of the share screen unless told otherwise): [0, 1, 2] is already in tree order.
 */
export function inTreeOrder(
  elements: readonly Element[],
  root: Element = screen.getByTestId(CONTENT),
): number[] {
  const all = treeOf(root);
  const places = elements.map((element) => all.indexOf(element));
  if (places.includes(-1)) throw new Error("An element is not under the root");
  const sorted = [...places].sort((a, b) => a - b);
  return places.map((place) => sorted.indexOf(place));
}

/** The whole screen as the root of `inTreeOrder`. */
export function wholeScreen(): Element {
  if (screen.root === null) throw new Error("Nothing is rendered");
  return screen.root;
}
