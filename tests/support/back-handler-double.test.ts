// Self-test of tests/support/back-handler-double.ts (T017, RF-103): the double calls the listeners
// as Android does (the last registered first, stopping at the first that returns true), forgets a
// listener that was removed, and says the app would close when nobody handles the press.
import { BackHandler } from "react-native";

import { installBackHandlerDouble } from "./back-handler-double";

afterEach(() => jest.restoreAllMocks());

describe("the Back button double", () => {
  it("RF-103: calls the last registered listener first and stops at the first one that returns true", async () => {
    const back = installBackHandlerDouble();
    const calls: string[] = [];
    BackHandler.addEventListener("hardwareBackPress", () => {
      calls.push("first");
      return true;
    });
    BackHandler.addEventListener("hardwareBackPress", () => {
      calls.push("second");
      return true;
    });
    BackHandler.addEventListener("hardwareBackPress", () => {
      calls.push("third");
      return false;
    });
    const press = await back.press();
    expect(calls).toEqual(["third", "second"]);
    expect(press).toEqual({
      results: [false, true],
      consumed: true,
      exited: false,
    });
    expect(back.listeners()).toBe(3);
  });

  it("RF-103: a press that no listener handles, or with no listener at all, closes the app", async () => {
    const back = installBackHandlerDouble();
    expect(await back.press()).toEqual({
      results: [],
      consumed: false,
      exited: true,
    });
    BackHandler.addEventListener("hardwareBackPress", () => false);
    BackHandler.addEventListener("hardwareBackPress", () => undefined);
    expect(await back.press()).toEqual({
      results: [false, false],
      consumed: false,
      exited: true,
    });
  });

  it("RF-103: a removed listener is not called again, and other events are not recorded", async () => {
    const back = installBackHandlerDouble();
    const first = jest.fn(() => true);
    const second = jest.fn(() => true);
    BackHandler.addEventListener("hardwareBackPress", first);
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      second,
    );
    BackHandler.addEventListener("backPress", () => true);
    expect(back.listeners()).toBe(2);
    subscription.remove();
    expect(back.listeners()).toBe(1);
    await back.press();
    expect(second).not.toHaveBeenCalled();
    expect(first).toHaveBeenCalledTimes(1);
  });

  it("RF-103: each install starts with no listeners, and the real BackHandler is back after restoreAllMocks", async () => {
    const original = BackHandler.addEventListener;
    const back = installBackHandlerDouble();
    expect(back.listeners()).toBe(0);
    expect(BackHandler.addEventListener).not.toBe(original);
    jest.restoreAllMocks();
    expect(BackHandler.addEventListener).toBe(original);
  });
});
