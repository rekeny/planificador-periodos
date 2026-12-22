// Self-test of tests/support/camera-double.ts (T017 of spec 003): the double records the last props,
// delivers a text only to a view that is reading, fails the mount, answers the permission as the
// test says, reaches the `AppState` listeners and leaves nothing for the next test.
import { act, render, renderHook } from "@testing-library/react-native";
import { createElement } from "react";
import { AppState } from "react-native";

import { camera, CameraView, useCameraPermissions } from "./camera-double";

beforeEach(() => camera.reset());

afterEach(() => jest.restoreAllMocks());

describe("the camera double: the view", () => {
  it("camera double: records the last props and forgets a view that was removed", async () => {
    const view = await render(createElement(CameraView, { facing: "front" }));
    expect(camera.views()).toBe(1);
    expect(camera.props().facing).toBe("front");
    await view.rerender(createElement(CameraView, { facing: "back" }));
    expect(camera.props().facing).toBe("back");
    await view.unmount();
    expect(camera.views()).toBe(0);
    expect(() => camera.props()).toThrow("No camera view is mounted");
  });

  it("camera double: show calls the current onBarcodeScanned", async () => {
    const first = jest.fn();
    const second = jest.fn();
    const view = await render(
      createElement(CameraView, { onBarcodeScanned: first }),
    );
    await view.rerender(
      createElement(CameraView, { onBarcodeScanned: second }),
    );
    await camera.show("text");
    expect(second.mock.calls).toEqual([[{ type: "qr", data: "text" }]]);
    expect(first).not.toHaveBeenCalled();
  });

  it("camera double: show and failMount fail loudly with no view or no handler", async () => {
    await expect(camera.show("text")).rejects.toThrow("No camera view");
    await expect(camera.failMount("x")).rejects.toThrow("No camera view");
    await render(createElement(CameraView, {}));
    await expect(camera.show("text")).rejects.toThrow("not reading");
    await expect(camera.failMount("x")).rejects.toThrow("no onMountError");
  });

  it("camera double: two mounted views are reported instead of picking one", async () => {
    await render(
      createElement(
        CameraView,
        { facing: "back" },
        createElement(CameraView, {}),
      ),
    );
    expect(camera.views()).toBe(2);
    expect(() => camera.props()).toThrow("More than one camera view");
  });

  it("camera double: failMount calls onMountError with the message", async () => {
    const onMountError = jest.fn();
    await render(createElement(CameraView, { onMountError }));
    await camera.failMount("in use");
    expect(onMountError.mock.calls).toEqual([[{ message: "in use" }]]);
  });
});

describe("the camera double: the permission", () => {
  const status = (hook: { current: ReturnType<typeof useCameraPermissions> }) =>
    hook.current[0]?.status ?? null;

  it("camera double: the status is null until the read answers, then what was set", async () => {
    camera.setPermission("denied", { canAskAgain: false });
    const read = camera.holdRead();
    const { result } = await renderHook(() => useCameraPermissions());
    expect(status(result)).toBeNull();
    await read.release();
    expect(result.current[0]).toMatchObject({
      status: "denied",
      granted: false,
      canAskAgain: false,
    });
    expect(camera.reads()).toBe(1);
    expect(camera.requests()).toBe(0);
  });

  it("camera double: a request waits for release and then changes what the system answers", async () => {
    camera.setPermission("undetermined");
    camera.answerRequestWith("denied");
    const question = camera.holdRequest();
    const { result } = await renderHook(() => useCameraPermissions());
    await act(async () => {
      void result.current[1]();
    });
    expect(status(result)).toBe("undetermined");
    await question.release();
    expect(status(result)).toBe("denied");
    expect(camera.requests()).toBe(1);
    await act(async () => {
      await result.current[2]();
    });
    expect(status(result)).toBe("denied");
    expect(camera.reads()).toBe(2);
  });
});

describe("the camera double: AppState and reset", () => {
  it("camera double: appState reaches the listeners still registered, of change only", async () => {
    const kept = jest.fn();
    const removed = jest.fn();
    AppState.addEventListener("change", kept);
    const subscription = AppState.addEventListener("change", removed);
    AppState.addEventListener("memoryWarning", jest.fn());
    expect(camera.appStateListeners()).toBe(2);
    subscription.remove();
    await camera.appState("active");
    expect(kept.mock.calls).toEqual([["active"]]);
    expect(removed).not.toHaveBeenCalled();
    expect(camera.appStateListeners()).toBe(1);
  });

  it("camera double: reset leaves nothing for the next test", async () => {
    camera.setPermission("denied");
    camera.holdRead();
    AppState.addEventListener("change", jest.fn());
    await render(createElement(CameraView, {}));
    camera.reset();
    expect(camera.views()).toBe(0);
    expect(camera.reads()).toBe(0);
    expect(camera.requests()).toBe(0);
    expect(camera.appStateListeners()).toBe(0);
    const { result } = await renderHook(() => useCameraPermissions());
    expect(result.current[0]).toMatchObject({ status: "granted" });
  });
});
