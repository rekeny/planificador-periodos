// T017: `TeamCodeReader`, the camera that reads a team's code (RF-118, RF-119, RF-120). Props
// { reading, onCodeRead }: with the permission granted it draws the back camera, only for QR codes,
// with the hint, and hands every text read to `onCodeRead` while `reading`. expo-camera is replaced
// by tests/support/camera-double.ts. `@/ui/team-code-reader` does not exist yet (missing module).
import { act, screen } from "@testing-library/react-native";

import { camera } from "../../tests/support/camera-double";
import {
  HINT,
  expectCamera,
  expectUnavailable,
  openReader,
  spyOnConsole,
} from "../../tests/support/team-code-reader-screen";

jest.mock("expo-camera", () =>
  jest.requireActual("../../tests/support/camera-double"),
);

const TEN_MINUTES = 10 * 60 * 1000;

beforeEach(() => camera.reset());

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe("TeamCodeReader: the camera", () => {
  it("RF-118 RF-119: with the permission granted it shows the back camera, only for QR codes, and asks for nothing", async () => {
    await openReader();
    expectCamera();
    expect(camera.props().facing).toBe("back");
    expect(camera.props().barcodeScannerSettings).toEqual({
      barcodeTypes: ["qr"],
    });
    expect(camera.requests()).toBe(0);
  });

  it("RF-118: the hint is visible and is what a screen reader reads for the camera view (D104)", async () => {
    await openReader();
    expect(screen.getByText(HINT)).toBeVisible();
    expect(camera.props().accessibilityLabel).toBe(HINT);
    expect(camera.props().accessible).toBe(true);
    // expo-camera does not support children: what goes over the preview is drawn beside it.
    expect(camera.props().children).toBeUndefined();
  });

  it("RF-118: a text read reaches onCodeRead once, exactly as read", async () => {
    const reader = await openReader();
    expect(camera.props().onBarcodeScanned).toEqual(expect.any(Function));
    await camera.show("PPEQ:1:Alevín A");
    expect(reader.onCodeRead.mock.calls).toEqual([["PPEQ:1:Alevín A"]]);
  });

  it("RF-118: the text goes to the onCodeRead given last, not to the first one", async () => {
    const reader = await openReader();
    const later = jest.fn<void, [string]>();
    await reader.rerender(true, later);
    await camera.show("code");
    expect(later.mock.calls).toEqual([["code"]]);
    expect(reader.onCodeRead).not.toHaveBeenCalled();
  });

  it.each([
    ["an empty text", ""],
    ["spaces at both ends", "  Alevín A \t"],
    ["a web address", "https://example.com/equipo?x=1&y=2"],
    ["3,000 characters", "ñ".repeat(3000)],
    ["a line feed and an emoji", "Alevín\n🏀 A"],
  ])("RF-118 RF-121: %s reaches onCodeRead unchanged", async (_name, text) => {
    const reader = await openReader();
    await camera.show(text);
    expect(reader.onCodeRead.mock.calls).toEqual([[text]]);
  });

  it("RF-118 RF-121: every code is delivered in order, a repeated one too: the reader filters nothing", async () => {
    const reader = await openReader();
    await camera.show("first");
    await camera.show("second");
    await camera.show("second");
    expect(reader.onCodeRead.mock.calls).toEqual([
      ["first"],
      ["second"],
      ["second"],
    ]);
  });
});

describe("TeamCodeReader: reading (D108)", () => {
  it("RF-118: with reading false the camera stays but has no onBarcodeScanned", async () => {
    const reader = await openReader(false);
    expectCamera();
    expect(camera.props().onBarcodeScanned).toBeUndefined();
    expect(reader.onCodeRead).not.toHaveBeenCalled();
  });

  it("RF-118: turning reading true, false and true again gives, takes away and gives back the handler", async () => {
    const reader = await openReader(false);
    await reader.rerender(true);
    await camera.show("one");
    await reader.rerender(false);
    expect(camera.props().onBarcodeScanned).toBeUndefined();
    await reader.rerender(true);
    await camera.show("two");
    expect(reader.onCodeRead.mock.calls).toEqual([["one"], ["two"]]);
  });

  it("RF-118: a frame taken while reading and delivered after it stopped does not reach onCodeRead", async () => {
    const reader = await openReader();
    const inFlight = camera.props().onBarcodeScanned;
    await reader.rerender(false);
    await act(async () => inFlight?.({ type: "qr", data: "late" }));
    expect(inFlight).toEqual(expect.any(Function));
    expect(reader.onCodeRead).not.toHaveBeenCalled();
  });
});

describe("TeamCodeReader: a camera that cannot be used (E-096, D107)", () => {
  const ERROR = "Camera in use by another app";

  it("RF-119 E-096: a camera that does not start gives the message and nothing else, and logs nothing", async () => {
    const logged = spyOnConsole();
    const reader = await openReader();
    await camera.failMount(ERROR);
    expectUnavailable();
    expect(JSON.stringify(screen.toJSON())).not.toContain(ERROR);
    expect(reader.onCodeRead).not.toHaveBeenCalled();
    expect(logged()).toEqual([]);
  });

  it("RF-119 E-096: the message is still there 10 minutes later (D128)", async () => {
    jest.useFakeTimers();
    await openReader();
    await camera.failMount(ERROR);
    await act(async () => jest.advanceTimersByTime(TEN_MINUTES));
    expectUnavailable();
  });

  it("RF-119 E-096: coming back to the app, or reading turning, does not bring the camera back", async () => {
    const reader = await openReader();
    await camera.failMount(ERROR);
    await camera.appState("background");
    await camera.appState("active");
    expectUnavailable();
    await reader.rerender(false);
    await reader.rerender(true);
    expectUnavailable();
  });
});
