// Steps of the import-screen tests (T018 of spec 003). This file holds no test calls. The screen is
// `/teams/import`, pushed over the list of teams by navigating inside the app, because a link that
// starts the app never opens it (RF-117). The texts are those of the spec's table, written here by
// hand. A test file that uses this puts tests/support/camera-double.ts in place of expo-camera and
// tests/support/mock-app-stores.ts in place of @/state/app-stores.
import { router } from "expo-router";
import {
  act,
  fireEvent,
  renderRouter,
  screen,
  testRouter,
} from "expo-router/testing-library";

import type { AppDatabase } from "@/data/database-types";
import { listTeams } from "@/data/team-repository";
import { createSquadStore } from "@/state/squad-store";
import { camera } from "./camera-double";
import { forgetTeamImports, useMockSquadStore } from "./mock-app-stores";
import { resetMockDatabase } from "./mock-database";
import { headerTitles } from "./team-screen";

export const TITLE = "Importar equipo";
export const IMPORT = "Importar";
export const CANCEL = "Cancelar";
export const DUPLICATE_7 = "Hay jugadores con el mismo dorsal: 7.";
export const summaryTitle = (name: string): string =>
  `¿Importar el equipo ${name}?`;
export const ONE_PLAYER = "Se creará un equipo nuevo con su jugador.";
export const playersMessage = (count: number): string =>
  `Se creará un equipo nuevo con sus ${count} jugadores.`;

/** A new device: an empty database, its squad store and a camera with the permission granted. */
export function newDevice(): AppDatabase {
  const db = resetMockDatabase();
  // Not a hook: the alias keeps the rules-of-hooks lint from reading it as one.
  const giveSquadStore = useMockSquadStore;
  giveSquadStore(createSquadStore(db));
  forgetTeamImports();
  camera.reset();
  return db;
}

/** Lets the pending effects of the screen run. */
export async function settle(): Promise<void> {
  await act(async () => undefined);
}

export async function openList(): Promise<void> {
  await renderRouter("./src/app");
  await settle();
}

/** «Importar equipo» over the screen that is in front (its button arrives in T019). */
export async function pushImport(): Promise<void> {
  await act(async () => router.push("/teams/import"));
}

/** The import screen over the list of teams. */
export async function openImport(): Promise<void> {
  await openList();
  await pushImport();
  expect(screen).toHavePathname("/teams/import");
  expect(headerTitles().at(-1)).toBe(TITLE);
}

/** The camera view is mounted and hands over what it reads. */
export function isReading(): boolean {
  return camera.props().onBarcodeScanned !== undefined;
}

export function expectSummary(name: string, message: string): void {
  expect(screen.getByText(summaryTitle(name))).toBeOnTheScreen();
  expect(screen.getByText(message)).toBeOnTheScreen();
  expect(screen.getByRole("button", { name: IMPORT })).toBeOnTheScreen();
  expect(screen.getByRole("button", { name: CANCEL })).toBeOnTheScreen();
}

export function expectNoSummary(): void {
  expect(screen.queryByText(/^¿Importar el equipo/)).toBeNull();
  expect(screen.queryByRole("button", { name: IMPORT })).toBeNull();
}

export async function pressImport(): Promise<void> {
  await fireEvent.press(screen.getByRole("button", { name: IMPORT }));
}

export async function pressCancel(): Promise<void> {
  await fireEvent.press(screen.getByRole("button", { name: CANCEL }));
}

/** The list of teams is the only screen: no reader left behind and no question. */
export function expectBackOnList(): void {
  expect(screen).toHavePathname("/");
  expect(testRouter.canGoBack()).toBe(false);
  expect(camera.views()).toBe(0);
  expectNoSummary();
}

export function teamIdOf(db: AppDatabase, name: string): number {
  const [team, ...others] = listTeams(db).filter((one) => one.name === name);
  if (team === undefined || others.length > 0) {
    throw new Error(`Not exactly one team named ${name}`);
  }
  return team.id;
}

export const teamNames = (db: AppDatabase): string[] =>
  listTeams(db)
    .map((team) => team.name)
    .sort();

interface JsonNode {
  readonly type: string;
  readonly props: Record<string, unknown>;
  readonly children: readonly (JsonNode | string)[] | null;
}

function nodesUnder(node: JsonNode | string): JsonNode[] {
  if (typeof node === "string") return [];
  return [node, ...(node.children ?? []).flatMap(nodesUnder)];
}

const textOf = (node: JsonNode | string): string =>
  typeof node === "string" ? node : (node.children ?? []).map(textOf).join("");

/** The texts of the screen in front only, in order: the screens under it stay drawn. */
export function topScreenTexts(): string[] {
  const tree = screen.toJSON() as unknown as JsonNode | JsonNode[] | null;
  const roots = tree === null ? [] : [tree].flat();
  const screens = roots
    .flatMap(nodesUnder)
    .filter(
      (node) =>
        (node.type === "RNSScreen" || node.type === "RNSModalScreen") &&
        node.props.stackPresentation !== undefined,
    );
  const top = screens.at(-1);
  if (top === undefined) throw new Error("No screen is drawn");
  return nodesUnder(top)
    .filter((node) => node.type === "Text")
    .map(textOf);
}

/** The player rows of the team screen in front: what is drawn between its two headings. */
export function playerTexts(): string[] {
  const texts = topScreenTexts();
  const from = texts.indexOf("Jugadores");
  const to = texts.indexOf("Partidos");
  if (from < 0 || to < from) throw new Error("This is not a team screen");
  return texts.slice(from + 1, to);
}
