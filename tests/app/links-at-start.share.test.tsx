// T023 of spec 003, the share half of S8 (RF-117, D92), finding F-003-07: an app started by a link
// to a team's share screen shows the list of teams and no code. The link reaches the app as on a
// device: `expo-linking` gives it to Expo Router, which asks `redirectSystemPath` and then resolves
// the route. `renderRouter`'s `initialUrl` is not used (null), because it rewrites the address
// before the filter sees it. Real src/app routes and the real squad store on the in-memory database.
import {
  act,
  renderRouter,
  screen,
  testRouter,
} from "expo-router/testing-library";

import { createSquadStore } from "@/state/squad-store";
import { useMockSquadStore } from "../support/mock-app-stores";
import { resetMockDatabase } from "../support/mock-database";
import { saveSharedTeam } from "../support/team-share-fixtures";
import { ALEVIN_A, CONTENT, HINT, SHARE } from "../support/team-share-screen";

// `useMockSquadStore` is not a hook: the alias keeps the rules-of-hooks lint from reading it as one.
const giveSquadStore = useMockSquadStore;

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

/** The app opened by the system with that link, on a device with one team. */
async function startWith(linkTo: (teamId: number) => string) {
  const db = resetMockDatabase();
  const teamId = saveSharedTeam(db, ALEVIN_A);
  const store = createSquadStore(db);
  giveSquadStore(store);
  const shareTeam = jest.spyOn(store.getState(), "shareTeam");
  mockLink = linkTo(teamId);
  mockLinkReads = 0;
  await renderRouter("./src/app", { initialUrl: null });
  await act(async () => undefined);
  // Without this, a link that never reached the app would look like a link that was refused.
  expect(mockLinkReads).toBeGreaterThan(0);
  return { teamId, shareTeam };
}

function expectNoCode(shareTeam: jest.SpyInstance): void {
  expect(shareTeam).not.toHaveBeenCalled();
  expect(screen.queryByTestId(CONTENT)).toBeNull();
  expect(screen.queryByText(HINT)).toBeNull();
}

const SCHEME = "planificadorperiodos:";
type Link = [string, (id: number) => string];
const link = (
  name: string,
  linkTo: (id: number) => string = (id) => name.replace("<id>", String(id)),
): Link => [name, linkTo];
const encoded = (id: number) => encodeURIComponent(`/teams/${id}/share`);

const TO_SHARE: Link[] = [
  link(`${SCHEME}///teams/<id>/share`),
  link(`${SCHEME}//teams/<id>/share`),
  link(`${SCHEME}/teams/<id>/share`),
  link(`${SCHEME}teams/<id>/share`),
  link("PLANIFICADORPERIODOS:///teams/<id>/share"),
  link(`${SCHEME}///teams/<id>/share?teamId=2`),
  link(`${SCHEME}///teams/<id>/share#top`),
  link(`${SCHEME}///teams/<id>/share//`),
  link(`${SCHEME}////teams//<id>//share`),
  link(
    `${SCHEME}///teams/%3<id>/share`,
    (id) => `${SCHEME}///teams/%3${id}/share`,
  ),
  link(`${SCHEME}///teams/x/%2e%2e/<id>/share`),
  link(`${SCHEME}//teams/../<id>/share`),
  link(`${SCHEME}///teams\\<id>\\share`),
  link(`${SCHEME}///teams/<id>/sh\tare`),
  link(`${SCHEME}///teams/<id>/share `),
  link(`${SCHEME}//user@teams/<id>/share`),
  link(
    "?__expo_url=<share path>",
    (id) => `${SCHEME}///?__expo_url=${encoded(id)}`,
  ),
  link(
    "expo-development-client/?url=<share path>",
    (id) => `${SCHEME}//expo-development-client/?url=${encoded(id)}`,
  ),
  link("exp+planificador-periodos:///teams/<id>/share"),
  link("https://example.com/teams/<id>/share"),
  link(`${SCHEME}///teams/abc/share`),
];

// expo-router 58.1.1 does not resolve these to the share screen, so the filter may leave them alone
// (T023 S6). They stay here so that a router that starts resolving one is noticed.
const ELSEWHERE: Link[] = [
  link(`${SCHEME}///TEAMS/<id>/SHARE`),
  link(`${SCHEME}///teams/<id>/%73hare`),
  link(`${SCHEME}///%74eams/<id>/share`),
  link(`${SCHEME}///teams%2F<id>%2Fshare`),
  link(`${SCHEME}///teams/<id>%2Fshare`),
  link(`${SCHEME}///(x)/teams/<id>/share`),
  link(`${SCHEME}///teams/<id>/(x)/share`),
  link(`${SCHEME}///teams/<id>/share/index`),
  link(`${SCHEME}///teams/<id>/share%20`),
  link(`${SCHEME}///--/teams/<id>/share`),
  link("exp://127.0.0.1:8081/--/teams/<id>/share"),
  link(`${SCHEME}///teams/<id>?screen=share`),
  link("https://teams/<id>/share"),
  link(" /teams/<id>/share"),
  link("///teams/<id>/share"),
  link(
    "a launcher address wrapped twice",
    (id) =>
      `${SCHEME}///?__expo_url=${encodeURIComponent(`${SCHEME}///?__expo_url=${encoded(id)}`)}`,
  ),
];

describe("an app started by a link to a team's share screen", () => {
  it.each(TO_SHARE)(
    "RF-117 D92: %j shows the list of teams and no code",
    async (_name, linkTo) => {
      const { shareTeam } = await startWith(linkTo);
      expectNoCode(shareTeam);
      expect(screen).toHavePathname("/");
      expect(screen.getByText(ALEVIN_A.name)).toBeTruthy();
      expect(testRouter.canGoBack()).toBe(false);
    },
  );

  it.each(ELSEWHERE)("RF-117: %j shows no code", async (_name, linkTo) => {
    expectNoCode((await startWith(linkTo)).shareTeam);
  });
});

// The controls: links of these kinds do reach the app and are followed.
describe("an app started by a link to another screen", () => {
  it.each([
    link(`${SCHEME}///teams/<id>`),
    link(
      "?__expo_url=<team path>",
      (id) => `${SCHEME}///?__expo_url=%2Fteams%2F${id}`,
    ),
  ])("RF-117: %j opens the team's screen", async (_name, linkTo) => {
    const { teamId, shareTeam } = await startWith(linkTo);
    expect(screen).toHavePathname(`/teams/${teamId}`);
    expect(screen.getByRole("button", { name: SHARE })).toBeTruthy();
    expectNoCode(shareTeam);
  });
});
