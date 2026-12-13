/// <reference types="node" />
// Tests of the versioned EAS configuration that builds the Android APK shared with the coaches
// (SMALL-23, ADR-009): the real eas.json and the version fields of app.json. The broken configs are
// in the other eas-production-profile-*.test.ts files. The checks live in eas-profile-checks.ts.
import {
  appVariantProblems,
  appVersionSourceProblems,
  productionProblems,
  versionCodeProblems,
  versionFormatProblems,
} from "./eas-profile-checks";
import { app, readAppJson, readEasJson } from "./eas-profile-fixtures";

describe("EAS production profile, eas.json", () => {
  describe("happy path", () => {
    it('RF-011 SMALL-23: every build profile that is not for development sets APP_VARIANT to exactly "production"', () => {
      expect(appVariantProblems(readEasJson())).toEqual([]);
    });

    it("SMALL-23: the production profile builds an APK, raises the versionCode itself and requires a committed tree", () => {
      const config = readEasJson();

      expect(productionProblems(config)).toEqual([]);
      expect(config.build).toHaveProperty("production");
    });

    it("SMALL-23: the versionCode comes from EAS (cli.appVersionSource is remote)", () => {
      expect(appVersionSourceProblems(readEasJson())).toEqual([]);
    });
  });
});

describe("EAS production profile, app.json versions", () => {
  describe("happy path", () => {
    it("SMALL-23: the version comes from EAS and app.json has no android.versionCode", () => {
      expect(versionCodeProblems(readAppJson())).toEqual([]);
      expect(appVersionSourceProblems(readEasJson())).toEqual([]);
    });

    it("SMALL-23: app.json version is MAJOR.MINOR.PATCH", () => {
      expect(versionFormatProblems(readAppJson())).toEqual([]);
    });
  });

  describe("mistakes", () => {
    it.each([1, 0, "1", null, 100000])(
      "SMALL-23: an app.json with android.versionCode %j fails the check",
      (versionCode) => {
        const config = app({ version: "1.0.0", android: { versionCode } });

        expect(versionCodeProblems(config)).not.toEqual([]);
      },
    );

    it("SMALL-23: an app.json with an android block without versionCode, or with none, passes the check", () => {
      expect(
        versionCodeProblems(app({ android: { package: "com.example.app" } })),
      ).toEqual([]);
      expect(versionCodeProblems(app({ version: "1.0.0" }))).toEqual([]);
    });

    it.each(["1.0.0", "0.1.0", "0.0.1", "10.20.30", "1.0.10"])(
      "SMALL-23: version %j is MAJOR.MINOR.PATCH",
      (version) => {
        expect(versionFormatProblems(app({ version }))).toEqual([]);
      },
    );

    it.each([
      "1.0",
      "1",
      "v1.0.0",
      "1.0.0-beta",
      "1.0.0+1",
      "1.0.0.0",
      "01.0.0",
      "1.00.0",
      "1.0.x",
      " 1.0.0",
      "1.0.0 ",
      "1.0.0\n",
      "1,0,0",
      "",
    ])("SMALL-23: version %j is not MAJOR.MINOR.PATCH", (version) => {
      expect(versionFormatProblems(app({ version }))).not.toEqual([]);
    });

    it.each([undefined, 1, 1.0, null, ["1.0.0"]])(
      "SMALL-23: a version that is not text (%j) or missing fails the check",
      (version) => {
        expect(versionFormatProblems(app({ version }))).not.toEqual([]);
        expect(versionFormatProblems({})).not.toEqual([]);
      },
    );
  });
});
