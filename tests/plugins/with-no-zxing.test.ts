/// <reference types="node" />
// Tests of plugins/with-no-zxing.js (SEC-003-01, RF-117; ADR-010): the iOS build does not link
// ZXingObjC, a barcode library that only reads formats the app never asks for, and Android keeps
// ML Kit's barcode reading. The plugin and expo-camera's run together, with their real mods, in the
// order of app.json: expo-camera's deletes the Podfile property unless it runs before ours.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  evaluateAppConfig,
  readAppJsonExpo,
} from "./blocked-permissions-project";
import { cameraEntries, loadCameraPlugin } from "./camera-project";
import { ROOT, read, removeProjects, snapshot } from "./plugin-project";
import {
  BARCODE_KEY,
  PODFILE_PROPERTIES,
  TEMPLATE_PODFILE,
  entriesOf,
  nativeProject,
  podfileProperties,
  prebuildNative,
  withCameraOptions,
  zxingProblems,
} from "./unused-camera-libraries-project";
import { compileModsAsync } from "expo/config-plugins";

afterEach(removeProjects);

const PLUGIN_ENTRY = "./plugins/with-no-zxing.js";
const VARIANTS = [undefined, "production"];

const installed = (path: string): string =>
  readFileSync(join(ROOT, "node_modules/expo-camera", path), "utf8");

describe("with-no-zxing, what expo-camera installed here reads", () => {
  it('RF-117 SEC-003-01: ZXingObjC comes only with the companion pod that the Podfile property set to "false" leaves out', () => {
    const { products } = JSON.parse(installed("spm.config.json")) as {
      products: {
        podName: string;
        autolinkWhen?: object;
        spmPackages?: { productName: string }[];
      }[];
    };
    const withZxing = products.filter((product) =>
      product.spmPackages?.some((one) => one.productName === "ZXingObjC"),
    );

    expect(withZxing.map((product) => product.podName)).toEqual([
      "ExpoCameraBarcodeScanning",
    ]);
    expect(withZxing[0]?.autolinkWhen).toEqual({
      podfileProperty: BARCODE_KEY,
      disabledValue: "false",
    });
    expect(installed("ios/ExpoCameraBarcodeScanning.podspec")).toContain(
      "ZXingObjC",
    );
    expect(installed("ios/ExpoCamera.podspec")).not.toContain("ZXingObjC");
  });

  it('RF-117 SEC-003-01: the premise: expo-camera\'s plugin, alone, deletes a property that was already "false"', async () => {
    const project = nativeProject({
      podfile: { ...TEMPLATE_PODFILE, [BARCODE_KEY]: "false" },
    });
    const config = evaluateAppConfig(undefined);

    await compileModsAsync(
      loadCameraPlugin()(config, cameraEntries(config)[0]),
      { projectRoot: project, platforms: ["ios"] },
    );

    expect(podfileProperties(project)).not.toHaveProperty([BARCODE_KEY]);
  });
});

describe("with-no-zxing, app.json and prebuild", () => {
  it("RF-117 SEC-003-01: app.json lists the plugin exactly once, and expo-camera keeps its barcode scanner", () => {
    const names = entriesOf(readAppJsonExpo()).map(([name]) => name);

    expect(names.filter((name) => /zxing/i.test(name))).toEqual([PLUGIN_ENTRY]);
    expect(cameraEntries(readAppJsonExpo())[0]?.barcodeScannerEnabled).not.toBe(
      false,
    );
  });

  it.each(VARIANTS)(
    "RF-117 SEC-003-01: with APP_VARIANT=%j the prebuild leaves ZXingObjC out of iOS and ML Kit in Android",
    async (variant) => {
      const project = nativeProject();

      await prebuildNative(project, evaluateAppConfig(variant));

      expect(zxingProblems(project)).toEqual([]);
      expect(podfileProperties(project)).toEqual({
        ...TEMPLATE_PODFILE,
        [BARCODE_KEY]: "false",
      });
    },
  );

  it.each(["true", "false"])(
    'RF-117 SEC-003-01: a project prebuilt before with the property "%s" ends with "false"',
    async (before) => {
      const project = nativeProject({
        podfile: { ...TEMPLATE_PODFILE, [BARCODE_KEY]: before },
      });

      await prebuildNative(project);

      expect(zxingProblems(project)).toEqual([]);
    },
  );

  it("RF-117 SEC-003-01: a second prebuild over the result changes neither Podfile.properties.json nor any other file", async () => {
    const project = nativeProject();
    await prebuildNative(project);
    const podfile = read(project, PODFILE_PROPERTIES);
    const first = snapshot(project);

    await prebuildNative(project);

    expect(read(project, PODFILE_PROPERTIES)).toBe(podfile);
    expect(snapshot(project)).toEqual(first);
    expect(zxingProblems(project)).toEqual([]);
  });

  it("RF-117 SEC-003-01: the check sees the forbidden way, barcodeScannerEnabled false on expo-camera, which also removes ML Kit", async () => {
    const project = nativeProject();
    const config = withCameraOptions(evaluateAppConfig(undefined), {
      barcodeScannerEnabled: false,
    });

    await prebuildNative(project, config);

    expect(zxingProblems(project)).toContain(
      "ML Kit's barcode reading is left out of the Android app",
    );
  });
});
