// What the tests of `TeamCodeReader` share (T017 of spec 003): the four texts of the spec's table,
// written here by hand, a render of the reader and what it shows. This file holds no test calls. A
// test file that uses it also puts tests/support/camera-double.ts in place of expo-camera.
import { render, screen } from "@testing-library/react-native";

import { TeamCodeReader } from "@/ui/team-code-reader";
import { camera } from "./camera-double";

export const HINT = "Apunta la cámara al código del otro dispositivo.";
export const DENIED =
  "Sin permiso para usar la cámara no se puede importar un equipo.";
export const OPEN_SETTINGS = "Abrir ajustes";
export const UNAVAILABLE = "No se puede usar la cámara en este dispositivo.";

export async function openReader(reading = true) {
  const onCodeRead = jest.fn<void, [string]>();
  const element = (now: boolean, read = onCodeRead) => (
    <TeamCodeReader reading={now} onCodeRead={read} />
  );
  const view = await render(element(reading));
  return {
    onCodeRead,
    rerender: (now: boolean, read = onCodeRead) =>
      view.rerender(element(now, read)),
    unmount: () => view.unmount(),
  };
}

export const textsOnScreen = (): unknown[] =>
  screen.queryAllByText(/.*/).map((node) => node.props.children);

export const openSettingsButton = () =>
  screen.getByRole("button", { name: OPEN_SETTINGS });

/** The camera with its hint, and nothing else. */
export function expectCamera(): void {
  expect(camera.views()).toBe(1);
  expect(textsOnScreen()).toEqual([HINT]);
}

/** The denied message and its button, with no camera. */
export function expectDenied(): void {
  expect(camera.views()).toBe(0);
  expect(textsOnScreen()).toEqual([DENIED, OPEN_SETTINGS]);
  expect(openSettingsButton()).toBeEnabled();
}

/** Only the message: no camera and no other way to go on. */
export function expectUnavailable(): void {
  expect(camera.views()).toBe(0);
  expect(textsOnScreen()).toEqual([UNAVAILABLE]);
  expect(screen.queryAllByRole("button")).toHaveLength(0);
}

/** While the permission is not known: no camera, no message of a failure and no button. */
export function expectWaiting(): void {
  expect(camera.views()).toBe(0);
  expect(screen.queryByText(DENIED)).toBeNull();
  expect(screen.queryByText(UNAVAILABLE)).toBeNull();
  expect(screen.queryAllByRole("button")).toHaveLength(0);
}

/** Every `console` method that could leak what was read or what the camera said. */
export function spyOnConsole(): () => unknown[][] {
  const spies = (["log", "info", "warn", "error", "debug"] as const).map(
    (name) => jest.spyOn(console, name).mockImplementation(() => undefined),
  );
  return () => spies.flatMap((spy) => spy.mock.calls);
}
