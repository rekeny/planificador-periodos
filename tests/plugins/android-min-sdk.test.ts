/// <reference types="node" />
// Tests of the minimum Android version (SMALL-34): the Android app asks for Android 10 (API 29) or
// later, and iOS does not change. The real app.json and app.config.js, and their config plugins, run
// on a temporary project; what is checked is the native files a prebuild leaves.
import {
  iosFiles,
  prebuildFromConfig,
  templateProject,
  withoutBuildProperties,
} from "./android-min-sdk-project";
import { evaluateAppConfig } from "./blocked-permissions-project";
import { removeProjects } from "./plugin-project";
import {
  TEMPLATE_GRADLE,
  TEMPLATE_PODFILE,
  gradleProperties,
  gradleValues,
  podfileProperties,
} from "./unused-camera-libraries-project";

afterEach(removeProjects);

const MIN_SDK = "android.minSdkVersion";
const VARIANTS = [undefined, "production"];

describe("minimum Android version, prebuild from app.json", () => {
  describe("happy path", () => {
    it.each(VARIANTS)(
      "SMALL-34: with APP_VARIANT=%j gradle.properties asks for API 29 (Android 10) and sets no target or compile SDK",
      async (variant) => {
        const project = templateProject();
        const template = gradleProperties(project);

        await prebuildFromConfig(project, evaluateAppConfig(variant));

        expect(gradleValues(project, MIN_SDK)).toEqual(["29"]);
        expect(gradleValues(project, "android.targetSdkVersion")).toEqual([]);
        expect(gradleValues(project, "android.compileSdkVersion")).toEqual([]);
        expect(gradleProperties(project)).toEqual(
          expect.arrayContaining(template),
        );
      },
    );
  });

  describe("sequences", () => {
    it.each(VARIANTS)(
      "SMALL-34: with APP_VARIANT=%j a second prebuild leaves android.minSdkVersion=29 only once",
      async (variant) => {
        const project = templateProject();

        await prebuildFromConfig(project, evaluateAppConfig(variant));
        await prebuildFromConfig(project, evaluateAppConfig(variant));

        expect(gradleValues(project, MIN_SDK)).toEqual(["29"]);
      },
    );
  });

  describe("odd data", () => {
    it("SMALL-34: a project that already asked for API 24 ends asking only for API 29", async () => {
      const project = templateProject({
        gradle: `${TEMPLATE_GRADLE}${MIN_SDK}=24\n`,
      });

      await prebuildFromConfig(project);

      expect(gradleValues(project, MIN_SDK)).toEqual(["29"]);
    });
  });

  describe("outside the change: iOS", () => {
    it.each(VARIANTS)(
      "SMALL-34: with APP_VARIANT=%j Android asks for API 29 and iOS gets no deployment target and no other change",
      async (variant) => {
        const project = templateProject();
        const before = templateProject();

        // A config is evaluated for each prebuild, because a prebuild leaves its mods on it.
        await prebuildFromConfig(project, evaluateAppConfig(variant));
        await prebuildFromConfig(
          before,
          withoutBuildProperties(evaluateAppConfig(variant)),
        );

        expect(gradleValues(project, MIN_SDK)).toEqual(["29"]);
        const podfile = podfileProperties(project);
        expect(Object.keys(podfile)).not.toContain("ios.deploymentTarget");
        expect(Object.keys(podfile)).not.toContain("ios.useFrameworks");
        expect(podfile).toMatchObject(TEMPLATE_PODFILE);
        // Info.plist and AppDelegate.swift are the same as without expo-build-properties.
        expect(iosFiles(project)).toEqual(iosFiles(before));
      },
    );
  });
});
