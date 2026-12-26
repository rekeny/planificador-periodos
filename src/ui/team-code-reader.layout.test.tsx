// T017: `TeamCodeReader` at the phone and tablet sizes of rule 4 of tasks.md (RF-129, E-068). Jest
// has no layout engine, so these tests check the configuration: the camera and everything above it
// fill their space, and no text is cut. The geometry is checked on devices (T022, T027).
// `@/ui/team-code-reader` does not exist yet (missing module).
import { screen } from "@testing-library/react-native";
import { StyleSheet, type ViewStyle } from "react-native";

import { camera } from "../../tests/support/camera-double";
import {
  DENIED,
  HINT,
  OPEN_SETTINGS,
  UNAVAILABLE,
  openReader,
} from "../../tests/support/team-code-reader-screen";
import { restoreWindow, setWindow } from "../../tests/support/window-size";

jest.mock("expo-camera", () =>
  jest.requireActual("../../tests/support/camera-double"),
);

const SIZES = [
  [375, 667],
  [667, 375],
  [1024, 768],
  [768, 1024],
] as const;

type Node = ReturnType<typeof screen.getByTestId>;

const styleOf = (node: Node): ViewStyle =>
  (StyleSheet.flatten(node.props.style as ViewStyle) ?? {}) as ViewStyle;

const isAbsoluteFill = (style: ViewStyle): boolean =>
  style.position === "absolute" &&
  [style.top, style.right, style.bottom, style.left].every((v) => v === 0);

const fills = (style: ViewStyle): boolean =>
  style.flex === 1 ||
  style.flexGrow === 1 ||
  isAbsoluteFill(style) ||
  (style.width === "100%" && style.height === "100%");

/** The element and every one above it, up to the root of what was rendered. */
function upFrom(node: Node): Node[] {
  const above: Node[] = [];
  for (
    let at: Node | null = node;
    at !== null && at !== screen.container;
    at = at.parent
  ) {
    above.push(at);
  }
  return above;
}

/** Every element in drawing order: what comes later is drawn on top. */
function inOrder(node: Node): Node[] {
  const below = node.children.flatMap((child) =>
    typeof child === "string" ? [] : inOrder(child),
  );
  return [node, ...below];
}

function expectNotCut(text: string): void {
  const shown = screen.getByText(text);
  expect(shown).toBeVisible();
  expect(shown.props.numberOfLines).toBeUndefined();
}

beforeEach(() => camera.reset());

afterEach(async () => {
  await restoreWindow();
  jest.restoreAllMocks();
});

describe.each(SIZES)("TeamCodeReader at %i × %i", (width, height) => {
  beforeEach(() => setWindow(width, height));

  it("RF-129 E-068: the camera fills the reader, with the hint visible over it and not cut", async () => {
    await openReader();
    const view = screen.getByTestId("camera-view");
    const chain = upFrom(view);
    // Only the styles are compared: printing a whole element in a failure crashes Jest.
    expect(chain.map(styleOf).filter((style) => !fills(style))).toEqual([]);
    expectNotCut(HINT);
    // A camera laid over the whole reader must not be drawn over its own hint.
    if (isAbsoluteFill(styleOf(view))) {
      const order = inOrder(screen.container);
      const hint = screen.getByText(HINT);
      const raised = upFrom(hint).some(
        (node) => (styleOf(node).zIndex ?? 0) > 0,
      );
      expect(raised || order.indexOf(hint) > order.indexOf(view)).toBe(true);
    }
  });

  it("RF-129 E-068: the denied message and its button are visible and not cut", async () => {
    camera.setPermission("denied");
    await openReader();
    expectNotCut(DENIED);
    expectNotCut(OPEN_SETTINGS);
  });

  it("RF-129 E-068: the message of a camera that cannot be used is visible and not cut", async () => {
    await openReader();
    await camera.failMount("no camera");
    expectNotCut(UNAVAILABLE);
  });
});
