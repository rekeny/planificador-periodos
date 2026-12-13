/// <reference types="node" />
// Tests of the APP_VARIANT per platform and of the production profile of eas.json (SMALL-23, ADR-009,
// RF-011): broken configs built at run time. The checks live in eas-profile-checks.ts.
import {
  appVariantProblems,
  appVersionSourceProblems,
  productionProblems,
} from "./eas-profile-checks";
import { VARIANT, eas, production } from "./eas-profile-fixtures";

describe("EAS production profile, platforms and profile", () => {
  describe("RF-011 SMALL-23: APP_VARIANT, per platform", () => {
    it("RF-011 SMALL-23: android.env without APP_VARIANT overrides the profile env and fails the check", () => {
      const config = eas({
        production: production({
          android: { buildType: "apk", env: { OTHER: "1" } },
        }),
      });

      const problems = appVariantProblems(config);

      expect(problems.some((problem) => problem.includes("android"))).toBe(
        true,
      );
    });

    it.each(["Production", "production ", "", "staging"])(
      "RF-011 SMALL-23: android.env with APP_VARIANT=%j fails the check even if the profile env is right",
      (variant) => {
        const config = eas({
          production: production({
            android: { buildType: "apk", env: { APP_VARIANT: variant } },
          }),
        });

        expect(
          appVariantProblems(config).some((problem) =>
            problem.includes("android"),
          ),
        ).toBe(true);
      },
    );

    it("RF-011 SMALL-23: android.env with APP_VARIANT production passes for Android, the profile env for iOS", () => {
      const config = eas({
        production: production({
          android: { buildType: "apk", env: VARIANT },
        }),
      });

      expect(appVariantProblems(config)).toEqual([]);
    });

    it("RF-011 SMALL-23: APP_VARIANT only under android.env leaves iOS builds of the profile without it", () => {
      const { env: _env, ...noEnv } = production({
        android: { buildType: "apk", env: VARIANT },
      });

      const problems = appVariantProblems(eas({ production: noEnv }));

      expect(problems).not.toEqual([]);
      expect(problems.every((problem) => problem.includes("ios"))).toBe(true);
    });

    it("RF-011 SMALL-23: android.env of a child replaces the env of the profile it extends", () => {
      const config = eas({
        production: production(),
        beta: { extends: "production", android: { env: { OTHER: "1" } } },
      });

      const problems = appVariantProblems(config);

      expect(problems.join("\n")).toContain("beta");
      expect(problems.join("\n")).toContain("android");
    });

    it("RF-011 SMALL-23: developmentClient set only under android.developmentClient makes the profile development for Android only", () => {
      const config = eas({
        production: production(),
        mixed: { android: { developmentClient: true } },
      });

      const problems = appVariantProblems(config);

      expect(problems.some((problem) => problem.includes("android"))).toBe(
        false,
      );
      expect(problems.some((problem) => problem.includes("ios"))).toBe(true);
    });
  });

  describe("SMALL-23: the production profile, broken configs", () => {
    it("SMALL-23: the profile shaped as ADR-009 describes passes the check", () => {
      expect(productionProblems(eas())).toEqual([]);
    });

    it("SMALL-23: a config without a production profile fails the check", () => {
      expect(productionProblems(eas({ preview: production() }))).not.toEqual(
        [],
      );
      expect(productionProblems(eas({}))).not.toEqual([]);
    });

    it.each([
      ["app-bundle", { buildType: "app-bundle" }],
      ["no buildType", {}],
      ["Apk", { buildType: "Apk" }],
      ["no android block", undefined],
    ])(
      "SMALL-23: a production profile with %s fails the check",
      (_label, android) => {
        const config = eas({ production: production({ android }) });

        expect(productionProblems(config)).not.toEqual([]);
      },
    );

    it.each([
      ["false", false],
      ["missing", undefined],
      [
        '"version", which raises the app version, not the versionCode',
        "version",
      ],
      ['the text "true"', "true"],
    ])(
      "SMALL-23: a production profile with autoIncrement %s fails the check",
      (_label, autoIncrement) => {
        const config = eas({ production: production({ autoIncrement }) });

        expect(productionProblems(config)).not.toEqual([]);
      },
    );

    it("SMALL-23: android.autoIncrement false overrides the profile autoIncrement and fails the check", () => {
      const config = eas({
        production: production({
          android: { buildType: "apk", autoIncrement: false },
        }),
      });

      expect(productionProblems(config)).not.toEqual([]);
    });

    it("SMALL-23: a production profile that inherits an APK build and autoIncrement from its base passes", () => {
      const config = eas({
        base: production(),
        production: { extends: "base" },
      });

      expect(productionProblems(config)).toEqual([]);
    });

    it("SMALL-23: a production profile that overrides the inherited buildType with an app bundle fails the check", () => {
      const config = eas({
        base: production(),
        production: { extends: "base", android: { buildType: "app-bundle" } },
      });

      expect(productionProblems(config)).not.toEqual([]);
    });

    it("SMALL-23: a production profile with developmentClient true fails the check", () => {
      const config = eas({
        production: production({ developmentClient: true }),
      });

      expect(productionProblems(config)).not.toEqual([]);
    });

    it.each(["local", "Remote", "remote ", undefined, true])(
      "SMALL-23: cli.appVersionSource %j fails the check",
      (source) => {
        const config = eas(undefined, { appVersionSource: source });

        expect(appVersionSourceProblems(config)).not.toEqual([]);
        expect(productionProblems(config)).not.toEqual([]);
      },
    );

    it("SMALL-23: a config without the cli block fails the check", () => {
      const config = { build: { production: production() } };

      expect(appVersionSourceProblems(config)).not.toEqual([]);
      expect(productionProblems(config)).not.toEqual([]);
    });

    it.each([false, undefined, "true", 1])(
      "SMALL-23: cli.requireCommit %j fails the check",
      (requireCommit) => {
        const config = eas(undefined, { requireCommit });

        expect(productionProblems(config)).not.toEqual([]);
      },
    );
  });
});
