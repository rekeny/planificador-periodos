/// <reference types="node" />
// T014 (RF-117, RF-118; ADR-010): expo-camera is imported only from src/ui/, only CameraView,
// useCameraPermissions and types, and src/ never names a call that takes, records or scans outside
// the reader. The rules are in tests/support/ and are fed here with the real repository and with
// small fixture sources, which are only parsed. ESLint's half is in qr-packages.eslint.test.ts.
import { resolve } from "node:path";

import {
  FORBIDDEN_CAMERA_CALLS,
  cameraCallViolations,
} from "../support/camera-calls-rule";
import {
  qrPackageViolations,
  repositorySources,
} from "../support/qr-packages-rule";

const ROOT = resolve(__dirname, "../..");
const UI = "src/ui/fixture.tsx";
const CAMERA = "expo-camera";

const check = (path: string, source: string) =>
  qrPackageViolations([{ path, source }]);
const calls = (path: string, source: string) =>
  cameraCallViolations([{ path, source }]);

const violation = (file: string, module: string) =>
  expect.objectContaining({ file, module });

/** A violation whose reason names what was imported and should not have been. */
const naming = (file: string, name: string) =>
  expect.objectContaining({
    file,
    module: CAMERA,
    reason: expect.stringMatching(new RegExp(`not (.*, )?${name}\\b`)),
  });

describe("the real repository", () => {
  it("RF-117 RF-118: imports expo-camera only as ADR-010 allows and names no forbidden camera call in src/", () => {
    const files = repositorySources(ROOT);

    expect(qrPackageViolations(files)).toEqual([]);
    expect(cameraCallViolations(files)).toEqual([]);
  });

  it("RF-117 RF-118: a forbidden import or call added to the real files is reported, and only it", () => {
    const imported = {
      path: "src/state/planted.ts",
      source: `import { CameraView } from "expo-camera";`,
    };
    const called = {
      path: "src/domain/planted.ts",
      source: `export const scan = (camera: any) => camera.launchScanner();`,
    };
    const files = [...repositorySources(ROOT), imported, called];

    expect(qrPackageViolations(files)).toEqual([
      violation(imported.path, CAMERA),
    ]);
    expect(cameraCallViolations(files)).toEqual([
      { file: called.path, name: "launchScanner" },
    ]);
  });
});

describe("expo-camera only under src/ui/", () => {
  const VIEW = `import { CameraView } from "expo-camera";`;

  it.each([
    "src/ui/team-code-reader.tsx",
    "src/ui/import/fixture.ts",
    "src/ui/fixture.test.tsx",
  ])("RF-117: %s may import CameraView", (path) => {
    expect(check(path, VIEW)).toEqual([]);
  });

  it.each([
    "src/app/teams/import.tsx",
    "src/state/fixture.ts",
    "src/domain/fixture.ts",
    "src/data/fixture.ts",
    "src/i18n/fixture.ts",
    "src/ui-kit/fixture.ts",
    "tests/support/fixture.ts",
    "scripts/fixture.mjs",
    "plugins/fixture.js",
  ])("RF-117 RF-118: %s may not import expo-camera", (path) => {
    expect(check(path, VIEW)).toEqual([violation(path, CAMERA)]);
  });

  it.each([
    `import type { CameraViewProps } from "expo-camera";`,
    `import { useCameraPermissions } from "expo-camera";`,
    `type Props = import("expo-camera").CameraViewProps;`,
  ])("RF-117: src/app/ may not have %s", (source) => {
    const path = "src/app/fixture.tsx";

    expect(check(path, source)).toEqual([violation(path, CAMERA)]);
  });
});

describe("expo-camera in src/ui/: only CameraView, useCameraPermissions and types", () => {
  it.each([
    `import { CameraView, useCameraPermissions } from "expo-camera";`,
    `import { CameraView as Camera } from "expo-camera";`,
    `import { CameraView, type CameraType } from "expo-camera";`,
    `import type { BarcodeScanningResult } from "expo-camera";`,
    `export type { PermissionResponse } from "expo-camera";`,
    `type Result = import("expo-camera").BarcodeScanningResult;`,
  ])("RF-117 RF-118: %s passes", (source) => {
    expect(check(UI, source)).toEqual([]);
  });

  it.each([
    [`import { Camera } from "expo-camera";`, "Camera"],
    [`import { CameraView, Camera } from "expo-camera";`, "Camera"],
    [`import { scanFromURLAsync } from "expo-camera";`, "scanFromURLAsync"],
    [
      `import { useMicrophonePermissions } from "expo-camera";`,
      "useMicrophonePermissions",
    ],
    [`import { Camera as CameraView } from "expo-camera";`, "Camera"],
    [`import Camera from "expo-camera";`, "default"],
    [`export { Camera } from "expo-camera";`, "Camera"],
  ])("RF-117 RF-118: %s fails and names it", (source, name) => {
    expect(check(UI, source)).toContainEqual(naming(UI, name));
  });

  it.each([
    [`import * as Camera from "expo-camera";`, CAMERA],
    [`import "expo-camera";`, CAMERA],
    [`export * from "expo-camera";`, CAMERA],
    [`const camera = require("expo-camera");`, CAMERA],
    [`const load = () => import("expo-camera");`, CAMERA],
    [`import { CameraView } from "expo-camera/next";`, "expo-camera/next"],
    [
      `import type { CameraType } from "expo-camera/build/Camera.types";`,
      "expo-camera/build/Camera.types",
    ],
  ])("RF-117 RF-118: %s fails even in src/ui/", (source, module) => {
    expect(check(UI, source)).toEqual([violation(UI, module)]);
  });

  it.each([
    `// import { Camera } from "expo-camera";`,
    `const text = "expo-camera";`,
    `import x from "expo-camera-roll";`,
    `import x from "@/ui/expo-camera";`,
  ])("RF-117: %s is not an import of expo-camera", (source) => {
    expect(check("src/app/fixture.tsx", source)).toEqual([]);
  });
});

describe("the camera calls the app never makes", () => {
  const FORMS = [
    ["a method", (name: string) => `export const go = () => ref.${name}();`],
    [
      "an optional method",
      (name: string) => `export const go = () => ref.current?.${name}({});`,
    ],
    [
      "a static method of CameraView",
      (name: string) => `export const go = () => CameraView.${name}();`,
    ],
    [
      "a destructured name",
      (name: string) => `const { ${name} } = ref.current;`,
    ],
    [
      "a renamed destructured name",
      (name: string) => `const { ${name}: go } = ref.current;`,
    ],
    ["a string key", (name: string) => `export const go = ref["${name}"];`],
    ["a template key", (name: string) => `export const go = ref[\`${name}\`];`],
  ] as const;

  it("RF-117 RF-118: the list is the five calls of ADR-010", () => {
    expect([...FORBIDDEN_CAMERA_CALLS].sort()).toEqual([
      "launchScanner",
      "recordAsync",
      "scanDocumentAsync",
      "scanFromURLAsync",
      "takePictureAsync",
    ]);
  });

  describe.each([
    "takePictureAsync",
    "recordAsync",
    "scanFromURLAsync",
    "launchScanner",
    "scanDocumentAsync",
  ])("%s", (name) => {
    it.each(FORMS)("RF-117 RF-118: fails written as %s", (_form, write) => {
      expect(calls(UI, write(name))).toEqual([{ file: UI, name }]);
    });
  });

  it.each([
    "src/app/fixture.tsx",
    "src/state/fixture.ts",
    "src/domain/fixture.ts",
    "src/data/fixture.ts",
    "src/i18n/fixture.ts",
    "src/ui/grid/fixture.tsx",
    "src/ui/fixture.test.tsx",
  ])("RF-117 RF-118: %s may not name one", (path) => {
    expect(calls(path, "camera.recordAsync();")).toEqual([
      { file: path, name: "recordAsync" },
    ]);
  });

  it.each([
    `// camera.launchScanner();`,
    `/* camera.takePictureAsync() */`,
    `const text = "never call launchScanner here";`,
    `camera.takePicture();`,
    `camera.launchScannerLater();`,
  ])("RF-117: %s is not one of the five calls", (source) => {
    expect(calls(UI, source)).toEqual([]);
  });
});
