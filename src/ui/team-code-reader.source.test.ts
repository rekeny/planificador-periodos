/// <reference types="node" />
// T017 (RF-117, RF-118; ADR-010): what `src/ui/team-code-reader.tsx` takes from expo-camera and
// which texts it shows, read from the source, and the four texts of the spec's table in es.json.
// The file does not exist yet (the read fails) and es.json has none of the four keys.
import ts from "typescript";

import es from "@/i18n/es.json";
import { cameraCallViolations } from "../../tests/support/camera-calls-rule";
import {
  identifiersOf,
  loadedBy,
  read,
  textKeysOf,
} from "../../tests/support/share-source";

const FILE = "src/ui/team-code-reader.tsx";
const KEYS = [
  "import.cameraDenied",
  "import.cameraUnavailable",
  "import.hint",
  "import.openSettings",
];

const source = (): string => read(FILE);

/** How many times `t(...)` is called, whatever is passed to it. */
function textCalls(code: string): number {
  const file = ts.createSourceFile(FILE, code, ts.ScriptTarget.Latest, true);
  let calls = 0;
  const visit = (node: ts.Node): void => {
    if (ts.isCallExpression(node)) {
      const callee = node.expression;
      const name = ts.isPropertyAccessExpression(callee) ? callee.name : callee;
      if (ts.isIdentifier(name) && name.text === "t") calls += 1;
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return calls;
}

describe("es.json: the texts of the camera reader", () => {
  const texts = (es as unknown as { import?: Record<string, string> }).import;

  it.each([
    ["hint", "Apunta la cámara al código del otro dispositivo."],
    [
      "cameraDenied",
      "Sin permiso para usar la cámara no se puede importar un equipo.",
    ],
    ["openSettings", "Abrir ajustes"],
    ["cameraUnavailable", "No se puede usar la cámara en este dispositivo."],
  ])(
    "RF-118 RF-119: import.%s is the text of the spec's table",
    (key, text) => {
      expect(texts?.[key]).toBe(text);
    },
  );
});

describe("the source of the camera reader", () => {
  it("RF-117 RF-118: takes only CameraView, useCameraPermissions and types from expo-camera", () => {
    const camera = loadedBy(FILE, source()).filter((loaded) =>
      loaded.module.startsWith("expo-camera"),
    );
    expect(camera.length).toBeGreaterThan(0);
    expect(camera.map((loaded) => loaded.module)).toEqual(
      camera.map(() => "expo-camera"),
    );
    const names = camera.flatMap((loaded) =>
      loaded.typeOnly ? [] : (loaded.names ?? ["the whole module"]),
    );
    expect([...new Set(names)].sort()).toEqual([
      "CameraView",
      "useCameraPermissions",
    ]);
  });

  it("RF-117 RF-118: shows only its four texts, each asked for by its key", () => {
    const code = source();
    const keys = textKeysOf(FILE, code);
    expect([...new Set(keys)].sort()).toEqual(KEYS);
    // No key is built from a variable: every call of `t` is one of the literal ones.
    expect(textCalls(code)).toBe(keys.length);
  });

  it.each([
    "canAskAgain",
    "console",
    "setTimeout",
    "setInterval",
    "setImmediate",
    "requestAnimationFrame",
  ])("RF-117 RF-118: never uses %s", (name) => {
    expect([...identifiersOf(FILE, source())]).not.toContain(name);
  });

  it("RF-117 RF-118: names no call that takes, records or scans outside the reader", () => {
    expect(cameraCallViolations([{ path: FILE, source: source() }])).toEqual(
      [],
    );
  });
});
