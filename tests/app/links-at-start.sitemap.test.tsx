// SEC-003-04 (RF-117, D92): with the app config of the repository, Expo Router has no `_sitemap`
// screen: a link to it that starts the app shows «Pantalla no encontrada», with no list of routes
// that leads to the camera. Jest gives Expo Router no app config, so `expo-constants` is replaced by
// the one Expo resolves from app.json and app.config.js, which is what the app reads on a device.
import { renderRouter, screen, act } from "expo-router/testing-library";

import es from "@/i18n/es.json";
import { camera } from "../support/camera-double";
import { newDevice } from "../support/team-import-screen";

let mockLink: string | null = null;
let mockLinkReads = 0;

jest.mock("expo-linking", () => ({
  ...jest.requireActual<object>("expo-linking"),
  getLinkingURL: () => {
    mockLinkReads += 1;
    return mockLink;
  },
  createURL: () => "planificadorperiodos:///",
}));
jest.mock("expo-constants", () => {
  const actual = jest.requireActual<{ default: object }>("expo-constants");
  const { getConfig } =
    jest.requireActual<typeof import("expo/config")>("expo/config");
  const appConfig = getConfig(process.cwd(), {
    skipSDKVersionRequirement: true,
  }).exp;
  return {
    ...actual,
    __esModule: true,
    default: new Proxy(actual.default, {
      get: (target, key) =>
        key === "expoConfig" ? appConfig : Reflect.get(target, key),
    }),
  };
});
jest.mock("expo-camera", () => jest.requireActual("../support/camera-double"));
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

/** The app opened by the system with that link. */
async function startWith(address: string): Promise<void> {
  newDevice();
  mockLink = address;
  mockLinkReads = 0;
  await renderRouter("./src/app", { initialUrl: null });
  await act(async () => undefined);
  // Without this, a link that never reached the app would look like a link that leads nowhere.
  expect(mockLinkReads).toBeGreaterThan(0);
}

function expectNotFound(): void {
  expect(screen.getByText(es.notFound.screenMessage)).toBeOnTheScreen();
  expect(screen.queryByText(/import\.tsx/)).toBeNull();
  expect(screen.queryByText(/sitemap/i)).toBeNull();
  expect(camera.views()).toBe(0);
  expect(camera.requests()).toBe(0);
}

describe("a link to Expo Router's sitemap", () => {
  it.each([
    "planificadorperiodos://_sitemap",
    "planificadorperiodos:///_sitemap",
    "planificadorperiodos:///_sitemap?x=1",
  ])(
    "RF-117 SEC-003-04: started by %s, the app shows «Pantalla no encontrada» and no list of routes",
    async (address) => {
      await startWith(address);

      expectNotFound();
    },
  );

  it("RF-117 SEC-003-04: the address /_sitemap inside the app matches no screen", async () => {
    newDevice();

    await renderRouter("./src/app", { initialUrl: "/_sitemap" });
    await act(async () => undefined);

    expectNotFound();
  });

  it("RF-117 SEC-003-04: with that app config, a start with no link still shows the list of teams", async () => {
    newDevice();

    await renderRouter("./src/app", { initialUrl: "/" });
    await act(async () => undefined);

    expect(screen).toHavePathname("/");
    expect(screen.queryByText(es.notFound.screenMessage)).toBeNull();
  });
});
