// Steps of the tests of the messages over the reader of the import screen (T021 of spec 003). This
// file holds no test calls. The two texts are those of the spec's table, written here by hand. A
// test file that uses this puts tests/support/camera-double.ts in place of expo-camera and
// tests/support/mock-app-stores.ts in place of @/state/app-stores.
import { screen } from "expo-router/testing-library";

import { camera } from "./camera-double";
import { HINT } from "./team-code-reader-screen";
import { openDialogs } from "./team-import-name-in-use";
import { isReading, topScreenTexts } from "./team-import-screen";

export { HINT };
export const NOT_A_TEAM =
  "Este código no es un equipo del Planificador de periodos.";
export const NEWER_VERSION =
  "Este código es de una versión más nueva de la app. Actualiza la app en este dispositivo.";

// Hidden elements count: a message that is only hidden is still in the tree.
const anywhere = { includeHiddenElements: true } as const;

/** Every message drawn anywhere, seen or not. */
export function messagesDrawn(): unknown[] {
  return screen
    .queryAllByText(/^Este código/, anywhere)
    .map((node) => node.props.children);
}

/** One message, which can be seen, and on the screen nothing but it and the reader's hint. */
export function expectMessage(text: string): void {
  expect(messagesDrawn()).toEqual([text]);
  expect(screen.getByText(text)).toBeVisible();
  expect([...topScreenTexts()].sort()).toEqual([HINT, text].sort());
}

export function expectNoMessage(): void {
  expect(messagesDrawn()).toEqual([]);
}

/** The reader is in front, reading, with no dialog over it (D94). */
export function expectReaderOpen(): void {
  expect(screen).toHavePathname("/teams/import");
  expect(camera.views()).toBe(1);
  expect(isReading()).toBe(true);
  expect(openDialogs()).toBe(0);
}
