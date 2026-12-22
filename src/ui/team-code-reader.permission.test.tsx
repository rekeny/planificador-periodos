// T017: the camera permission of `TeamCodeReader` (RF-119, E-087, E-088; P-14): asked once when it
// was never asked, denied with «Abrir ajustes», read again when the app comes back, and nothing
// left behind when the coach leaves. expo-camera is replaced by tests/support/camera-double.ts.
// `@/ui/team-code-reader` does not exist yet (missing module).
import { act, fireEvent } from "@testing-library/react-native";
import { Linking, Platform } from "react-native";

import { camera } from "../../tests/support/camera-double";
import {
  expectCamera,
  expectDenied,
  expectWaiting,
  openReader,
  openSettingsButton,
  spyOnConsole,
} from "../../tests/support/team-code-reader-screen";

jest.mock("expo-camera", () =>
  jest.requireActual("../../tests/support/camera-double"),
);

let openSettings: jest.Mock<Promise<void>, []>;

beforeEach(() => {
  camera.reset();
  // Already a mock function in Jest: `mockReset` drops the calls of the test before.
  openSettings = jest
    .spyOn(Linking, "openSettings")
    .mockReset()
    .mockImplementation(() => Promise.resolve()) as typeof openSettings;
});

afterEach(() => jest.restoreAllMocks());

describe("TeamCodeReader: asking for the permission", () => {
  it("RF-119: before the permission is known it shows no camera and no message, and asks for nothing yet", async () => {
    camera.holdRead();
    await openReader();
    expect(camera.reads()).toBeGreaterThan(0);
    expectWaiting();
    expect(camera.requests()).toBe(0);
  });

  it("RF-119: never asked, it asks once, waits without camera or message, and shows the camera when granted", async () => {
    camera.setPermission("undetermined");
    const question = camera.holdRequest();
    await openReader();
    expect(camera.requests()).toBe(1);
    expectWaiting();
    await question.release();
    expectCamera();
    expect(camera.requests()).toBe(1);
  });

  it("RF-119 E-087: denied in the system's question, it shows the message and «Abrir ajustes»", async () => {
    camera.setPermission("undetermined");
    camera.answerRequestWith("denied");
    await openReader();
    expectDenied();
    expect(camera.requests()).toBe(1);
    expect(openSettings).not.toHaveBeenCalled();
  });

  it("RF-119: an answer that leaves it never asked does not ask again", async () => {
    camera.setPermission("undetermined");
    camera.answerRequestWith("undetermined");
    const reader = await openReader();
    await reader.rerender(false);
    await reader.rerender(true);
    expect(camera.requests()).toBe(1);
    expect(camera.views()).toBe(0);
  });

  it("RF-119: the system's question coming and going (inactive, active) does not ask a second time", async () => {
    camera.setPermission("undetermined");
    const question = camera.holdRequest();
    await openReader();
    await camera.appState("inactive");
    await camera.appState("active");
    expect(camera.requests()).toBe(1);
    await question.release();
    expectCamera();
    expect(camera.requests()).toBe(1);
  });

  it.each(["granted", "denied", "undetermined"] as const)(
    "RF-119 RF-129: drawing the reader again does not ask again (answer: %s)",
    async (answer) => {
      camera.setPermission("undetermined");
      camera.answerRequestWith(answer);
      const question = camera.holdRequest();
      const reader = await openReader();
      await reader.rerender(false);
      await reader.rerender(true);
      await question.release();
      await reader.rerender(false);
      await reader.rerender(true);
      expect(camera.requests()).toBe(1);
    },
  );
});

describe("TeamCodeReader: permission denied (E-087)", () => {
  it.each([{ canAskAgain: true }, { canAskAgain: false }])(
    "RF-119 E-087: denied from the start ($canAskAgain) it shows the message and the button and asks for nothing",
    async (options) => {
      camera.setPermission("denied", options);
      await openReader();
      expectDenied();
      expect(camera.requests()).toBe(0);
    },
  );

  it("RF-119 E-087: «Abrir ajustes» opens the app's page in the settings once for each press", async () => {
    camera.setPermission("denied");
    const reader = await openReader();
    expect(openSettings).not.toHaveBeenCalled();
    await fireEvent.press(openSettingsButton());
    expect(openSettings.mock.calls).toEqual([[]]);
    expectDenied();
    expect(reader.onCodeRead).not.toHaveBeenCalled();
  });

  it("RF-119: settings that cannot be opened leave the message and the button, with no error", async () => {
    camera.setPermission("denied");
    openSettings.mockImplementation(() =>
      Promise.reject(new Error("No settings screen")),
    );
    const logged = spyOnConsole();
    await openReader();
    await fireEvent.press(openSettingsButton());
    // An unhandled rejection is reported after the microtasks, and Jest fails the test with it.
    await act(async () => new Promise((resolve) => setImmediate(resolve)));
    expectDenied();
    await fireEvent.press(openSettingsButton());
    await act(async () => new Promise((resolve) => setImmediate(resolve)));
    expect(openSettings).toHaveBeenCalledTimes(2);
    expect(logged()).toEqual([]);
  });
});

describe.each(["ios", "android"] as const)(
  "TeamCodeReader: back from the settings on %s (P-14)",
  (os) => {
    beforeEach(() => {
      jest.replaceProperty(Platform, "OS", os);
    });

    it("RF-119: active reads the permission again: granted shows the camera, taken away the message", async () => {
      camera.setPermission("undetermined");
      camera.answerRequestWith("denied");
      await openReader();
      expectDenied();
      camera.setPermission("granted");
      await camera.appState("active");
      expectCamera();
      camera.setPermission("denied", { canAskAgain: true });
      await camera.appState("active");
      expectDenied();
      expect(camera.requests()).toBe(1);
    });

    it("RF-119: inactive and background read nothing", async () => {
      camera.setPermission("denied");
      await openReader();
      const reads = camera.reads();
      camera.setPermission("granted");
      await camera.appState("inactive");
      await camera.appState("background");
      expect(camera.reads()).toBe(reads);
      expectDenied();
      await camera.appState("active");
      expect(camera.reads()).toBe(reads + 1);
      expectCamera();
    });
  },
);

describe("TeamCodeReader: leaving the reader (E-088)", () => {
  it.each([
    ["while the permission is being read", "read"],
    ["while the system's question is open", "request"],
  ] as const)(
    "RF-120 E-088: leaving %s calls nothing when the answer arrives",
    async (_when, held) => {
      camera.setPermission("undetermined");
      const waiting =
        held === "read" ? camera.holdRead() : camera.holdRequest();
      const logged = spyOnConsole();
      const reader = await openReader();
      // The reader is waiting for the answer it will never use.
      expect(camera.reads()).toBeGreaterThan(0);
      const asked = camera.requests();
      expect(asked).toBe(held === "request" ? 1 : 0);
      await reader.unmount();
      await waiting.release();
      expect(camera.requests()).toBe(asked);
      expect(camera.views()).toBe(0);
      expect(camera.appStateListeners()).toBe(0);
      expect(reader.onCodeRead).not.toHaveBeenCalled();
      expect(openSettings).not.toHaveBeenCalled();
      expect(logged()).toEqual([]);
    },
  );

  it("RF-120 E-088: after leaving, a frame still in flight calls nothing and no listener is left", async () => {
    const reader = await openReader();
    expect(camera.appStateListeners()).toBeGreaterThan(0);
    const inFlight = camera.props().onBarcodeScanned;
    await reader.unmount();
    await act(async () => inFlight?.({ type: "qr", data: "late" }));
    expect(inFlight).toEqual(expect.any(Function));
    expect(reader.onCodeRead).not.toHaveBeenCalled();
    expect(camera.appStateListeners()).toBe(0);
    expect(openSettings).not.toHaveBeenCalled();
  });
});
