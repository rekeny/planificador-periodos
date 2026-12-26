/// <reference types="node" />
// SEC-003-04 (RF-117, D92): Expo Router adds a `_sitemap` screen that lists every route, the camera
// one among them, unless app.json turns it off. Here: app.json and what Expo resolves from it, which
// is what the app reads at run time. What the app shows is in tests/app/links-at-start.sitemap.test.tsx.
import { getConfig } from "expo/config";
import {
  evaluateAppConfig,
  readAppJsonExpo,
  type Expo,
} from "./blocked-permissions-project";
import { ROOT } from "./plugin-project";
import { entriesOf } from "./unused-camera-libraries-project";

const VARIANTS = [undefined, "production"];

const routerOptions = (config: Expo) =>
  entriesOf(config)
    .filter(([name]) => name === "expo-router")
    .map(([, options]) => options);

/** The `extra.router` of the config Expo resolves for `variant`, with its plugins applied. */
function resolvedRouter(variant: string | undefined): unknown {
  const before = process.env.APP_VARIANT;
  if (variant === undefined) delete process.env.APP_VARIANT;
  else process.env.APP_VARIANT = variant;
  try {
    return getConfig(ROOT, { skipSDKVersionRequirement: true }).exp.extra
      ?.router;
  } finally {
    if (before === undefined) delete process.env.APP_VARIANT;
    else process.env.APP_VARIANT = before;
  }
}

describe("Expo Router's _sitemap screen, configuration", () => {
  it("RF-117 SEC-003-04: app.json lists expo-router once, with sitemap false", () => {
    expect(routerOptions(readAppJsonExpo())).toEqual([{ sitemap: false }]);
  });

  it.each(VARIANTS)(
    "RF-117 SEC-003-04: with APP_VARIANT=%j app.config.js and Expo's resolution keep the sitemap off",
    (variant) => {
      expect(routerOptions(evaluateAppConfig(variant))).toEqual([
        { sitemap: false },
      ]);
      expect(resolvedRouter(variant)).toMatchObject({ sitemap: false });
    },
  );
});
