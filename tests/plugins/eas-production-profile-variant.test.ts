/// <reference types="node" />
// Tests of the APP_VARIANT of the EAS build profiles (SMALL-23, RF-011, SEC-D2-7): broken configs
// built at run time, profiles that extend others. The checks live in eas-profile-checks.ts.
import { appVariantProblems } from "./eas-profile-checks";
import { CLI, VARIANT, eas, production } from "./eas-profile-fixtures";

describe("EAS production profile, APP_VARIANT", () => {
  describe("RF-011 SMALL-23: APP_VARIANT, broken configs", () => {
    it("RF-011 SMALL-23: the profile shaped as ADR-009 describes passes the check", () => {
      expect(appVariantProblems(eas())).toEqual([]);
    });

    it("RF-011 SMALL-23: a config with no build profiles fails the check", () => {
      expect(appVariantProblems(eas({}))).not.toEqual([]);
      expect(appVariantProblems({ cli: CLI })).not.toEqual([]);
    });

    it("RF-011 SMALL-23: a profile without env fails the check", () => {
      const { env: _env, ...noEnv } = production();

      expect(appVariantProblems(eas({ production: noEnv }))).not.toEqual([]);
    });

    it.each([
      undefined,
      "Production",
      "production ",
      " production",
      "PRODUCTION",
      "",
      "development",
      "preview",
      "staging",
      true,
    ])(
      "RF-011 SMALL-23: APP_VARIANT=%j in the production profile fails the check",
      (variant) => {
        const config = eas({
          production: production({ env: { APP_VARIANT: variant } }),
        });

        expect(appVariantProblems(config)).not.toEqual([]);
      },
    );

    it("RF-011 SMALL-23: a second profile that is not for development must set it too, and the problem names it", () => {
      const missing = eas({
        production: production(),
        preview: { distribution: "internal", android: { buildType: "apk" } },
      });
      const wrong = eas({
        production: production(),
        preview: { env: { APP_VARIANT: "preview" } },
      });
      const fine = eas({
        production: production(),
        preview: { env: VARIANT },
      });

      expect(appVariantProblems(missing).join("\n")).toContain("preview");
      expect(appVariantProblems(wrong).join("\n")).toContain("preview");
      expect(appVariantProblems(fine)).toEqual([]);
    });

    it("RF-011 SMALL-23: a profile with developmentClient true needs no APP_VARIANT, but false or missing does", () => {
      const development = eas({
        production: production(),
        development: { developmentClient: true, distribution: "internal" },
      });
      const notDevelopment = eas({
        production: production(),
        development: { developmentClient: false },
      });
      const unset = eas({
        production: production(),
        development: { distribution: "internal" },
      });
      const asText = eas({
        production: production(),
        development: { developmentClient: "true" },
      });

      expect(appVariantProblems(development)).toEqual([]);
      expect(appVariantProblems(notDevelopment)).not.toEqual([]);
      expect(appVariantProblems(unset)).not.toEqual([]);
      expect(appVariantProblems(asText)).not.toEqual([]);
    });

    it("RF-011 SMALL-23: a profile named development but without developmentClient true does not count as development", () => {
      const config = eas({
        production: production(),
        development: { distribution: "internal", env: { OTHER: "1" } },
      });

      expect(appVariantProblems(config).join("\n")).toContain("development");
    });
  });

  describe("RF-011 SMALL-23: APP_VARIANT, extends", () => {
    it("RF-011 SMALL-23: a profile that extends production and sets no env inherits APP_VARIANT", () => {
      const config = eas({
        production: production(),
        beta: { extends: "production", distribution: "internal" },
      });

      expect(appVariantProblems(config)).toEqual([]);
    });

    it("RF-011 SMALL-23: the inherited APP_VARIANT is found through a chain of three profiles", () => {
      const config = eas({
        base: production(),
        production: { extends: "base" },
        beta: { extends: "production" },
      });

      expect(appVariantProblems(config)).toEqual([]);
    });

    it("RF-011 SMALL-23: a child that overrides env without APP_VARIANT fails the check", () => {
      const config = eas({
        production: production(),
        beta: { extends: "production", env: { OTHER: "1" } },
      });

      const problems = appVariantProblems(config);

      expect(problems).not.toEqual([]);
      expect(problems.join("\n")).toContain("beta");
    });

    it("RF-011 SMALL-23: a child that overrides APP_VARIANT with a wrong value fails the check", () => {
      const config = eas({
        production: production(),
        beta: { extends: "production", env: { APP_VARIANT: "Production" } },
      });

      expect(appVariantProblems(config)).not.toEqual([]);
    });

    it("RF-011 SMALL-23: a child of a middle profile that drops env fails, even when the base has it", () => {
      const config = eas({
        base: production(),
        middle: { extends: "base", env: {} },
        beta: { extends: "middle" },
      });

      expect(appVariantProblems(config).join("\n")).toContain("beta");
    });

    it("RF-011 SMALL-23: a profile that extends a development one counts as development", () => {
      const config = eas({
        production: production(),
        development: { developmentClient: true },
        "development-simulator": {
          extends: "development",
          ios: { simulator: true },
        },
      });

      expect(appVariantProblems(config)).toEqual([]);
    });

    it("RF-011 SMALL-23: a child that turns developmentClient off no longer counts as development", () => {
      const config = eas({
        production: production(),
        development: { developmentClient: true },
        sneaky: { extends: "development", developmentClient: false },
      });

      expect(appVariantProblems(config).join("\n")).toContain("sneaky");
    });

    it("RF-011 SMALL-23: extends a profile that does not exist, or in a cycle, fails the check", () => {
      const missing = eas({
        production: production(),
        beta: { extends: "nowhere" },
      });
      const cycle = eas({
        production: production(),
        one: { extends: "two" },
        two: { extends: "one" },
      });
      const notText = eas({
        production: production(),
        beta: { extends: 3 },
      });

      expect(appVariantProblems(missing)).not.toEqual([]);
      expect(appVariantProblems(cycle)).not.toEqual([]);
      expect(appVariantProblems(notText)).not.toEqual([]);
    });
  });
});
