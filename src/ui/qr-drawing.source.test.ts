/// <reference types="node" />
// T009 (RF-117, ADR-010): what the two files that draw a team's code may import and use. The files
// are parsed, never run. `qr-matrix.ts` imports `qrcode-generator` and types, nothing else;
// `team-qr-code.tsx` takes only Svg, Path and Rect from react-native-svg, imports no function of
// src/domain/ (the interface computes no rules) and has no timer. The two files do not exist yet.
import { readFileSync } from "node:fs";
import { join } from "node:path";

import ts from "typescript";

interface Import {
  module: string;
  typeOnly: boolean;
  names: string[] | null;
}

function parse(file: string): ts.SourceFile {
  const source = readFileSync(join(__dirname, file), "utf8");
  return ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
}

function visitAll(file: ts.SourceFile, visit: (node: ts.Node) => void): void {
  const walk = (node: ts.Node): void => {
    visit(node);
    ts.forEachChild(node, walk);
  };
  walk(file);
}

const isLoading = (node: ts.CallExpression): boolean =>
  node.expression.kind === ts.SyntaxKind.ImportKeyword ||
  (ts.isIdentifier(node.expression) && node.expression.text === "require");

/** `import x`, `import * as x` and `import "x"` take the whole module: no names to list. */
const takesWholeModule = (clause: ts.ImportClause | undefined): boolean =>
  clause === undefined ||
  clause.name !== undefined ||
  (clause.namedBindings !== undefined &&
    !ts.isNamedImports(clause.namedBindings));

function importDeclaration(node: ts.ImportDeclaration): Import | undefined {
  if (!ts.isStringLiteralLike(node.moduleSpecifier)) return undefined;
  const clause = node.importClause;
  const bindings = clause?.namedBindings;
  const elements =
    bindings !== undefined && ts.isNamedImports(bindings)
      ? bindings.elements
      : [];
  const names = elements
    .filter((element) => !element.isTypeOnly)
    .map((element) => (element.propertyName ?? element.name).text);
  const whole = takesWholeModule(clause);
  const typeOnly =
    clause?.phaseModifier === ts.SyntaxKind.TypeKeyword ||
    (!whole && elements.length > 0 && names.length === 0);
  return {
    module: node.moduleSpecifier.text,
    typeOnly,
    names: whole ? null : names,
  };
}

function importOf(node: ts.Node): Import | undefined {
  if (ts.isImportDeclaration(node)) return importDeclaration(node);
  if (ts.isExportDeclaration(node)) {
    const from = node.moduleSpecifier;
    if (from === undefined || !ts.isStringLiteralLike(from)) return undefined;
    return { module: from.text, typeOnly: node.isTypeOnly, names: null };
  }
  if (!ts.isCallExpression(node) || !isLoading(node)) return undefined;
  const argument = node.arguments[0];
  if (argument === undefined || !ts.isStringLiteralLike(argument)) {
    return undefined;
  }
  return { module: argument.text, typeOnly: false, names: null };
}

/** Every import, re-export, `require` and dynamic `import()` of the file. */
function importsOf(file: ts.SourceFile): Import[] {
  const found: Import[] = [];
  visitAll(file, (node) => {
    const imported = importOf(node);
    if (imported !== undefined) found.push(imported);
  });
  return found;
}

const valueImports = (file: ts.SourceFile): Import[] =>
  importsOf(file).filter((imported) => !imported.typeOnly);

describe("qr-matrix.ts", () => {
  it("RF-117: its only value import is qrcode-generator (types may come from anywhere)", () => {
    const modules = valueImports(parse("qr-matrix.ts")).map(
      (imported) => imported.module,
    );
    expect(modules).toEqual(["qrcode-generator"]);
  });
});

describe("team-qr-code.tsx", () => {
  const file = () => parse("team-qr-code.tsx");

  it("RF-117: from react-native-svg it takes by name only Svg, Path and Rect, from its root", () => {
    const svg = valueImports(file()).filter((imported) =>
      imported.module.startsWith("react-native-svg"),
    );
    expect(svg.map((imported) => imported.module)).toEqual([
      "react-native-svg",
    ]);
    const names = [...(svg[0]?.names ?? ["*"])].sort();
    expect(names).toEqual(["Path", "Rect", "Svg"]);
  });

  it("RF-117: it imports no function of src/domain/ and no qrcode-generator, jsqr, data or state module", () => {
    const modules = valueImports(file()).map((imported) => imported.module);
    expect(
      modules.filter((module) =>
        /domain|data|state|jsqr|qrcode-generator/.test(module),
      ),
    ).toEqual([]);
  });

  it("RF-117: it has no timer and no frame request", () => {
    const timers = new Set([
      "setTimeout",
      "setInterval",
      "setImmediate",
      "requestAnimationFrame",
      "requestIdleCallback",
      "queueMicrotask",
    ]);
    const used: string[] = [];
    visitAll(file(), (node) => {
      if (ts.isIdentifier(node) && timers.has(node.text)) used.push(node.text);
    });
    expect(used).toEqual([]);
  });
});
