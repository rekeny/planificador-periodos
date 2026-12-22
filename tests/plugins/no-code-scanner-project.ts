/// <reference types="node" />
// Helpers for the tests of plugins/with-no-code-scanner-download.js (T015, RF-117; ADR-010,
// decision 3): a manifest shaped like the one of the Expo SDK 58 template, a prebuild of the plugin
// on a temporary project, and the check of the removal entry. This file holds no test calls.
import {
  XML,
  compileModsAsync,
  withAndroidManifest,
  type ExportedConfig,
} from "expo/config-plugins";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./plugin-project";

export const PLUGIN_ENTRY = "./plugins/with-no-code-scanner-download.js";
export const PLUGIN_FILE = join(ROOT, PLUGIN_ENTRY);

/** The meta-data that asks Google Play services for the code scanner (ADR-010, decision 3). */
export const SCANNER_META_DATA = "com.google.mlkit.vision.DEPENDENCIES";
export const REMOVAL = {
  "android:name": SCANNER_META_DATA,
  "tools:node": "remove",
};
export const TOOLS_URL = "http://schemas.android.com/tools";

export type Attributes = Record<string, string>;
export interface Element {
  $: Attributes;
}
export interface Application extends Element {
  "meta-data"?: Element[];
  activity?: Element[];
}
export interface Manifest {
  manifest: {
    $: Attributes;
    "uses-permission"?: Element[];
    application?: Application[];
  };
}

export interface Shape {
  /** `false` leaves `xmlns:tools` out; the Expo template declares it. */
  readonly tools?: boolean;
  /** XML placed inside `<application>`, before the activity. */
  readonly inApplication?: string;
}

/** A manifest shaped like the one of the Expo SDK 58 template (node_modules/expo/template.tgz). */
export function templateManifest({
  tools = true,
  inApplication = "",
}: Shape = {}): string {
  const namespace = tools ? ` xmlns:tools="${TOOLS_URL}"` : "";
  const permissions = [
    "INTERNET",
    "SYSTEM_ALERT_WINDOW",
    "VIBRATE",
    "READ_EXTERNAL_STORAGE",
    "WRITE_EXTERNAL_STORAGE",
  ]
    .map(
      (name) =>
        `  <uses-permission android:name="android.permission.${name}"/>\n`,
    )
    .join("");
  return (
    `<manifest xmlns:android="http://schemas.android.com/apk/res/android"${namespace}>\n` +
    permissions +
    "  <queries>\n    <intent>\n" +
    '      <action android:name="android.intent.action.VIEW"/>\n' +
    '      <data android:scheme="https"/>\n' +
    "    </intent>\n  </queries>\n" +
    '  <application android:name=".MainApplication" android:label="@string/app_name" ' +
    'android:allowBackup="false" android:theme="@style/AppTheme" android:supportsRtl="true">\n' +
    inApplication +
    '    <activity android:name=".MainActivity" android:launchMode="singleTask" android:exported="true">\n' +
    "      <intent-filter>\n" +
    '        <action android:name="android.intent.action.MAIN"/>\n' +
    '        <category android:name="android.intent.category.LAUNCHER"/>\n' +
    "      </intent-filter>\n" +
    "    </activity>\n" +
    "  </application>\n</manifest>\n"
  );
}

export type Plugin = (config: ExportedConfig) => ExportedConfig;

/** The plugin function. Fails with a clear assertion while the file does not exist yet. */
export function loadScannerPlugin(): Plugin {
  expect(existsSync(PLUGIN_FILE)).toBe(true);
  const loaded = jest.requireActual<Plugin | { default: Plugin }>(PLUGIN_FILE);
  return typeof loaded === "function" ? loaded : loaded.default;
}

export const testConfig = (): ExportedConfig => ({
  name: "Test app",
  slug: "test-app",
  android: { package: "com.example.test", allowBackup: false },
});

/**
 * A plugin that edits nothing. A prebuild with it gives the manifest as Expo writes it, which
 * sorts the permissions and the meta-data by name, to compare with.
 */
export const noChange: Plugin = (config) =>
  withAndroidManifest(config, (modConfig) => modConfig);

/** One prebuild of `projectRoot` with `plugins` applied in that order, as app.json lists them. */
export async function prebuild(
  projectRoot: string,
  plugins: readonly Plugin[],
  config: ExportedConfig = testConfig(),
  platforms: ("ios" | "android")[] = ["android"],
): Promise<void> {
  const applied = plugins.reduce((result, plugin) => plugin(result), config);
  await compileModsAsync(applied, { projectRoot, platforms });
}

export const parse = async (xml: string): Promise<Manifest> =>
  (await XML.parseXMLAsync(xml)) as unknown as Manifest;

export const metaDataOf = (manifest: Manifest): Attributes[] =>
  (manifest.manifest.application?.[0]?.["meta-data"] ?? []).map(({ $ }) => $);

export const isScanner = (attributes: Attributes): boolean =>
  attributes["android:name"] === SCANNER_META_DATA;

/** What is wrong with the removal of the scanner in `xml`; empty when it is as T015 requires. */
export async function scannerProblems(xml: string): Promise<string[]> {
  const manifest = await parse(xml);
  const problems: string[] = [];
  const inApplication = metaDataOf(manifest).filter(isScanner);
  if (inApplication.length !== 1)
    problems.push(
      `<application> has ${inApplication.length} scanner meta-data entries`,
    );
  for (const attributes of inApplication) {
    if (attributes["tools:node"] !== "remove")
      problems.push('tools:node is not "remove"');
    const extra = Object.keys(attributes).filter((key) => !(key in REMOVAL));
    if (extra.length > 0)
      problems.push(`the entry also has ${extra.join(", ")}`);
  }
  // Anywhere in the file: one inside an activity would not reach the library's entry.
  const written = JSON.stringify(manifest).split(`"${SCANNER_META_DATA}"`);
  if (written.length - 1 !== inApplication.length)
    problems.push("there is a scanner entry outside <application>");
  if (manifest.manifest.$["xmlns:tools"] !== TOOLS_URL)
    problems.push("<manifest> does not declare the tools namespace");
  if (xml.split("xmlns:tools=").length - 1 > 1)
    problems.push("the tools namespace is declared more than once");
  return problems;
}

/** The `<meta-data>` that expo-camera's own library manifest brings into the merged one. */
export async function libraryMetaData(): Promise<Attributes[]> {
  const xml = readFileSync(
    join(ROOT, "node_modules/expo-camera/android/src/main/AndroidManifest.xml"),
    "utf8",
  );
  return metaDataOf(await parse(xml));
}
