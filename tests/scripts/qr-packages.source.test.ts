/// <reference types="node" />
// T008 (RF-113, RF-117; ADR-010): which files may import the QR packages, and what they may import.
// The rule lives in tests/support/qr-packages-rule.ts and is fed here with the real repository and
// with small fixture sources, which are only parsed: never run, and the packages need not exist.
// ESLint's half of the rule is in qr-packages.eslint.test.ts.
import { resolve } from "node:path";

import {
  qrPackageViolations,
  repositorySources,
} from "../support/qr-packages-rule";

const ROOT = resolve(__dirname, "../..");
const UI = "src/ui/fixture.tsx";
const APP = "src/app/fixture.tsx";

const check = (path: string, source: string) =>
  qrPackageViolations([{ path, source }]);

const violation = (file: string, module: string) =>
  expect.objectContaining({ file, module });

/** A violation whose reason names what was imported and should not have been. */
const naming = (file: string, module: string, name: string) =>
  expect.objectContaining({
    file,
    module,
    reason: expect.stringMatching(new RegExp(`\\b${name}\\b`)),
  });

describe("the real repository", () => {
  it("RF-113 RF-117: imports the QR packages only where ADR-010 allows", () => {
    expect(qrPackageViolations(repositorySources(ROOT))).toEqual([]);
  });

  it("RF-117: the scan reads src/, tests/, scripts/ and plugins/, and nothing generated or installed", () => {
    const paths = repositorySources(ROOT).map((file) => file.path);
    expect(paths).toEqual(
      expect.arrayContaining([
        "src/app/_layout.tsx",
        "src/ui/database-open-failed.tsx",
        "src/state/use-database-start.ts",
        "tests/scripts/qr-packages.source.test.ts",
        "scripts/check-traceability.mjs",
        "plugins/with-backup-exclusion.js",
      ]),
    );
    expect(
      paths.filter((path) => /(^|\/)(node_modules|ios|android)\//.test(path)),
    ).toEqual([]);
  });

  it("RF-117: a forbidden import added to the real files is reported, and only it", () => {
    const planted = {
      path: "src/state/planted.ts",
      source: `import qrcode from "qrcode-generator";`,
    };
    expect(qrPackageViolations([...repositorySources(ROOT), planted])).toEqual([
      violation(planted.path, "qrcode-generator"),
    ]);
  });
});

describe("react-native-svg in src/ui/: only Svg, Path and Rect", () => {
  it.each([
    `import { Svg, Path, Rect } from "react-native-svg";`,
    `import { Svg as Drawing, Path as Line } from "react-native-svg";`,
  ])("RF-117: %s passes", (source) => {
    expect(check(UI, source)).toEqual([]);
  });

  it.each([
    [`import { Svg, Circle } from "react-native-svg";`, "Circle"],
    [`import { SvgUri } from "react-native-svg";`, "SvgUri"],
    [`import { SvgCssUri } from "react-native-svg";`, "SvgCssUri"],
    [`import { SvgFromUri } from "react-native-svg";`, "SvgFromUri"],
    [`import { Circle as Path } from "react-native-svg";`, "Circle"],
    [`import Svg, { Circle } from "react-native-svg";`, "Circle"],
    [`export { Circle } from "react-native-svg";`, "Circle"],
  ])("RF-117: %s fails and names it", (source, name) => {
    expect(check(UI, source)).toEqual([naming(UI, "react-native-svg", name)]);
  });

  it.each([
    [`import * as S from "react-native-svg";`, "react-native-svg"],
    [`import "react-native-svg";`, "react-native-svg"],
    [`export * from "react-native-svg";`, "react-native-svg"],
    [`const svg = require("react-native-svg");`, "react-native-svg"],
    [`const svg = await import("react-native-svg");`, "react-native-svg"],
    [`import { SvgCss } from "react-native-svg/css";`, "react-native-svg/css"],
    [`import { Svg } from "react-native-svg/css";`, "react-native-svg/css"],
  ])(
    "RF-117: %s fails even in src/ui/, as it is not limited to Svg, Path and Rect",
    (source, module) => {
      expect(check(UI, source)).toEqual([violation(UI, module)]);
    },
  );
});

describe("qrcode-generator and react-native-svg only under src/ui/", () => {
  const QR = `import qrcode from "qrcode-generator";`;

  it.each([
    "src/ui/qr-matrix.ts",
    "src/ui/grid/fixture.tsx",
    "src/ui/fixture.test.tsx",
  ])("RF-113 RF-117: %s may import qrcode-generator", (path) => {
    expect(check(path, QR)).toEqual([]);
  });

  it.each([
    "src/app/fixture.tsx",
    "src/state/fixture.ts",
    "src/domain/fixture.ts",
    "src/data/fixture.ts",
    "src/i18n/fixture.ts",
    "src/ui-kit/fixture.ts",
    "tests/support/fixture.ts",
    "scripts/fixture.mjs",
    "plugins/fixture.js",
  ])("RF-117: %s may not import qrcode-generator", (path) => {
    expect(check(path, QR)).toEqual([violation(path, "qrcode-generator")]);
  });

  it.each([
    `import { Svg } from "react-native-svg";`,
    `import type { SvgProps } from "react-native-svg";`,
    `import { type SvgProps } from "react-native-svg";`,
    `export type { SvgProps } from "react-native-svg";`,
    `type Props = import("react-native-svg").SvgProps;`,
  ])("RF-117: src/app/ may not have %s", (source) => {
    expect(check(APP, source)).toEqual([violation(APP, "react-native-svg")]);
  });

  it("RF-117: every file that breaks the rule is reported", () => {
    const files = [
      { path: "src/app/one.tsx", source: QR },
      { path: "src/ui/allowed.ts", source: QR },
      { path: "src/state/two.ts", source: QR },
    ];
    expect(qrPackageViolations(files)).toEqual([
      violation("src/app/one.tsx", "qrcode-generator"),
      violation("src/state/two.ts", "qrcode-generator"),
    ]);
  });
});

describe("odd forms of import", () => {
  it.each([
    [`import * as S from "react-native-svg";`, "react-native-svg"],
    [`import "react-native-svg";`, "react-native-svg"],
    [`export { Svg } from "react-native-svg";`, "react-native-svg"],
    [`export * from "qrcode-generator";`, "qrcode-generator"],
    [`const qrcode = require("qrcode-generator");`, "qrcode-generator"],
    [`import qrcode = require("qrcode-generator");`, "qrcode-generator"],
    [`const load = () => import("qrcode-generator");`, "qrcode-generator"],
    [`import { SvgCss } from "react-native-svg/css";`, "react-native-svg/css"],
  ])("RF-117: %s is caught in src/app/", (source, module) => {
    expect(check(APP, source)).toEqual([violation(APP, module)]);
  });

  it.each([
    `const read = await import("jsqr");`,
    `const read = require("jsqr");`,
    `export { default } from "jsqr";`,
    `import type { QRCode } from "jsqr";`,
    `import read from "jsqr/dist/jsQR";`,
  ])("RF-117: %s is caught in src/", (source) => {
    expect(check("src/state/fixture.ts", source)).toEqual([
      violation("src/state/fixture.ts", expect.stringMatching(/^jsqr/)),
    ]);
  });

  it.each([
    `// import qrcode from "qrcode-generator";`,
    `/* import { Circle } from "react-native-svg"; */`,
    `const text = 'import read from "jsqr"';`,
    `const names = ["qrcode-generator", "react-native-svg", "jsqr"];`,
    `import x from "react-native-svg-transformer";`,
    `import x from "qrcode-generator-es6";`,
    `import x from "./jsqr";`,
    `import x from "@/ui/qrcode-generator";`,
  ])("RF-117: %s is not an import of the three packages", (source) => {
    expect(check(APP, source)).toEqual([]);
  });
});

describe("jsqr only in tests/ and test files", () => {
  const JSQR = `import jsQR from "jsqr";`;

  it.each([
    "tests/support/qr-reading.ts",
    "tests/app/fixture.test.tsx",
    "src/ui/qr-matrix.round-trip.test.ts",
    "src/domain/fixture.test.ts",
    "src/app/fixture.test.tsx",
  ])("RF-113 RF-117: %s may import jsqr", (path) => {
    expect(check(path, JSQR)).toEqual([]);
  });

  it.each([
    "src/ui/qr-matrix.ts",
    "src/app/fixture.tsx",
    "src/ui/fixture.test-data.ts",
    "src/ui/latest.ts",
    "src/tests/fixture.ts",
    "scripts/fixture.mjs",
    "plugins/fixture.js",
  ])("RF-117: %s may not import jsqr", (path) => {
    expect(check(path, JSQR)).toEqual([violation(path, "jsqr")]);
  });
});
