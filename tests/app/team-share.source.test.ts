/// <reference types="node" />
// T010 of spec 003 (RF-115, RF-117, RF-113): what the share screen and the source tree may contain.
// The files are parsed, never run. Nothing in `src/` keeps the screen awake, changes the
// brightness, blocks screenshots or opens the system share sheet; the route asks the store only
// for the code, imports no repository, uses no timer and no `AppState`, and writes its texts only
// through the five keys of the spec; `es.json` has those keys; the layout titles the route.
// `src/app/teams/[teamId]/share.tsx` and the keys do not exist yet: red.
import { existsSync } from "node:fs";
import { join } from "node:path";

import es from "@/i18n/es.json";
import {
  ROOT,
  appSources,
  codeLines,
  identifiersOf,
  loadedBy,
  read,
  shareCallsOf,
  squadActions,
  textKeysOf,
} from "../support/share-source";

const ROUTE = "src/app/teams/[teamId]/share.tsx";
const TEAM_SCREEN = "src/app/teams/[teamId]/index.tsx";
const BANNED = [
  "expo-keep-awake",
  "expo-brightness",
  "expo-screen-capture",
  "expo-sharing",
];
const TEXTS = [
  "share.hint",
  "share.codeLabel",
  "share.tooLarge",
  "share.close",
];
const TIMERS = [
  "setTimeout",
  "setInterval",
  "setImmediate",
  "requestAnimationFrame",
  "requestIdleCallback",
];

function routeSource(): string {
  expect(existsSync(join(ROOT, ROUTE))).toBe(true);
  return read(ROUTE);
}

describe("src and the packages, nothing that keeps the code on show or sends it away", () => {
  it.each(BANNED)("RF-115 RF-117: no file of src/ loads %s", (name) => {
    const offenders = appSources().filter(({ path, source }) =>
      loadedBy(path, source).some(
        ({ module }) => module === name || module.startsWith(`${name}/`),
      ),
    );
    expect(offenders.map(({ path }) => path)).toEqual([]);
  });

  it.each(BANNED)(
    "RF-115 RF-117: package.json and app.json do not list %s",
    (name) => {
      const manifest = JSON.parse(read("package.json")) as Record<
        string,
        Record<string, string> | undefined
      >;
      const declared = [
        "dependencies",
        "devDependencies",
        "optionalDependencies",
        "peerDependencies",
      ].flatMap((group) => Object.keys(manifest[group] ?? {}));
      expect(declared).not.toContain(name);
      expect(read("app.json")).not.toContain(`"${name}`);
    },
  );

  it("RF-115 RF-117: no file of src/ takes Share from react-native or calls Share.share", () => {
    const offenders = appSources().filter(
      ({ path, source }) =>
        shareCallsOf(path, source) > 0 ||
        loadedBy(path, source).some(
          ({ module, names }) =>
            module === "react-native" && (names ?? []).includes("Share"),
        ),
    );
    expect(offenders.map(({ path }) => path)).toEqual([]);
  });
});

describe("the share route", () => {
  it("RF-117: imports no repository, nothing of src/data/, and no function of src/domain/", () => {
    const modules = loadedBy(ROUTE, routeSource())
      .filter(({ typeOnly }) => !typeOnly)
      .map(({ module }) => module);
    expect(
      modules.filter((module) => /\bdata\b|repository/.test(module)),
    ).toEqual([]);
    expect(modules.filter((module) => /\bdomain\b/.test(module))).toEqual([]);
  });

  it("RF-113 RF-115: draws the code through TeamQrCode and no QR library of its own", () => {
    const loaded = loadedBy(ROUTE, routeSource());
    const ui = loaded.find(({ module }) => module === "@/ui/team-qr-code");
    expect(ui?.names).toContain("TeamQrCode");
    expect(
      loaded.filter(({ module }) =>
        /qrcode-generator|react-native-svg|jsqr|expo-camera/.test(module),
      ),
    ).toEqual([]);
  });

  it("RF-113 RF-115: asks the store for shareTeam and calls no other action of the squad store, so it has no write call", () => {
    const used = identifiersOf(ROUTE, routeSource());
    expect(used.has("shareTeam")).toBe(true);
    const others = squadActions().filter((action) => action !== "shareTeam");
    expect(others.length).toBeGreaterThan(5);
    expect(others.filter((action) => used.has(action))).toEqual([]);
  });

  it("RF-115 E-095: has no timer, no AppState and no keep-awake, brightness or screenshot call", () => {
    const used = identifiersOf(ROUTE, routeSource());
    const wanted = [
      ...TIMERS,
      "AppState",
      "activateKeepAwake",
      "useKeepAwake",
      "setBrightnessAsync",
    ];
    expect(wanted.filter((name) => used.has(name))).toEqual([]);
  });

  it("RF-113 RF-116: its texts come only through share.hint, share.codeLabel, share.tooLarge and share.close, and it uses all four", () => {
    const keys = textKeysOf(ROUTE, routeSource());
    expect(
      keys.filter((key) => ![...TEXTS, "team.share"].includes(key)),
    ).toEqual([]);
    expect(TEXTS.filter((key) => !keys.includes(key))).toEqual([]);
  });

  it("RF-113: the route is under 250 lines", () => {
    expect(codeLines(routeSource())).toBeLessThanOrEqual(250);
  });
});

describe("texts, layout and the team screen", () => {
  it("RF-113 RF-115 RF-116: es.json has team.share and exactly the four share keys, word for word", () => {
    const texts = es as unknown as Record<string, Record<string, string>>;
    expect(texts.team?.share).toBe("Compartir equipo");
    expect(texts.share).toEqual({
      hint: "Abre “Importar equipo” en el otro dispositivo y apunta la cámara a este código.",
      codeLabel: "Código QR del equipo {{name}}",
      tooLarge: "Este equipo tiene demasiados datos para un solo código.",
      close: "Cerrar",
    });
  });

  it("RF-113: the root layout titles the route teams/[teamId]/share with team.share, as a normal screen", () => {
    expect(read("src/app/_layout.tsx")).toMatch(
      /"teams\/\[teamId\]\/share":\s*\{\s*title:\s*t\("team\.share"\),?\s*\}/,
    );
  });

  it("RF-113: the team screen stays under 250 lines, or TeamActions moved to src/ui/team-actions.tsx, and either way offers team.share", () => {
    const screen = read(TEAM_SCREEN);
    const moved = existsSync(join(ROOT, "src/ui/team-actions.tsx"));
    expect(codeLines(screen) <= 250 || moved).toBe(true);
    const offering = moved ? read("src/ui/team-actions.tsx") : screen;
    expect(textKeysOf(TEAM_SCREEN, offering)).toContain("team.share");
  });
});
