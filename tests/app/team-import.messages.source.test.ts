/// <reference types="node" />
// T021 of spec 003 (RF-121, RF-122): what the message over the reader may take and use. The file is
// parsed, never run. `src/ui/import-message.tsx` and the two texts do not exist yet: red. The keys
// must be written whole in the file, as in the other components, so that they can be read here.
import { existsSync } from "node:fs";
import { join } from "node:path";

import ts from "typescript";

import es from "@/i18n/es.json";
import {
  ROOT,
  codeLines,
  identifiersOf,
  loadedBy,
  read,
} from "../support/share-source";

const FILE = "src/ui/import-message.tsx";
const KEYS = ["import.newerVersion", "import.notATeam"];

function source(): string {
  expect(existsSync(join(ROOT, FILE))).toBe(true);
  return read(FILE);
}

function nodesOf(code: string): ts.Node[] {
  const found: ts.Node[] = [];
  const walk = (node: ts.Node): void => {
    found.push(node);
    ts.forEachChild(node, walk);
  };
  walk(ts.createSourceFile(FILE, code, ts.ScriptTarget.Latest, true));
  return found;
}

const stringsOf = (code: string): string[] =>
  nodesOf(code)
    .filter(ts.isStringLiteralLike)
    .map((node) => node.text);

describe("the source of the message over the reader", () => {
  it("RF-121 RF-122: takes the kind of message and not a text", () => {
    const code = source();
    // No prop and no parameter is a free text.
    const texts = nodesOf(code).filter(
      (node) =>
        (ts.isPropertySignature(node) || ts.isParameter(node)) &&
        node.type?.kind === ts.SyntaxKind.StringKeyword,
    );
    expect(texts.map((node) => node.getText())).toEqual([]);
    const fromState = loadedBy(FILE, code).some(
      ({ module }) => module === "@/state/team-import-store",
    );
    const written = ["notATeam", "newerVersion"].every((kind) =>
      stringsOf(code).includes(kind),
    );
    expect(fromState || written).toBe(true);
  });

  it("RF-121 RF-122: its texts are import.notATeam and import.newerVersion and no other", () => {
    const keys = stringsOf(source()).filter((text) =>
      /^[a-zA-Z]+(\.[a-zA-Z_]+)+$/.test(text),
    );
    expect([...new Set(keys)].sort()).toEqual(KEYS);
  });

  it.each([
    "setTimeout",
    "setInterval",
    "setImmediate",
    "requestAnimationFrame",
    "console",
  ])("RF-121 RF-122: never uses %s", (name) => {
    expect([...identifiersOf(FILE, source())]).not.toContain(name);
  });

  it("RF-121: stays under 250 lines", () => {
    expect(codeLines(source())).toBeLessThanOrEqual(250);
  });
});

describe("es.json: the texts of the messages over the reader", () => {
  it("RF-121 RF-122: `import` gains import.notATeam and import.newerVersion, word for word, and nothing else", () => {
    const texts = es as unknown as { import: Record<string, string> };
    expect(texts.import).toEqual({
      hint: "Apunta la cámara al código del otro dispositivo.",
      cameraDenied:
        "Sin permiso para usar la cámara no se puede importar un equipo.",
      openSettings: "Abrir ajustes",
      cameraUnavailable: "No se puede usar la cámara en este dispositivo.",
      notATeam: "Este código no es un equipo del Planificador de periodos.",
      newerVersion:
        "Este código es de una versión más nueva de la app. Actualiza la app en este dispositivo.",
    });
  });
});
