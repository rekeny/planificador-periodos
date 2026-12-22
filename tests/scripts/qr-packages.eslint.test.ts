/// <reference types="node" />
// T008 and T014 (RF-117; ADR-010): ESLint keeps qrcode-generator, react-native-svg and expo-camera
// out of src/app/ and src/state/. Virtual files are linted, so nothing is written to the repository. ESLint runs in a
// Node process of its own: inside Jest's VM the i18next plugin, which applies to the .tsx files of
// src/app/ and src/ui/, loads with no rules.
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

const ROOT = resolve(__dirname, "../..");

// One process lints every case, but a cold run loads the type resolver.
jest.setTimeout(120_000);

interface Message {
  ruleId: string | null;
  severity: number;
  message: string;
}

const lines = (...code: string[]) => `${code.join("\n")}\n`;
const QR = `import qrcode from "qrcode-generator";`;
const SVG = `import { Svg } from "react-native-svg";`;
const SQLITE = `import { openDatabaseSync } from "expo-sqlite";`;
const CAMERA = `import { CameraView } from "expo-camera";`;

const CASES = {
  stateQr: ["src/state/x.ts", lines(QR, "export const a = [qrcode];")],
  stateSvg: ["src/state/x.ts", lines(SVG, "export const a = [Svg];")],
  appQr: ["src/app/x.tsx", lines(QR, "export const a = [qrcode];")],
  appSvg: ["src/app/x.tsx", lines(SVG, "export const a = [Svg];")],
  uiBoth: ["src/ui/x.tsx", lines(QR, SVG, "export const a = [qrcode, Svg];")],
  stateCamera: [
    "src/state/x.ts",
    lines(CAMERA, "export const a = [CameraView];"),
  ],
  appCamera: ["src/app/x.tsx", lines(CAMERA, "export const a = [CameraView];")],
  uiCamera: ["src/ui/x.tsx", lines(CAMERA, "export const a = [CameraView];")],
  appSqlite: [
    "src/app/y.tsx",
    lines(SQLITE, "export const a = [openDatabaseSync];"),
  ],
  uiSqlite: [
    "src/ui/y.tsx",
    lines(SQLITE, "export const a = [openDatabaseSync];"),
  ],
} as const;

type CaseName = keyof typeof CASES;

const LINT_SCRIPT = `
const { ESLint } = require("eslint");
const cases = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
(async () => {
  const eslint = new ESLint();
  const results = {};
  for (const [name, [filePath, code]] of Object.entries(cases)) {
    const [result] = await eslint.lintText(code, { filePath });
    results[name] = result.messages;
  }
  process.stdout.write(JSON.stringify(results));
})();
`;

let results: Record<CaseName, Message[]>;

beforeAll(() => {
  const output = execFileSync(process.execPath, ["-e", LINT_SCRIPT], {
    cwd: ROOT,
    input: JSON.stringify(CASES),
    encoding: "utf8",
  });
  results = JSON.parse(output) as Record<CaseName, Message[]>;
});

/** The messages of a case, but not the one for a package that is not installed. */
const reported = (name: CaseName): Message[] =>
  results[name].filter((m) => m.ruleId !== "import/no-unresolved");

describe("the package rule of ADR-010 in ESLint", () => {
  it.each([
    ["stateQr", "src/state/", "qrcode-generator"],
    ["appSvg", "src/app/", "react-native-svg"],
    ["stateSvg", "src/state/", "react-native-svg"],
    ["appQr", "src/app/", "qrcode-generator"],
    ["stateCamera", "src/state/", "expo-camera"],
    ["appCamera", "src/app/", "expo-camera"],
  ] as const)(
    "RF-117: (%s) %s importing %s is an error that cites ADR-010",
    (name, _layer, packageName) => {
      expect(reported(name)).toContainEqual(
        expect.objectContaining({
          severity: 2,
          message: expect.stringMatching(
            new RegExp(`(?=[\\s\\S]*ADR-010)(?=[\\s\\S]*${packageName})`),
          ),
        }),
      );
    },
  );

  it("RF-113 RF-117: src/ui/ imports both packages with no error", () => {
    expect(reported("uiBoth")).toEqual([]);
  });

  it("RF-117: src/ui/ imports expo-camera with no error", () => {
    expect(reported("uiCamera")).toEqual([]);
  });

  it.each(["appSqlite", "uiSqlite"] as const)(
    "RF-117: (%s) the expo-sqlite rule still reports",
    (name) => {
      expect(reported(name)).toContainEqual(
        expect.objectContaining({
          ruleId: "boundaries/dependencies",
          severity: 2,
          message: expect.stringContaining("expo-sqlite"),
        }),
      );
    },
  );
});
