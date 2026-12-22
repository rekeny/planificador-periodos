/// <reference types="node" />
// Tests of the production-only part of app.config.js that drops the dev-client residue (SMALL-10,
// RF-011, constitution principle 3): with APP_VARIANT exactly "production" the expo-dev-client plugin
// is configured with addGeneratedScheme false (no exp+ URL scheme) and the iOS ATS block is replaced
// (no NSAllowsLocalNetworking). Every other value keeps app.json as it is.
// Since SMALL-25 app.json has an ios.infoPlist of its own, the Spanish development region (RF-012),
// so these tests ask for that exact block: nothing else may be in it.
import {
  INTERNET,
  blockedOf,
  evaluateAppConfig,
  readAppJsonExpo,
  type Expo,
} from "./blocked-permissions-project";

const NOT_PRODUCTION = [
  undefined,
  "development",
  "preview",
  "Production",
  "production ",
  "",
  "staging",
];
const DEV_CLIENT = "expo-dev-client";
const DROP_SCHEME = [DEV_CLIENT, { addGeneratedScheme: false }];
const SPANISH_REGION = { CFBundleDevelopmentRegion: "es" };
const entriesOf = (config: Expo): unknown[] =>
  (config.plugins ?? []).filter((plugin) =>
    Array.isArray(plugin) ? plugin[0] === DEV_CLIENT : plugin === DEV_CLIENT,
  );
const infoPlistOf = (config: Expo): Record<string, unknown> | undefined =>
  config.ios?.infoPlist as Record<string, unknown> | undefined;

describe("production build drops the dev-client residue, app.config.js", () => {
  describe("happy path", () => {
    it("RF-011: with APP_VARIANT=production the dev-client plugin is configured once with addGeneratedScheme false", () => {
      expect(entriesOf(evaluateAppConfig("production"))).toEqual([DROP_SCHEME]);
    });

    it("RF-011: with APP_VARIANT=production ios.infoPlist.NSAppTransportSecurity is exactly NSAllowsArbitraryLoads false", () => {
      expect(
        infoPlistOf(evaluateAppConfig("production"))?.NSAppTransportSecurity,
      ).toEqual({ NSAllowsArbitraryLoads: false });
    });
  });

  describe("boundaries", () => {
    it("RF-011: with APP_VARIANT=production the plugins of app.json are kept, in order, before the dev-client entry", () => {
      const plugins = evaluateAppConfig("production").plugins ?? [];

      expect(
        plugins.slice(0, (readAppJsonExpo().plugins ?? []).length),
      ).toEqual(readAppJsonExpo().plugins);
      expect(plugins).toHaveLength(
        (readAppJsonExpo().plugins ?? []).length + 1,
      );
    });

    it("RF-011 RF-012 RF-117: with APP_VARIANT=production the other ios and android keys, the Spanish region and the INTERNET block are kept", () => {
      const config = evaluateAppConfig("production");
      const { infoPlist, ...ios } = config.ios ?? {};
      const { blockedPermissions, ...android } = config.android ?? {};

      expect(infoPlist).toEqual({
        ...SPANISH_REGION,
        NSAppTransportSecurity: { NSAllowsArbitraryLoads: false },
      });
      expect({ ...ios, infoPlist: SPANISH_REGION }).toEqual(
        readAppJsonExpo().ios,
      );
      expect(android).toEqual({
        ...readAppJsonExpo().android,
        blockedPermissions: undefined,
      });
      expect(blockedPermissions).toContain(INTERNET);
      expect(blockedOf(config)).toHaveLength(6);
    });
  });

  describe("odd data", () => {
    it("RF-011: a config that already lists expo-dev-client as a string ends with it once, with addGeneratedScheme false", () => {
      const build = jest.requireActual<(c: { config: Expo }) => Expo>(
        "../../app.config.js",
      );
      const before = process.env.APP_VARIANT;
      process.env.APP_VARIANT = "production";
      try {
        const config = build({
          config: {
            ...readAppJsonExpo(),
            plugins: ["expo-router", DEV_CLIENT],
          },
        });

        expect(entriesOf(config)).toEqual([DROP_SCHEME]);
        expect(config.plugins).toContain("expo-router");
      } finally {
        if (before === undefined) delete process.env.APP_VARIANT;
        else process.env.APP_VARIANT = before;
      }
    });

    it("RF-011: an expo-dev-client entry with extra props keeps them and ends once with addGeneratedScheme false", () => {
      const build = jest.requireActual<(c: { config: Expo }) => Expo>(
        "../../app.config.js",
      );
      const before = process.env.APP_VARIANT;
      process.env.APP_VARIANT = "production";
      try {
        const config = build({
          config: {
            ...readAppJsonExpo(),
            plugins: [
              "expo-router",
              [DEV_CLIENT, { launchMode: "most-recent" }],
              "expo-font",
            ],
          },
        });

        expect(config.plugins).toEqual([
          "expo-router",
          "expo-font",
          [
            DEV_CLIENT,
            { launchMode: "most-recent", addGeneratedScheme: false },
          ],
        ]);
      } finally {
        if (before === undefined) delete process.env.APP_VARIANT;
        else process.env.APP_VARIANT = before;
      }
    });

    it("RF-011: an expo-dev-client entry that already says addGeneratedScheme true ends with it false", () => {
      const build = jest.requireActual<(c: { config: Expo }) => Expo>(
        "../../app.config.js",
      );
      const before = process.env.APP_VARIANT;
      process.env.APP_VARIANT = "production";
      try {
        const config = build({
          config: {
            ...readAppJsonExpo(),
            plugins: [[DEV_CLIENT, { addGeneratedScheme: true }]],
          },
        });

        expect(entriesOf(config)).toEqual([DROP_SCHEME]);
      } finally {
        if (before === undefined) delete process.env.APP_VARIANT;
        else process.env.APP_VARIANT = before;
      }
    });

    it("RF-011: a config that already has ios.infoPlist keeps its other keys and still gets the ATS override", () => {
      const build = jest.requireActual<(c: { config: Expo }) => Expo>(
        "../../app.config.js",
      );
      const before = process.env.APP_VARIANT;
      process.env.APP_VARIANT = "production";
      try {
        const config = build({
          config: {
            ...readAppJsonExpo(),
            ios: {
              infoPlist: {
                CFBundleDisplayName: "X",
                NSAppTransportSecurity: { NSAllowsLocalNetworking: true },
              },
            },
          },
        });

        expect(infoPlistOf(config)).toEqual({
          CFBundleDisplayName: "X",
          NSAppTransportSecurity: { NSAllowsArbitraryLoads: false },
        });
      } finally {
        if (before === undefined) delete process.env.APP_VARIANT;
        else process.env.APP_VARIANT = before;
      }
    });
  });

  describe("outside the rules", () => {
    it.each(NOT_PRODUCTION)(
      "RF-011 RF-012: APP_VARIANT=%j leaves no dev-client entry and only the Spanish region in ios.infoPlist",
      (variant) => {
        const config = evaluateAppConfig(variant);

        expect(entriesOf(config)).toEqual([]);
        expect(infoPlistOf(config)).toEqual(SPANISH_REGION);
        expect(config.ios).toEqual(readAppJsonExpo().ios);
        expect(config.plugins).toEqual(readAppJsonExpo().plugins);
      },
    );

    it("RF-011: APP_VARIANT=development, preview and staging give the same config as no variable at all", () => {
      for (const variant of ["development", "preview", "staging"])
        expect(evaluateAppConfig(variant)).toEqual(
          evaluateAppConfig(undefined),
        );
    });
  });

  describe("sequences", () => {
    it("RF-011: the variable is read at every evaluation: production, then none, then production again", () => {
      expect(entriesOf(evaluateAppConfig("production"))).toHaveLength(1);
      expect(entriesOf(evaluateAppConfig(undefined))).toHaveLength(0);
      expect(entriesOf(evaluateAppConfig("production"))).toHaveLength(1);
    });
  });
});
