// T021 of spec 003 (RF-129, E-068; rule 4 of tasks.md): the messages over the reader in the
// assembled app at 375 × 667 and 667 × 375 (phone) and 1024 × 768 and 768 × 1024 (tablet). Jest has
// no layout engine, so these tests check the configuration: the message is placed over the camera
// view, not where the hint is, nothing cuts it and the camera still fills the screen. The geometry
// is checked on devices (T022, T027). The screen draws no message yet: red.
import { screen } from "expo-router/testing-library";

import { camera } from "../support/camera-double";
import { VERSION_2, WEB_ADDRESS } from "../support/team-import-fixtures";
import {
  expectMessage,
  HINT,
  NEWER_VERSION,
  NOT_A_TEAM,
} from "../support/team-import-messages";
import { newDevice, openImport } from "../support/team-import-screen";
import { ancestorsOf, styleOf } from "../support/team-share-screen";
import { restoreWindow, setWindow } from "../support/window-size";

jest.mock("expo-camera", () => jest.requireActual("../support/camera-double"));
jest.mock("expo-sqlite", () => {
  throw new Error("expo-sqlite was loaded in Jest");
});
jest.mock("@/data/database", () =>
  jest
    .requireActual<typeof import("../support/mock-database")>(
      "../support/mock-database",
    )
    .mockDatabaseModule(),
);
jest.mock("expo-splash-screen", () => ({
  preventAutoHideAsync: jest.fn(() => Promise.resolve(true)),
  hideAsync: jest.fn(() => Promise.resolve()),
}));
jest.mock("@/state/database-ready", () => ({
  initializeDatabase: jest.fn(() => Promise.resolve()),
}));
jest.mock("@/state/app-stores", () =>
  jest
    .requireActual<typeof import("../support/mock-app-stores")>(
      "../support/mock-app-stores",
    )
    .mockAppStoresModule(),
);

beforeEach(() => {
  newDevice();
});
afterEach(async () => {
  jest.restoreAllMocks();
  await restoreWindow();
});

const SIZES = [
  ["a phone in portrait", 375, 667],
  ["a phone in landscape", 667, 375],
  ["a tablet in landscape", 1024, 768],
  ["a tablet in portrait", 768, 1024],
] as const;

const MESSAGES = [
  ["not a team", WEB_ADDRESS, NOT_A_TEAM],
  ["newer version", VERSION_2, NEWER_VERSION],
] as const;

type Element = ReturnType<typeof screen.getByText>;

const cameraView = (): Element => screen.getByTestId("camera-view");

/** The view that takes the message out of the flow, to draw it over the camera view. */
function overlayOf(message: Element): Element {
  const underCamera = ancestorsOf(cameraView());
  const overlay = [message, ...ancestorsOf(message)].find(
    (node) =>
      !underCamera.includes(node) && styleOf(node).position === "absolute",
  );
  if (overlay === undefined) throw new Error("The message is in the flow");
  return overlay;
}

/** Whether `later` is drawn after the camera view, so on top of it, or is raised with `zIndex`. */
function isOnTop(later: Element, overlay: Element): boolean {
  const view = cameraView();
  const inOrder = screen.container.queryAll(
    (node) => node === view || node === later,
  );
  return inOrder[0] === view || (styleOf(overlay).zIndex ?? 0) > 0;
}

/** The camera keeps the whole screen: each view around it, up to the screen itself, takes it all. */
function expectCameraFills(): void {
  expect(styleOf(cameraView()).flex).toBe(1);
  const around = ancestorsOf(cameraView());
  const end = around.findIndex((node) => node.type === "RNSScreen");
  expect(end).toBeGreaterThan(0);
  for (const node of around.slice(0, end)) {
    if (node.type !== "View") continue;
    const style = styleOf(node);
    const fills =
      style.flex === 1 || (style.position === "absolute" && style.bottom === 0);
    expect({ style, fills }).toEqual({ style, fills: true });
  }
}

describe("messages over the reader, in the assembled screen", () => {
  it.each(
    SIZES.flatMap(([device, width, height]) =>
      MESSAGES.map(
        ([kind, code, message]) =>
          [device, kind, width, height, code, message] as const,
      ),
    ),
  )(
    "RF-129 E-068 RF-121 RF-122: on %s, the message «%s» and the hint are both seen, the message whole and over the camera",
    async (_device, _kind, width, height, code, message) => {
      await setWindow(width, height);
      await openImport();
      await camera.show(code);
      expectMessage(message);
      const text = screen.getByText(message);
      const hint = screen.getByText(HINT);
      expect(hint).toBeVisible();
      expect(text.props.numberOfLines).toBeUndefined();
      expect(styleOf(text).height).toBeUndefined();
      const overlay = overlayOf(text);
      expect(styleOf(overlay).height).toBeUndefined();
      expect(isOnTop(text, overlay)).toBe(true);
      // It has its own place: it does not cover the hint, which is anchored at the top.
      const place = styleOf(overlay);
      expect(place.top ?? place.bottom).toBeDefined();
      expect(place.top).not.toBe(styleOf(hint).top);
      expectCameraFills();
    },
  );
});
