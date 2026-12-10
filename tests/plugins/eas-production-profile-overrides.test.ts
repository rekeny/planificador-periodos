/// <reference types="node" />
// Tests that the production profile of eas.json cannot change what is built or how it is signed
// (SMALL-23 SEC-S23-5, ADR-009, RF-011): broken configs built at run time, and the real profile's
// env fed to app.config.js. The checks live in eas-profile-checks.ts.
import { productionProblems, profileEnv } from "./eas-profile-checks";
import { eas, production, readEasJson } from "./eas-profile-fixtures";
import {
  INTERNET,
  blockedOf,
  evaluateAppConfig,
} from "./blocked-permissions-project";

const OVERRIDES = [
  ["gradleCommand", ":app:assembleDebug"],
  ["prebuildCommand", "prebuild --template other"],
  ["credentialsSource", "local"],
  ["credentialsSource", "Remote"],
  ["distribution", "internal"],
  ["distribution", "Store"],
] as const;

describe("EAS production profile, keys that change the build or the signing", () => {
  describe("SMALL-23 SEC-S23-5: broken configs", () => {
    it.each(OVERRIDES)(
      "SMALL-23 SEC-S23-5: a production profile with %s %j fails the check",
      (key, value) => {
        const config = eas({ production: production({ [key]: value }) });

        expect(productionProblems(config).join("\n")).toContain(key);
      },
    );

    it.each(OVERRIDES)(
      "SMALL-23 SEC-S23-5: android.%s %j in the production profile fails the check",
      (key, value) => {
        const config = eas({
          production: production({
            android: { buildType: "apk", [key]: value },
          }),
        });

        expect(productionProblems(config).join("\n")).toContain(
          `(android) sets ${key}`,
        );
      },
    );

    it.each(OVERRIDES)(
      "SMALL-23 SEC-S23-5: ios.%s %j in the production profile fails the check",
      (key, value) => {
        const config = eas({
          production: production({ ios: { [key]: value } }),
        });

        expect(productionProblems(config).join("\n")).toContain(
          `(ios) sets ${key}`,
        );
      },
    );

    it.each(OVERRIDES)(
      "SMALL-23 SEC-S23-5: %s %j inherited through extends fails the check",
      (key, value) => {
        const config = eas({
          base: { [key]: value },
          production: { ...production(), extends: "base" },
        });

        expect(productionProblems(config).join("\n")).toContain(key);
      },
    );

    it.each([
      ["gradleCommand", ":app:assembleDebug"],
      ["credentialsSource", "local"],
      ["distribution", "internal"],
    ])(
      "SMALL-23 SEC-S23-5: android.%s %j overrides a default set on the profile and fails the check",
      (key, value) => {
        const config = eas({
          production: production({
            credentialsSource: "remote",
            distribution: "store",
            android: { buildType: "apk", [key]: value },
          }),
        });

        expect(productionProblems(config).join("\n")).toContain(
          `(android) sets ${key}`,
        );
      },
    );
  });

  describe("SMALL-23 SEC-S23-5: values that keep the default pass", () => {
    it.each([
      { credentialsSource: "remote" },
      { distribution: "store" },
      { android: { buildType: "apk", credentialsSource: "remote" } },
      { ios: { distribution: "store" } },
    ])(
      "SMALL-23 SEC-S23-5: the production profile with %j still passes the check",
      (extra) => {
        const config = eas({ production: production(extra) });

        expect(productionProblems(config)).toEqual([]);
      },
    );
  });

  describe("RF-011 SMALL-23 SEC-S23-5: the real profile and app.config.js", () => {
    it("RF-011 SMALL-23 SEC-S23-5: the production profile's env makes app.config.js block INTERNET", () => {
      const env = profileEnv(readEasJson(), "production", "android");

      const config = evaluateAppConfig(env.APP_VARIANT as string | undefined);

      expect(blockedOf(config)).toContain(INTERNET);
    });
  });
});
