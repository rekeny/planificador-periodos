// T010 of spec 003 (RF-113, RF-115, E-072): several steps in a row on the share screen: each visit
// reads the team again (a player added, a team renamed) and a double press opens or closes it once.
// Same doubles and steps as team-share.test.tsx.
import {
  fireEvent,
  renderRouter,
  screen,
  testRouter,
} from "expo-router/testing-library";

import { createSquadStore } from "@/state/squad-store";
import { useMockSquadStore } from "../support/mock-app-stores";
import { resetMockDatabase } from "../support/mock-database";
import { freshDraft } from "../support/new-match-form";
import { player } from "../support/team-code-fixtures";
import { saveSharedTeam } from "../support/team-share-fixtures";
import {
  ALEVIN_A,
  CLOSE,
  SHARE,
  drawnTeam,
  labelOf,
  measureArea,
  openShare,
  pressClose,
  pressShare,
  pressTwiceAtOnce,
} from "../support/team-share-screen";
import {
  addViaForm,
  openPlayerForm,
  openTeamAlone,
} from "../support/team-screen";

jest.mock("react-native-svg", () =>
  jest.requireActual("../support/svg-double"),
);
jest.mock("expo-sqlite", () => {
  throw new Error("expo-sqlite was loaded in Jest");
});
jest.mock("@/data/database", () =>
  jest
    .requireActual<typeof import("../support/mock-database")>(
      "../support/mock-database",
    )
    .mockDatabaseModule(),
);
jest.mock("expo-splash-screen", () => ({
  preventAutoHideAsync: jest.fn(() => Promise.resolve(true)),
  hideAsync: jest.fn(() => Promise.resolve()),
}));
jest.mock("@/state/database-ready", () => ({
  initializeDatabase: jest.fn(() => Promise.resolve()),
}));
jest.mock("@/state/app-stores", () =>
  jest
    .requireActual<typeof import("../support/mock-app-stores")>(
      "../support/mock-app-stores",
    )
    .mockAppStoresModule(),
);

let alevin: number;

beforeEach(() => {
  const db = resetMockDatabase();
  alevin = saveSharedTeam(db, ALEVIN_A);
  useMockSquadStore(createSquadStore(db));
  freshDraft(db);
});
afterEach(() => {
  jest.restoreAllMocks();
});

describe("share screen, each visit reads the team again", () => {
  it("RF-113 E-072: after closing, Bea 12 is added with the form and the code is opened again: it decodes with Bea and the first one did not have her", async () => {
    await openShare(alevin);
    const first = drawnTeam();
    expect(first.players.map((p) => p.name)).not.toContain("Bea");
    await pressClose();
    await openPlayerForm();
    await addViaForm("Bea", "12");
    await screen.findByText("Bea");
    expect(screen).toHavePathname(`/teams/${alevin}`);
    await pressShare();
    await screen.findByRole("button", { name: CLOSE });
    await measureArea();
    const second = drawnTeam();
    expect(second.players).toEqual([...ALEVIN_A.players, player("Bea", "12")]);
    expect(first).toEqual(ALEVIN_A);
  });

  it("RF-113 E-072: share, «Cerrar», «Editar equipo», rename the team to «Alevín B» and share again: the label and the decoded name say «Alevín B»", async () => {
    await openShare(alevin);
    expect(screen.getByLabelText(labelOf("Alevín A"))).toBeOnTheScreen();
    await pressClose();
    await fireEvent.press(
      screen.getByRole("button", { name: "Editar equipo" }),
    );
    const name = await screen.findByLabelText("Nombre");
    await fireEvent.changeText(name, "Alevín B");
    await fireEvent.press(screen.getByRole("button", { name: "Guardar" }));
    await screen.findByRole("button", { name: SHARE });
    await pressShare();
    await screen.findByRole("button", { name: CLOSE });
    await measureArea();
    expect(
      screen.getByRole("image", { name: labelOf("Alevín B") }),
    ).toBeOnTheScreen();
    expect(screen.queryByLabelText(labelOf("Alevín A"))).toBeNull();
    expect(drawnTeam().name).toBe("Alevín B");
  });
});

describe("share screen, double presses", () => {
  it("RF-115: «Cerrar» pressed twice in a row goes back once: the coach ends on the team screen, under which there is the list of teams", async () => {
    await renderRouter("./src/app");
    await fireEvent.press(await screen.findByText("Alevín A"));
    await screen.findByRole("button", { name: SHARE });
    await pressShare();
    const close = await screen.findByRole("button", { name: CLOSE });
    await pressTwiceAtOnce(close);
    expect(screen).toHavePathname(`/teams/${alevin}`);
    expect(screen.getByRole("button", { name: SHARE })).toBeOnTheScreen();
    // The share screen left the stack, it was not replaced: Back from the team is the list again.
    await testRouter.back();
    expect(screen).toHavePathname("/");
  });

  it("RF-113: «Compartir equipo» pressed twice in a row opens one share screen: one Back returns to the team", async () => {
    await openTeamAlone(alevin);
    const share = screen.getByRole("button", { name: SHARE });
    await fireEvent.press(share);
    await fireEvent.press(share);
    await screen.findByRole("button", { name: CLOSE });
    expect(screen).toHavePathname(`/teams/${alevin}/share`);
    await testRouter.back();
    expect(screen).toHavePathname(`/teams/${alevin}`);
    expect(screen.queryByRole("button", { name: CLOSE })).toBeNull();
  });

  it("RF-113: a double tap on «Compartir equipo», both presses before the screen is drawn again, also opens one share screen", async () => {
    await openTeamAlone(alevin);
    await pressTwiceAtOnce(screen.getByRole("button", { name: SHARE }));
    await screen.findByRole("button", { name: CLOSE });
    await testRouter.back();
    expect(screen).toHavePathname(`/teams/${alevin}`);
    expect(screen.queryByRole("button", { name: CLOSE })).toBeNull();
  });
});
