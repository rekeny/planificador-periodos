// T023 of spec 003 (RF-117, D92), finding F-003-07: the link that starts the app never opens the
// share screen of a team or the import screen. Expo Router gives `redirectSystemPath` the whole
// address the system launched the app with, and afterwards reads the route from what it returns, so
// every odd form here that the router resolves to one of those two screens must give "/". The forms
// were checked against expo-router 58.1.1; links-at-start.share.test.tsx opens the share ones.
// Here and not next to the filter: Expo Router would treat a test file in src/app/ as a route.
import { redirectSystemPath } from "@/app/+native-intent";

const SCHEME = "planificadorperiodos:";

const atStart = (path: string) => redirectSystemPath({ path, initial: true });

/** A path, and the same path as the address the system launches the app with. */
const bareAndLink = (paths: readonly string[]): string[] =>
  paths.flatMap((path) => [path, `${SCHEME}//${path}`]);

/** The address inside the reserved parameter that the router unwraps after the filter has run. */
const wrapped = (target: string): string =>
  `${SCHEME}///?__expo_url=${encodeURIComponent(target)}`;
const legacyWrapped = (target: string): string =>
  `${SCHEME}//expo-development-client/?url=${encodeURIComponent(target)}`;

const BLOCKED = ["/teams/import", "/teams/5/share", "/teams/123/share"];

const OTHER_ROUTES = [
  "/",
  "/teams/5",
  "/teams/new",
  "/teams/5/edit",
  "/teams/5/players/new",
  "/teams/5/matches/new",
  "/matches",
  "/matches/3",
];

describe("the link that starts the app: the two screens a link never opens", () => {
  it.each(BLOCKED)("RF-117 D92: %s gives the list of teams", (path) => {
    expect(atStart(path)).toBe("/");
  });

  it.each(bareAndLink(OTHER_ROUTES))(
    "RF-117: %s is another route and comes back unchanged",
    (path) => {
      expect(atStart(path)).toBe(path);
    },
  );

  it.each(bareAndLink([...BLOCKED, ...OTHER_ROUTES]))(
    "RF-117 SEC-S11-1: %s received while the app runs is ignored",
    (path) => {
      expect(redirectSystemPath({ path, initial: false })).toBeNull();
    },
  );
});

describe("the link that starts the app: boundaries", () => {
  it.each([
    ...bareAndLink([
      "/teams/import?a=1",
      "/teams/5/share?a=1",
      "/teams/import?x=/teams/1",
      "/teams/5/share?x=/teams/1",
      "/teams/import#top",
      "/teams/5/share#top",
      "/teams/import/",
      "/teams/5/share/",
      "/teams/5/share//",
      "/TEAMS/IMPORT",
      "/Teams/5/Share",
    ]),
    `${SCHEME}//teams/import`,
    `${SCHEME}//teams/5/share`,
    `${SCHEME}///teams/5/share?x=1`,
    `${SCHEME}/teams/5/share`,
    `${SCHEME}teams/5/share`,
    "PLANIFICADORPERIODOS:///teams/5/share",
    "teams/5/share",
    "teams/import",
  ])("RF-117 D92: %s gives the list of teams", (path) => {
    expect(atStart(path)).toBe("/");
  });

  // «<any>» team: these show no code today, but they are the share screen.
  it.each(
    bareAndLink([
      "/teams/abc/share",
      "/teams/new/share",
      "/teams/import/share",
      "/teams/[teamId]/share?teamId=1",
      "/teams/5/share?teamId=2",
    ]),
  )(
    "RF-117: %s is the share screen of a team and gives the list of teams",
    (path) => {
      expect(atStart(path)).toBe("/");
    },
  );

  it.each(
    bareAndLink([
      "/teams/importar",
      "/teams/imports",
      "/teams/5/shared",
      "/teams/5/sharex",
      "/teams/share",
      "/teams/5?next=/teams/5/share",
      "/matches/3?next=/teams/import",
      "/matches/3#/teams/5/share",
    ]),
  )("RF-117: %s is a near miss and comes back unchanged", (path) => {
    expect(atStart(path)).toBe(path);
  });
});

describe("the link that starts the app: odd data", () => {
  it.each([
    ...bareAndLink([
      "/teams/%35/share",
      "//teams/import",
      "/teams//import",
      "//teams/5/share",
      "/teams//5//share",
      "/teams/./import",
      "/teams/./5/share",
      "/teams/../teams/import",
      "/teams/x/../5/share",
      "/teams/x/%2e%2e/5/share",
      "/teams/5/share/.",
      "/teams\\5\\share",
      "/teams\\import",
      "/teams/5/sh\tare",
      "/teams/5/sh\nare",
      "/teams/import ",
      "/teams/5/share ",
    ]),
    ` ${SCHEME}///teams/5/share `,
    // In the form with a host, «teams» is not part of the path that dot segments can remove.
    `${SCHEME}//teams/../5/share`,
    `${SCHEME}//teams/x/../import`,
    `${SCHEME}//user@teams/5/share`,
    `${SCHEME}\\\\\\teams\\5\\share`,
  ])("RF-117 D92: %j gives the list of teams", (path) => {
    expect(atStart(path)).toBe("/");
  });

  it.each([
    "exp+planificador-periodos:///teams/5/share",
    "other://teams/import",
    "my_app://teams/5/share",
    "https://example.com/teams/5/share",
    "http://example.com/teams/import",
  ])(
    "RF-117: %s, which the router reads as one of the two screens, gives the list of teams",
    (path) => {
      expect(atStart(path)).toBe("/");
    },
  );

  it.each([
    wrapped("/teams/5/share"),
    wrapped("/teams/import"),
    wrapped(`${SCHEME}///teams/5/share`),
    `${SCHEME}///teams/5?__expo_url=%2Fteams%2F5%2Fshare`,
    legacyWrapped("/teams/5/share"),
    legacyWrapped(`${SCHEME}//teams/import`),
    legacyWrapped("https://example.com/teams/5/share"),
    `${SCHEME}///teams/5/share?__expo_disable_fab=1`,
  ])(
    "RF-117 D92: the launcher address %s, unwrapped by the router into one of the two screens, gives the list of teams",
    (path) => {
      expect(atStart(path)).toBe("/");
    },
  );

  it.each([
    "",
    "/",
    `${SCHEME}//`,
    `${SCHEME}///`,
    wrapped("/matches/3"),
    legacyWrapped("http://10.0.0.5:8081"),
    `${SCHEME}///teams/5?__expo_disable_fab=1`,
  ])("RF-117: %j leads elsewhere and comes back unchanged", (path) => {
    expect(atStart(path)).toBe(path);
  });
});
