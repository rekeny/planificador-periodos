/// <reference types="node" />
// Helpers for the tests of the minimum Android version (SMALL-34): the real app.json and
// app.config.js, the temporary project of the other plugin tests, and a prebuild that also applies
// the expo-build-properties entry of the config. This file holds no test calls.
import { type ExportedConfig } from "expo/config-plugins";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { evaluateAppConfig, type Expo } from "./blocked-permissions-project";
import { type Options } from "./camera-project";
import { ROOT, snapshot } from "./plugin-project";
import {
  entriesOf,
  nativeProject,
  prebuildNative,
  type NativeFiles,
} from "./unused-camera-libraries-project";

export const BUILD_PROPERTIES = "expo-build-properties";

const PLUGIN_FILE = join(
  ROOT,
  "node_modules",
  BUILD_PROPERTIES,
  "app.plugin.js",
);

// Files of the Expo template that the expo-build-properties mods read on every prebuild.
const TEMPLATE_FILES: Record<string, string> = {
  "android/app/proguard-rules.pro": "# Add any project specific keep options\n",
  "android/settings.gradle": "rootProject.name = 'App'\ninclude ':app'\n",
  "android/app/src/main/res/values/styles.xml":
    '<resources>\n  <style name="AppTheme" parent="Theme.AppCompat.DayNight.NoActionBar"/>\n</resources>\n',
};

/** A temporary project with the native files that every plugin of the config reads. */
export function templateProject(files: NativeFiles = {}): string {
  const root = nativeProject(files);
  for (const [path, content] of Object.entries(TEMPLATE_FILES)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  return root;
}

type Plugin = (config: ExportedConfig, options?: Options) => ExportedConfig;

/** The plugin function. Fails with a clear assertion while the package is not installed. */
function loadBuildProperties(): Plugin {
  expect(existsSync(PLUGIN_FILE)).toBe(true);
  const loaded = jest.requireActual<Plugin | { default: Plugin }>(PLUGIN_FILE);
  return typeof loaded === "function" ? loaded : loaded.default;
}

/** `config` without its expo-build-properties entry. */
export const withoutBuildProperties = (config: Expo): Expo => ({
  ...config,
  plugins: ((config.plugins ?? []) as unknown[]).filter(
    (entry) => (Array.isArray(entry) ? entry[0] : entry) !== BUILD_PROPERTIES,
  ) as Expo["plugins"],
});

/**
 * One prebuild of both platforms from the config: expo-build-properties when the config lists it,
 * then expo-camera and the plugins of ./plugins/ as in the other tests.
 */
export async function prebuildFromConfig(
  projectRoot: string,
  config: Expo = evaluateAppConfig(undefined),
): Promise<void> {
  let result: Expo = config;
  for (const [name, options] of entriesOf(config))
    if (name === BUILD_PROPERTIES)
      result = loadBuildProperties()(result, options);
  await prebuildNative(projectRoot, result);
}

/** The files of the iOS project, without Podfile.properties.json. */
export const iosFiles = (projectRoot: string): Record<string, string> =>
  Object.fromEntries(
    Object.entries(snapshot(projectRoot)).filter(
      ([path]) =>
        path.startsWith("ios/") && !path.endsWith("Podfile.properties.json"),
    ),
  );
