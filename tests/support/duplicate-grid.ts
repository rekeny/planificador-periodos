// Steps of the tests of two grids of the same match in the stack (SMALL-11, RF-057). This file
// holds no test calls. It adds to match-undo-routes.ts and match-lists.ts without changing them.
// The grids are counted in the real navigator state: queries only see the screen in front.
import { act } from "@testing-library/react-native";
import {
  renderRouter,
  screen,
  testRouter,
  waitFor,
} from "expo-router/testing-library";

import type { AppDatabase } from "@/data/database-types";
import { createSquadStore } from "@/state/squad-store";
import type { MatchSessionStore } from "./match-session-fixtures";
import { pressHandlerOf } from "./match-details";
import { itemButtons } from "./match-lists";
import { useMockSquadStore } from "./mock-app-stores";
import { showGrid } from "./match-undo-routes";

const GRID_ROUTE = "matches/[matchId]/index";
// `useMockSquadStore` is not a hook: the alias keeps the rules-of-hooks lint from reading it as one.
const giveSquadStore = useMockSquadStore;

export type App = Awaited<ReturnType<typeof renderRouter>>;

interface RouteNode {
  readonly name: string;
  readonly params?: object;
  readonly state?: { readonly routes: readonly RouteNode[] };
}

function allRoutes(routes: readonly RouteNode[]): RouteNode[] {
  return routes.flatMap((route) => [
    route,
    ...allRoutes(route.state?.routes ?? []),
  ]);
}

/** The match ID of every grid screen in the stack, from the bottom to the top. */
export function gridsInStack(app: App): string[] {
  const routes: readonly RouteNode[] = app.getRouterState()?.routes ?? [];
  return allRoutes(routes)
    .filter((route) => route.name === GRID_ROUTE)
    .map((route) =>
      String((route.params as { matchId?: unknown } | undefined)?.matchId),
    );
}

/** The screen at that URL as the first one of the app, with the squad store on the database. */
export async function openAppAt(db: AppDatabase, url: string): Promise<App> {
  giveSquadStore(createSquadStore(db));
  return renderRouter("./src/app", { initialUrl: url });
}

/** The team screen, then the grid of the match pushed on top of it. */
export async function openGridOverTeam(seeded: {
  readonly db: AppDatabase;
  readonly teamId: number;
  readonly matchId: number;
}): Promise<App> {
  const app = await openAppAt(seeded.db, `/teams/${seeded.teamId}`);
  await screen.findByRole("button", { name: "Nuevo jugador" });
  await pushGrid(seeded.matchId);
  return app;
}

/** `router.push` of the grid of a match on top of the screen in front, the call-up or the details
 * too. The app ignores the links it receives while it runs (SMALL-12) and no known way in it stacks
 * two grids of a match: this builds that stack for the tests of the SMALL-11 safeguard. */
export async function pushGrid(matchId: number): Promise<void> {
  await testRouter.push(`/matches/${matchId}`);
  await showGrid();
}

/** Two presses on the only match row, both before the screen changes. */
export async function doublePressOnlyRow(): Promise<void> {
  await waitFor(() => expect(itemButtons()).toHaveLength(1));
  const [row] = itemButtons();
  if (row === undefined) throw new Error("No match row");
  const press = pressHandlerOf(row);
  await act(async () => {
    press();
    press();
  });
  await showGrid();
}

/** Spies on `openMatch` and `closeMatch`; call it before the app is opened. */
export function spyOnSession(store: MatchSessionStore) {
  return {
    open: jest.spyOn(store.getState(), "openMatch"),
    close: jest.spyOn(store.getState(), "closeMatch"),
  };
}
