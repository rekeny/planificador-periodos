// Steps of the tests of the name question of the import screen (T020 of spec 003). This file holds no
// test calls. The texts are those of the spec's table, written here by hand. The texts of the
// question are matched character for character, because the default matcher collapses spaces and
// RF-127 asks for exactly one before the bracket. A test file that uses this puts
// tests/support/camera-double.ts in place of expo-camera and tests/support/mock-app-stores.ts in
// place of @/state/app-stores.
import { fireEvent, screen } from "expo-router/testing-library";

import { expectNoSummary, CANCEL } from "./team-import-screen";

export const CREATE = "Crear";
export const questionTitle = (name: string): string =>
  `Ya hay un equipo ${name}`;
export const questionMessage = (newName: string): string =>
  `Se creará uno nuevo llamado ${newName}.`;

const asWritten = { normalizer: (text: string): string => text };

/** The dialogs that are open: a `Modal` that is not visible draws nothing. */
export function openDialogs(): number {
  return screen.container.queryAll((node) => node.type === "Modal").length;
}

export function textFields(): number {
  return screen.container.queryAll((node) => node.type === "TextInput").length;
}

/** One single question, the name one, and nothing of the summary. */
export function expectQuestion(name: string, newName: string): void {
  expect(openDialogs()).toBe(1);
  expect(screen.getByText(questionTitle(name), asWritten)).toBeOnTheScreen();
  expect(
    screen.getByText(questionMessage(newName), asWritten),
  ).toBeOnTheScreen();
  expect(screen.getByRole("button", { name: CREATE })).toBeOnTheScreen();
  expect(screen.getByRole("button", { name: CANCEL })).toBeOnTheScreen();
  expectNoSummary();
  expect(screen.queryByText(/^Se creará un equipo nuevo/)).toBeNull();
}

export function expectNoQuestion(): void {
  expect(screen.queryByText(/^Ya hay un equipo/)).toBeNull();
  expect(screen.queryByRole("button", { name: CREATE })).toBeNull();
}

export async function pressCreate(): Promise<void> {
  await fireEvent.press(screen.getByRole("button", { name: CREATE }));
}

/** Every row that was saved before is still there, unchanged; new rows may follow it. */
export function expectRowsKept(
  before: Record<string, unknown[]>,
  after: Record<string, unknown[]>,
): void {
  for (const [table, rows] of Object.entries(before)) {
    // The counters of the IDs are SQLite's own table, and grow with every new row.
    if (table === "sqlite_sequence") continue;
    expect(after[table]?.slice(0, rows.length)).toEqual(rows);
  }
}
