/// <reference types="node" />
// Tests of plugins/with-no-code-scanner-download.js (T015, RF-117; ADR-010, decision 3): the
// manifest it writes on a temporary project, as `expo prebuild` does. app.json and the checker are
// in with-no-code-scanner-download-config.test.ts.
import { AndroidConfig } from "expo/config-plugins";
import {
  evaluateAppConfig,
  usesPermissions,
} from "./blocked-permissions-project";
import { INFO_PLIST, cameraEntries, loadCameraPlugin } from "./camera-project";
import {
  REMOVAL,
  SCANNER_META_DATA,
  TOOLS_URL,
  isScanner,
  libraryMetaData,
  loadScannerPlugin,
  metaDataOf,
  noChange,
  parse,
  prebuild,
  scannerProblems,
  templateManifest,
  type Manifest,
  type Plugin,
  type Shape,
} from "./no-code-scanner-project";
import {
  ATTRIBUTE_FULL,
  ATTRIBUTE_RULES,
  MANIFEST,
  countOf,
  createProject,
  loadPlugin,
  read,
  removeProjects,
  snapshot,
} from "./plugin-project";

afterEach(removeProjects);

const ENTRY = `<meta-data android:name="${SCANNER_META_DATA}" tools:node="remove"/>`;
const OTHERS =
  '    <meta-data android:name="expo.modules.updates.ENABLED" android:value="false"/>\n' +
  '    <meta-data android:name="com.google.android.geo.API_KEY" android:value="@string/maps_key"/>\n' +
  '    <meta-data android:name="com.example.color" android:resource="@color/notification"/>\n' +
  '    <meta-data android:name="com.example.removed" tools:node="remove"/>\n';

const projectWith = (manifest: string): string =>
  createProject({ "android/gradle.properties": "" }, manifest);

/** The manifest after one prebuild of the scanner plugin alone over a manifest of `shape`. */
async function written(shape: Shape = {}): Promise<string> {
  const project = projectWith(templateManifest(shape));
  await prebuild(project, [loadScannerPlugin()]);
  return read(project, MANIFEST);
}

/** The manifest of `shape` as Expo writes it after a prebuild that edits nothing. */
async function untouched(shape: Shape = {}): Promise<string> {
  const project = projectWith(templateManifest(shape));
  await prebuild(project, [noChange]);
  return read(project, MANIFEST);
}

/** The manifest without what the plugin is allowed to add. */
function withoutAdditions(manifest: Manifest, namespace: boolean): Manifest {
  const application = manifest.manifest.application?.[0];
  const others = application?.["meta-data"]?.filter(({ $ }) => !isScanner($));
  if (application) {
    if (others?.length) application["meta-data"] = others;
    else delete application["meta-data"];
  }
  if (namespace) delete manifest.manifest.$["xmlns:tools"];
  return manifest;
}

/** `value` with every array sorted, to compare manifests whatever the order of their entries. */
function unordered(value: unknown): unknown {
  if (Array.isArray(value))
    return value
      .map(unordered)
      .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
  if (typeof value !== "object" || value === null) return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, one]) => [key, unordered(one)]),
  );
}

const ordersOf = <T>(items: readonly T[]): T[][] =>
  items.length === 0
    ? [[]]
    : items.flatMap((item, index) =>
        ordersOf(items.filter((_, other) => other !== index)).map((rest) => [
          item,
          ...rest,
        ]),
      );

/** The other plugins that write the Android manifest, and ours. */
const manifestPlugins = (): Plugin[] => [
  (config) => loadCameraPlugin()(config, cameraEntries(config)[0]),
  loadPlugin(),
  (config) => AndroidConfig.Permissions.withInternalBlockedPermissions(config),
  loadScannerPlugin(),
];

describe("with-no-code-scanner-download, the removal entry", () => {
  describe("happy path", () => {
    it.each([true, false])(
      "RF-117: a manifest like the Expo template's (xmlns:tools declared: %s) gets the removal entry once inside <application>, with the namespace declared once",
      async (tools) => {
        const manifest = await written({ tools });

        expect(await scannerProblems(manifest)).toEqual([]);
        const parsed = await parse(manifest);
        expect(metaDataOf(parsed)).toEqual([REMOVAL]);
        expect(parsed.manifest.$["xmlns:tools"]).toBe(TOOLS_URL);
        expect(countOf(manifest, "xmlns:tools=")).toBe(1);
        expect(countOf(manifest, ENTRY)).toBe(1);
      },
    );

    it("RF-117: every meta-data that expo-camera's library manifest brings gets its removal entry", async () => {
      const fromLibrary = await libraryMetaData();
      // Read from the installed package: a new version with more entries shows up here.
      expect(fromLibrary).toEqual([
        {
          "android:name": SCANNER_META_DATA,
          "android:value": "barcode_ui",
        },
      ]);

      const ours = metaDataOf(await parse(await written()));

      for (const entry of fromLibrary)
        expect(ours).toContainEqual({
          "android:name": entry["android:name"],
          "tools:node": "remove",
        });
    });
  });

  describe("nothing else changes", () => {
    it.each([true, false])(
      "RF-117: with with-backup-exclusion (xmlns:tools declared: %s), the permissions, backup attributes, activity, intent filter and every other file stay as they were",
      async (tools) => {
        const manifest = templateManifest({ tools });
        const before = projectWith(manifest);
        const after = projectWith(manifest);
        await prebuild(before, [loadPlugin()]);

        await prebuild(after, [loadPlugin(), loadScannerPlugin()]);

        const added = read(after, MANIFEST);
        expect(await scannerProblems(added)).toEqual([]);
        expect(added).toContain(ATTRIBUTE_RULES);
        expect(added).toContain(ATTRIBUTE_FULL);
        expect(withoutAdditions(await parse(added), !tools)).toEqual(
          await parse(read(before, MANIFEST)),
        );
        const otherFiles = (project: string) => {
          const files = snapshot(project);
          delete files[MANIFEST];
          return files;
        };
        expect(otherFiles(after)).toEqual(otherFiles(before));
      },
    );

    it("RF-117: alone, it adds and removes no permission and does not touch Info.plist or gradle.properties", async () => {
      const plist =
        "<plist><dict><key>CFBundleName</key><string>App</string></dict></plist>\n";
      const project = createProject(
        { [INFO_PLIST]: plist, "android/gradle.properties": "a=1\n" },
        templateManifest(),
      );

      await prebuild(project, [loadScannerPlugin()], undefined, [
        "ios",
        "android",
      ]);

      const result = read(project, MANIFEST);
      expect(metaDataOf(await parse(result))).toEqual([REMOVAL]);
      const permissions = usesPermissions(await untouched());
      expect(permissions).toHaveLength(5);
      expect(usesPermissions(result)).toEqual(permissions);
      expect(read(project, INFO_PLIST)).toBe(plist);
      expect(read(project, "android/gradle.properties")).toBe("a=1\n");
    });
  });

  describe("boundaries", () => {
    it("RF-117: an <application> that already has meta-data keeps them all, unchanged and in the order Expo writes them, and gets the removal entry", async () => {
      const original = metaDataOf(
        await parse(await untouched({ inApplication: OTHERS })),
      );
      expect(original).toHaveLength(4);

      const manifest = await written({ inApplication: OTHERS });

      const result = metaDataOf(await parse(manifest));
      expect(result.filter((entry) => !isScanner(entry))).toEqual(original);
      expect(result.filter(isScanner)).toEqual([REMOVAL]);
    });
  });

  describe("odd data", () => {
    it.each([
      ["our removal entry, from an earlier prebuild", `    ${ENTRY}\n`],
      [
        "the request itself, with its value",
        `    <meta-data android:name="${SCANNER_META_DATA}" android:value="barcode_ui"/>\n`,
      ],
    ])(
      "RF-117: a manifest that already holds %s ends with only the removal entry",
      async (_name, inApplication) => {
        const manifest = await written({
          inApplication: OTHERS + inApplication,
        });

        expect(await scannerProblems(manifest)).toEqual([]);
        expect(metaDataOf(await parse(manifest))).toHaveLength(5);
      },
    );
  });

  describe("sequences", () => {
    it.each([true, false])(
      "RF-117: a second prebuild over the result (xmlns:tools declared at first: %s) leaves every file byte for byte the same",
      async (tools) => {
        const project = projectWith(templateManifest({ tools }));
        await prebuild(project, [loadScannerPlugin()]);
        const first = snapshot(project);

        await prebuild(project, [loadScannerPlugin()]);

        expect(snapshot(project)).toEqual(first);
        expect(countOf(read(project, MANIFEST), ENTRY)).toBe(1);
      },
    );

    it("RF-117: applied twice in one prebuild it writes the same as applied once", async () => {
      const once = projectWith(templateManifest());
      const twice = projectWith(templateManifest());
      await prebuild(once, [loadScannerPlugin()]);

      await prebuild(twice, [loadScannerPlugin(), loadScannerPlugin()]);

      expect(snapshot(twice)).toEqual(snapshot(once));
    });

    it("RF-117: in any order with expo-camera, with-backup-exclusion and the blocked permissions, the final entries are the same", async () => {
      const results: unknown[] = [];

      for (const order of ordersOf(manifestPlugins())) {
        const project = projectWith(templateManifest());
        await prebuild(project, order, evaluateAppConfig("production"));
        const manifest = read(project, MANIFEST);
        expect(await scannerProblems(manifest)).toEqual([]);
        results.push(unordered(await parse(manifest)));
      }

      expect(results).toHaveLength(24);
      for (const result of results) expect(result).toEqual(results[0]);
    });

    it("RF-117: a second prebuild with all of them over the result leaves every file the same", async () => {
      const project = projectWith(templateManifest());
      const run = () =>
        prebuild(project, manifestPlugins(), evaluateAppConfig("production"));
      await run();
      const first = snapshot(project);

      await run();

      expect(snapshot(project)).toEqual(first);
      expect(await scannerProblems(read(project, MANIFEST))).toEqual([]);
    });
  });
});
