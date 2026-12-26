/// <reference types="node" />
// Helpers for the tests of the two plugins that keep unused libraries of expo-camera out of the
// builds (SEC-003-01, SEC-003-02; ADR-010): a temporary project with the native files of the Expo
// SDK 58 template, and a prebuild that applies expo-camera and the project's own plugins in the
// order of app.json, with the real mods. This file holds no test calls.
import {
  AndroidConfig,
  compileModsAsync,
  type ExportedConfig,
} from "expo/config-plugins";
import { join } from "node:path";
import {
  TEMPLATE_PERMISSIONS,
  evaluateAppConfig,
  manifestAsking,
  type Expo,
} from "./blocked-permissions-project";
import { INFO_PLIST, loadCameraPlugin, type Options } from "./camera-project";
import { ROOT, createProject, read } from "./plugin-project";
import { APP_DELEGATE, templateSwift } from "./plugin-project-ios";

export const PODFILE_PROPERTIES = "ios/Podfile.properties.json";
export const GRADLE_PROPERTIES = "android/gradle.properties";

export const BARCODE_KEY = "expo.camera.barcode-scanner-enabled";
export const DOCUMENT_KEY = "expo.camera.document-scanner-enabled";

/** ios/Podfile.properties.json of the template (node_modules/expo/template.tgz). */
export const TEMPLATE_PODFILE: Record<string, string> = {
  "expo.jsEngine": "hermes",
  EX_DEV_CLIENT_NETWORK_INSPECTOR: "true",
};

/** Some lines of the template's android/gradle.properties, with a comment. */
export const TEMPLATE_GRADLE =
  "# Project-wide Gradle settings.\n" +
  "org.gradle.jvmargs=-Xmx2048m -XX:MaxMetaspaceSize=512m\n" +
  "android.useAndroidX=true\n" +
  "newArchEnabled=true\n" +
  "hermesEnabled=true\n";

const PLIST =
  '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<plist version="1.0">\n<dict>\n' +
  "<key>CFBundleName</key>\n<string>App</string>\n" +
  "</dict>\n</plist>\n";

export interface NativeFiles {
  readonly podfile?: Record<string, string>;
  readonly gradle?: string;
}

export const nativeProject = ({
  podfile = TEMPLATE_PODFILE,
  gradle = TEMPLATE_GRADLE,
}: NativeFiles = {}): string =>
  createProject(
    {
      [PODFILE_PROPERTIES]: JSON.stringify(podfile, null, 2),
      [GRADLE_PROPERTIES]: gradle,
      [INFO_PLIST]: PLIST,
      [APP_DELEGATE]: templateSwift(),
    },
    manifestAsking(TEMPLATE_PERMISSIONS),
  );

type Plugin = (config: ExportedConfig, options?: Options) => ExportedConfig;

const CAMERA_PLUGIN = "expo-camera";

export const entriesOf = (config: Expo): [string, Options | undefined][] =>
  ((config.plugins ?? []) as unknown[]).map((entry) => {
    const [name, options] = Array.isArray(entry) ? entry : [entry];
    return [String(name), options as Options | undefined];
  });

/** `config` with `changes` added to the options of expo-camera, which stays where it is. */
export const withCameraOptions = (config: Expo, changes: Options): Expo => ({
  ...config,
  plugins: entriesOf(config).map(([name, options]) =>
    name === CAMERA_PLUGIN
      ? [name, { ...options, ...changes }]
      : [name, options],
  ) as Expo["plugins"],
});

/**
 * One prebuild of both platforms: expo-camera and every plugin of ./plugins/, in the order of the
 * config, then expo-camera again with no options, which `expo prebuild` applies by itself to every
 * installed expo-camera (it runs once, so this does nothing when app.json lists it).
 */
export async function prebuildNative(
  projectRoot: string,
  config: Expo = evaluateAppConfig(undefined),
): Promise<void> {
  const camera = loadCameraPlugin();
  let result: ExportedConfig = config;
  for (const [name, options] of entriesOf(config)) {
    if (name === CAMERA_PLUGIN) result = camera(result, options);
    else if (name.startsWith("./plugins/")) {
      const own = jest.requireActual<Plugin>(join(ROOT, name));
      result = own(result, options);
    }
  }
  result = camera(result);
  await compileModsAsync(result, {
    projectRoot,
    platforms: ["ios", "android"],
  });
}

export const podfileProperties = (
  projectRoot: string,
): Record<string, unknown> =>
  JSON.parse(read(projectRoot, PODFILE_PROPERTIES)) as Record<string, unknown>;

/** The key and value of every property of gradle.properties, comments left out. */
export const gradleProperties = (projectRoot: string): [string, string][] =>
  AndroidConfig.Properties.parsePropertiesFile(
    read(projectRoot, GRADLE_PROPERTIES),
  ).flatMap((item) =>
    item.type === "property"
      ? [[item.key, item.value] as [string, string]]
      : [],
  );

export const gradleValues = (projectRoot: string, key: string): string[] =>
  gradleProperties(projectRoot)
    .filter(([name]) => name === key)
    .map(([, value]) => value);

/** What is wrong with the camera libraries of iOS and the barcode reading of Android. */
export function zxingProblems(projectRoot: string): string[] {
  const problems: string[] = [];
  if (podfileProperties(projectRoot)[BARCODE_KEY] !== "false")
    problems.push("ZXingObjC is still linked into the iOS app");
  if (gradleValues(projectRoot, BARCODE_KEY).includes("false"))
    problems.push("ML Kit's barcode reading is left out of the Android app");
  return problems;
}
