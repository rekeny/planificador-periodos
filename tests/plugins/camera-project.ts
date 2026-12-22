/// <reference types="node" />
// Helpers for the tests of the camera configuration (T014, RF-117, RF-119; ADR-010): the real
// app.json and app.config.js, the real expo-camera config plugin, and a prebuild of a temporary
// project that applies it as `expo prebuild` does. This file holds no test calls.
import {
  AndroidConfig,
  compileModsAsync,
  type ExportedConfig,
} from "expo/config-plugins";
import { existsSync } from "node:fs";
import { join } from "node:path";
import {
  TEMPLATE_PERMISSIONS,
  blockedOf,
  evaluateAppConfig,
  manifestAsking,
  type Expo,
} from "./blocked-permissions-project";
import { ROOT, createProject, read } from "./plugin-project";

/** The permission question of iOS, word for word from the spec's table "Spanish texts". */
export const PERMISSION_TEXT =
  "La cámara solo se usa para leer el código de un equipo compartido desde otro dispositivo.";

export const CAMERA = "android.permission.CAMERA";
export const RECORD_AUDIO = "android.permission.RECORD_AUDIO";
export const CAMERA_KEY = "NSCameraUsageDescription";
export const MICROPHONE_KEY = "NSMicrophoneUsageDescription";
export const INFO_PLIST = "ios/App/Info.plist";

const PLUGIN = "expo-camera";
const PLUGIN_FILE = join(ROOT, "node_modules", PLUGIN, "app.plugin.js");

export type Options = Record<string, unknown>;
type Plugin = (config: ExportedConfig, options?: Options) => ExportedConfig;

/** The options of each `expo-camera` entry of `config.plugins` (empty object for a bare name). */
export const cameraEntries = (config: Expo): Options[] =>
  ((config.plugins ?? []) as unknown[]).flatMap((entry) => {
    const [name, options] = Array.isArray(entry) ? entry : [entry];
    return name === PLUGIN ? [(options ?? {}) as Options] : [];
  });

/** `config` with its `expo-camera` entries replaced by one per element of `options`. */
export function withCameraEntries(config: Expo, ...options: Options[]): Expo {
  const others = ((config.plugins ?? []) as unknown[]).filter(
    (entry) => (Array.isArray(entry) ? entry[0] : entry) !== PLUGIN,
  );
  const plugins = [...others, ...options.map((one) => [PLUGIN, one])];
  return { ...config, plugins: plugins as Expo["plugins"] };
}

/** What is wrong with the camera configuration of `config`; empty when it is as T014 requires. */
export function cameraConfigProblems(config: Expo): string[] {
  const entries = cameraEntries(config);
  const problems: string[] = [];
  if (entries.length !== 1)
    problems.push(`expo-camera is listed ${entries.length} times`);
  const options = entries[0] ?? {};
  if (options.cameraPermission !== PERMISSION_TEXT)
    problems.push("cameraPermission is not the text of the spec");
  if (options.microphonePermission !== false)
    problems.push("microphonePermission is not false");
  if (options.recordAudioAndroid !== false)
    problems.push("recordAudioAndroid is not false");
  // The default is true, and without the scanner there is no reading.
  if (options.barcodeScannerEnabled === false)
    problems.push("barcodeScannerEnabled is false");
  if (!blockedOf(config).includes(RECORD_AUDIO))
    problems.push("RECORD_AUDIO is not blocked");
  return problems;
}

/** The plugin function. Fails with a clear assertion while the package is not installed. */
export function loadCameraPlugin(): Plugin {
  expect(existsSync(PLUGIN_FILE)).toBe(true);
  const loaded = jest.requireActual<Plugin | { default: Plugin }>(PLUGIN_FILE);
  return typeof loaded === "function" ? loaded : loaded.default;
}

const plistOf = (entries: Record<string, string>): string =>
  '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" ' +
  '"http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n' +
  '<plist version="1.0">\n<dict>\n' +
  Object.entries({ CFBundleName: "App", ...entries })
    .map(([key, value]) => `<key>${key}</key>\n<string>${value}</string>\n`)
    .join("") +
  "</dict>\n</plist>\n";

/** A temporary project with the Info.plist, gradle.properties and manifest of the Expo template. */
export const cameraProject = (plist: Record<string, string> = {}): string =>
  createProject(
    { [INFO_PLIST]: plistOf(plist), "android/gradle.properties": "" },
    manifestAsking(TEMPLATE_PERMISSIONS),
  );

/** The value of each `<key>name</key>` of the project's Info.plist: one element per time it is there. */
export const plistValues = (projectRoot: string, key: string): string[] =>
  [
    ...read(projectRoot, INFO_PLIST).matchAll(
      new RegExp(`<key>${key}</key>\\s*<string>([^<]*)</string>`, "g"),
    ),
  ].map((match) => match[1] ?? "");

export interface Prebuild {
  readonly variant?: string;
  /** Defaults to what app.config.js gives for `variant`. */
  readonly config?: Expo;
  /** `false` leaves out `android.blockedPermissions`: the camera plugin alone. */
  readonly blocked?: boolean;
}

/**
 * One prebuild of both platforms. The order is that of `expo prebuild`: the plugins of app.json,
 * then `expo-camera` again with no options, which it applies by itself to every installed
 * expo-camera (the plugin runs once, so this does nothing when app.json lists it), then the
 * permissions built into Expo.
 */
export async function prebuildCamera(
  projectRoot: string,
  { variant, config, blocked = true }: Prebuild = {},
): Promise<void> {
  const plugin = loadCameraPlugin();
  const source = config ?? evaluateAppConfig(variant);
  let result: ExportedConfig = source;
  for (const options of cameraEntries(source)) result = plugin(result, options);
  result = plugin(result);
  if (blocked)
    result = AndroidConfig.Permissions.withInternalBlockedPermissions(result);
  result = AndroidConfig.Permissions.withPermissions(result, []);
  await compileModsAsync(result, {
    projectRoot,
    platforms: ["ios", "android"],
  });
}
