// Steps of the tests of «Importar equipo» on the list of teams and of the message of a failed import
// there (T019 of spec 003). This file holds no test calls. A test file that uses it puts
// tests/support/camera-double.ts in place of expo-camera and tests/support/mock-app-stores.ts in
// place of @/state/app-stores, and starts each test with `newDevice()` of team-import-screen.ts.
import { fireEvent, screen, testRouter } from "expo-router/testing-library";

import type { AppDatabase } from "@/data/database-types";
import * as teamRepository from "@/data/team-repository";
import { camera } from "./camera-double";
import { OPEN_FAILED } from "./database-start-harness";
import { SAVE_FAILED } from "./save-error-banner";
import { allowWrites, failWrites } from "./squad-fixtures";
import { codeFor, ELEVEN } from "./team-import-fixtures";
import { pressImport } from "./team-import-screen";

export { OPEN_FAILED, SAVE_FAILED };

export const IMPORT_TEAM = "Importar equipo";
export const NEW_TEAM = "Nuevo equipo";
export const NO_TEAMS = "Todavía no hay equipos. Crea el primero.";

export type Failure = "save" | "read";

/** Each way an import fails after a code was read, with the text the list then shows. */
export const FAILURES: [Failure, string][] = [
  ["save", SAVE_FAILED],
  ["read", OPEN_FAILED],
];

export const button = (name: string) => screen.getByRole("button", { name });

export async function press(name: string): Promise<void> {
  await fireEvent.press(button(name));
}

/**
 * On the import screen: a code is read and the import fails as asked, so that the coach ends on the
 * list of teams. The device recovers afterwards.
 */
export async function failImport(
  db: AppDatabase,
  failure: Failure,
): Promise<void> {
  if (failure === "read") {
    const read = jest
      .spyOn(teamRepository, "listTeams")
      .mockImplementationOnce(() => {
        throw new Error("cannot read");
      });
    await camera.show(codeFor(ELEVEN));
    expect(read).toHaveBeenCalled();
    read.mockRestore();
  } else {
    await camera.show(codeFor(ELEVEN));
    // The team is written and then a player cannot be: the whole import is undone.
    failWrites(db, "players", "INSERT");
    await pressImport();
    allowWrites(db, "players", "INSERT");
  }
  expect(screen).toHavePathname("/");
  expect(testRouter.canGoBack()).toBe(false);
}

/** One message, with that text. */
export function expectMessage(text: string): void {
  expect(screen.getAllByRole("alert")).toHaveLength(1);
  expect(screen.getByRole("alert")).toHaveTextContent(text);
}

export function expectNoMessage(): void {
  expect(screen.queryByRole("alert")).toBeNull();
  expect(screen.queryByText(SAVE_FAILED)).toBeNull();
  expect(screen.queryByText(OPEN_FAILED)).toBeNull();
}
