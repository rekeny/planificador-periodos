/// <reference types="node" />
// Tests of plugins/with-no-document-scanner.js (SEC-003-02, RF-117; ADR-010): the Android build
// does not carry play-services-mlkit-document-scanner, which the app never uses, and keeps ML
// Kit's barcode reading. The plugin and expo-camera's run together, with their real mods, in the
// order of app.json. The property only counts when expo-camera is built from source, which is in
// camera-built-from-source.test.ts. Only a Gradle build shows the APK: no automatic test sees it.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  evaluateAppConfig,
  readAppJsonExpo,
} from "./blocked-permissions-project";
import { ROOT, read, removeProjects, snapshot } from "./plugin-project";
import {
  BARCODE_KEY,
  DOCUMENT_KEY,
  GRADLE_PROPERTIES,
  TEMPLATE_GRADLE,
  entriesOf,
  gradleProperties,
  gradleValues,
  nativeProject,
  prebuildNative,
} from "./unused-camera-libraries-project";

afterEach(removeProjects);

const PLUGIN_ENTRY = "./plugins/with-no-document-scanner.js";
const VARIANTS = [undefined, "production"];

const TEMPLATE_KEYS = [
  "org.gradle.jvmargs",
  "android.useAndroidX",
  "newArchEnabled",
  "hermesEnabled",
];

describe("with-no-document-scanner, what expo-camera installed here reads", () => {
  it("RF-117 SEC-003-02: the Gradle property set to false makes the document scanner compileOnly, apart from the barcode reading", () => {
    const gradle = readFileSync(
      join(ROOT, "node_modules/expo-camera/android/build.gradle"),
      "utf8",
    );
    const lines = gradle.split("\n");
    const linesWith = (text: string) =>
      lines.filter((line) => line.includes(text)).map((line) => line.trim());

    expect(gradle).toContain(`findProperty('${DOCUMENT_KEY}')`);
    expect(gradle).toContain(
      '(documentScannerEnabled ?: "true").toString() != "false"',
    );
    expect(linesWith("play-services-mlkit-document-scanner")).toEqual([
      expect.stringMatching(/^add\(documentScannerDependencyConfiguration, /),
    ]);
    expect(linesWith("com.google.mlkit:barcode-scanning")).toEqual([
      expect.stringMatching(/^add\(barcodeDependencyConfiguration, /),
    ]);
  });
});

describe("with-no-document-scanner, app.json and prebuild", () => {
  it("RF-117 SEC-003-02: app.json lists the plugin exactly once", () => {
    const names = entriesOf(readAppJsonExpo()).map(([name]) => name);

    expect(names.filter((name) => /document-scanner/.test(name))).toEqual([
      PLUGIN_ENTRY,
    ]);
  });

  it.each(VARIANTS)(
    "RF-117 SEC-003-02: with APP_VARIANT=%j gradle.properties turns the document scanner off once and leaves the barcode reading on",
    async (variant) => {
      const project = nativeProject();

      await prebuildNative(project, evaluateAppConfig(variant));

      expect(gradleValues(project, DOCUMENT_KEY)).toEqual(["false"]);
      expect(gradleValues(project, BARCODE_KEY)).not.toContain("false");
      const keys = gradleProperties(project).map(([key]) => key);
      expect(keys).toEqual(expect.arrayContaining(TEMPLATE_KEYS));
    },
  );

  it.each(["true", "false"])(
    "RF-117 SEC-003-02: a project that already had the property %s ends with one, set to false",
    async (before) => {
      const project = nativeProject({
        gradle: `${TEMPLATE_GRADLE}${DOCUMENT_KEY}=${before}\n`,
      });

      await prebuildNative(project);

      expect(gradleValues(project, DOCUMENT_KEY)).toEqual(["false"]);
    },
  );

  it("RF-117 SEC-003-02: a second prebuild over the result changes neither gradle.properties nor any other file", async () => {
    const project = nativeProject();
    await prebuildNative(project);
    const gradle = read(project, GRADLE_PROPERTIES);
    const first = snapshot(project);

    await prebuildNative(project);

    expect(read(project, GRADLE_PROPERTIES)).toBe(gradle);
    expect(snapshot(project)).toEqual(first);
    expect(gradleValues(project, DOCUMENT_KEY)).toEqual(["false"]);
  });
});
