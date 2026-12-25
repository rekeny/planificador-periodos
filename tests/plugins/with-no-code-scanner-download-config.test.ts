/// <reference types="node" />
// Tests of the versioned configuration of the scanner plugin (T015, RF-117; ADR-010, decision 3):
// app.json and app.config.js as they are, the shape of the plugin, and the checker that decides
// when a manifest is wrong. The manifest it writes is in with-no-code-scanner-download.test.ts.
import { getConfig } from "expo/config";
import { join } from "node:path";
import {
  evaluateAppConfig,
  readAppJsonExpo,
  type Expo,
} from "./blocked-permissions-project";
import {
  PLUGIN_ENTRY,
  REMOVAL,
  SCANNER_META_DATA,
  loadScannerPlugin,
  prebuild,
  scannerProblems,
  templateManifest,
  testConfig,
  type Plugin,
} from "./no-code-scanner-project";
import {
  ATTRIBUTE_FULL,
  ATTRIBUTE_RULES,
  MANIFEST,
  ROOT,
  createProject,
  read,
  removeProjects,
} from "./plugin-project";

afterEach(removeProjects);

const VARIANTS = [undefined, "production"];

/** The name of each entry of `config.plugins`. */
const pluginNames = (config: Expo): string[] =>
  ((config.plugins ?? []) as unknown[]).map((entry) =>
    String(Array.isArray(entry) ? entry[0] : entry),
  );

/**
 * What Expo CLI resolves from app.json and app.config.js for `variant`. The plugins are applied:
 * with `skipPlugins`, as in `resolvedByExpo`, Expo returns no plugin list at all.
 */
function resolvedWithPlugins(variant: string | undefined): Expo {
  const before = process.env.APP_VARIANT;
  if (variant === undefined) delete process.env.APP_VARIANT;
  else process.env.APP_VARIANT = variant;
  try {
    return getConfig(ROOT, { skipSDKVersionRequirement: true }).exp as Expo;
  } finally {
    if (before === undefined) delete process.env.APP_VARIANT;
    else process.env.APP_VARIANT = before;
  }
}

/** Our plugin once, with its exact path, after expo-camera, which is there once. */
function expectListed(config: Expo): void {
  const names = pluginNames(config);
  expect(names.filter((name) => /no-code-scanner/.test(name))).toEqual([
    PLUGIN_ENTRY,
  ]);
  expect(names.filter((name) => name === "expo-camera")).toHaveLength(1);
  expect(names.indexOf(PLUGIN_ENTRY)).toBeGreaterThan(
    names.indexOf("expo-camera"),
  );
}

describe("with-no-code-scanner-download, app.json and the plugin", () => {
  it("RF-117: app.json lists the plugin exactly once, after expo-camera", () => {
    expectListed(readAppJsonExpo());
  });

  it("RF-117: the plugin only registers an AndroidManifest mod and changes nothing else in the config", () => {
    const result = loadScannerPlugin()(testConfig());

    const { mods, _internal, ...rest } = result;
    expect(Object.keys(mods ?? {})).toEqual(["android"]);
    expect(Object.keys(mods?.android ?? {})).toEqual(["manifest"]);
    expect(rest).toEqual(testConfig());
  });

  it.each(VARIANTS)(
    "RF-117: with APP_VARIANT=%j app.config.js and Expo's own resolution keep the plugin once, after expo-camera",
    (variant) => {
      expectListed(evaluateAppConfig(variant));
      expectListed(resolvedWithPlugins(variant));
    },
  );

  it.each(VARIANTS)(
    "RF-117: with APP_VARIANT=%j the project's own plugins that app.json lists write the removal entry and keep the backup attributes",
    async (variant) => {
      const config = evaluateAppConfig(variant);
      const own = pluginNames(config).filter((name) =>
        name.startsWith("./plugins/"),
      );
      expect(own).toContain(PLUGIN_ENTRY);
      const plugins = own.map((name) =>
        jest.requireActual<Plugin>(join(ROOT, name)),
      );
      // One of the project's own plugins edits gradle.properties (SEC-003-02), which the template
      // has and whose mod fails without it.
      const project = createProject(
        { "android/gradle.properties": "" },
        templateManifest(),
      );

      await prebuild(project, plugins, config);

      const manifest = read(project, MANIFEST);
      expect(await scannerProblems(manifest)).toEqual([]);
      expect(manifest).toContain(ATTRIBUTE_RULES);
      expect(manifest).toContain(ATTRIBUTE_FULL);
    },
  );
});

const entry = (attributes: Record<string, string>): string =>
  "    <meta-data " +
  Object.entries(attributes)
    .map(([key, value]) => `${key}="${value}"`)
    .join(" ") +
  "/>\n";

const holding = (...entries: Record<string, string>[]): string =>
  templateManifest({ inApplication: entries.map(entry).join("") });

const NAME = { "android:name": SCANNER_META_DATA };
const NO_ENTRY = "<application> has 0 scanner meta-data entries";
const NOT_REMOVE = 'tools:node is not "remove"';
const NO_NAMESPACE = "<manifest> does not declare the tools namespace";

describe("mistakes: the check sees a manifest that is wrong", () => {
  it("RF-117: it accepts the removal entry inside <application>", async () => {
    expect(await scannerProblems(holding(REMOVAL))).toEqual([]);
  });

  it.each([
    ["no entry", templateManifest(), NO_ENTRY],
    [
      "the entry only in a comment",
      templateManifest({ inApplication: `<!--${entry(REMOVAL)}-->` }),
      NO_ENTRY,
    ],
    ["another name", holding({ ...REMOVAL, "android:name": "x" }), NO_ENTRY],
    ["a plain meta-data", holding(NAME), NOT_REMOVE],
    [
      'tools:node="merge"',
      holding({ ...NAME, "tools:node": "merge" }),
      NOT_REMOVE,
    ],
    [
      'tools:node="removeAll"',
      holding({ ...NAME, "tools:node": "removeAll" }),
      NOT_REMOVE,
    ],
    [
      "the value kept",
      holding({ ...REMOVAL, "android:value": "barcode_ui" }),
      "the entry also has android:value",
    ],
    [
      "two entries",
      holding(REMOVAL, REMOVAL),
      "<application> has 2 scanner meta-data entries",
    ],
    [
      "the entry inside the activity",
      templateManifest().replace(
        "      <intent-filter>",
        `${entry(REMOVAL)}      <intent-filter>`,
      ),
      "there is a scanner entry outside <application>",
    ],
    [
      "no tools namespace",
      templateManifest({ tools: false, inApplication: entry(REMOVAL) }),
      NO_NAMESPACE,
    ],
  ])("RF-117: a manifest with %s is reported", async (_name, xml, said) => {
    expect(await scannerProblems(xml)).toContain(said);
  });
});
