/// <reference types="node" />
// Tests of the language the app declares to iOS (SMALL-25, RF-012, constitution principle 7). With
// CFBundleDevelopmentRegion «en», the template's value, and no localizations, iOS draws its own
// texts in English even on a Spanish phone, such as «Paste» and «AutoFill» on a long press in a text
// field. app.json is the source and prebuild writes Info.plist from it, so the real app.json and
// app.config.js are read, in the normal and in the production variant.
import {
  evaluateAppConfig,
  resolvedByExpo,
  type Expo,
} from "./blocked-permissions-project";

const VARIANTS = [undefined, "production"];
const regionOf = (config: Expo): unknown =>
  config.ios?.infoPlist?.CFBundleDevelopmentRegion;

describe("iOS development region, app.json and app.config.js", () => {
  it.each(VARIANTS)(
    "RF-012: with APP_VARIANT=%j app.config.js gives ios.infoPlist.CFBundleDevelopmentRegion «es»",
    (variant) => {
      expect(regionOf(evaluateAppConfig(variant))).toBe("es");
    },
  );

  it.each(VARIANTS)(
    "RF-012: with APP_VARIANT=%j Expo CLI resolves ios.infoPlist.CFBundleDevelopmentRegion «es»",
    (variant) => {
      expect(regionOf(resolvedByExpo(variant))).toBe("es");
    },
  );
});
