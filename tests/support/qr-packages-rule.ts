/// <reference types="node" />
// Which files may import the packages of ADR-010 (the QR ones and the camera), and what they may
// import (T008, T014). The camera's forbidden calls are in camera-calls-rule.ts.
// The sources are parsed, never run: a comment or a string that names a package is not an import.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import ts from "typescript";

export interface SourceFile {
  /** Relative to the repository root, with "/" separators. */
  path: string;
  source: string;
}

export interface Violation {
  file: string;
  /** The specifier as written. */
  module: string;
  reason: string;
}

interface Import {
  module: string;
  /** Nothing of it is left in the compiled code. */
  typeOnly: boolean;
  /** The exported names asked for; `null` when it takes the whole module or an unknown part. */
  names: string[] | null;
}

const SCANNED_FOLDERS = ["src", "tests", "scripts", "plugins"];
const SCANNED_FILE = /\.(ts|tsx|js|jsx|mjs|cjs)$/;
const SKIPPED_FOLDERS = new Set(["node_modules", "ios", "android"]);
const SVG = "react-native-svg";
const CAMERA = "expo-camera";
/** What src/ui/ may import from these two, apart from their types. */
const SVG_NAMES = ["Svg", "Path", "Rect"];
const CAMERA_NAMES = ["CameraView", "useCameraPermissions"];

export function repositorySources(root: string): SourceFile[] {
  const read = (folder: string): SourceFile[] =>
    readdirSync(join(root, folder), { withFileTypes: true }).flatMap(
      (entry) => {
        const path = `${folder}/${entry.name}`;
        if (entry.isDirectory()) {
          return SKIPPED_FOLDERS.has(entry.name) ? [] : read(path);
        }
        if (!SCANNED_FILE.test(entry.name)) return [];
        return [{ path, source: readFileSync(join(root, path), "utf8") }];
      },
    );
  return SCANNED_FOLDERS.flatMap(read);
}

function namedImport(node: ts.ImportDeclaration, module: string): Import {
  const clause = node.importClause;
  // `import "x"` runs the whole module.
  if (clause === undefined) return { module, typeOnly: false, names: null };
  const bindings = clause.namedBindings;
  const typeOnly = clause.phaseModifier === ts.SyntaxKind.TypeKeyword;
  if (bindings !== undefined && ts.isNamespaceImport(bindings)) {
    return { module, typeOnly, names: null };
  }
  const elements = bindings?.elements ?? [];
  const byDefault = clause.name === undefined ? [] : ["default"];
  return {
    module,
    typeOnly:
      typeOnly ||
      (byDefault.length === 0 &&
        elements.length > 0 &&
        elements.every((element) => element.isTypeOnly)),
    names: [...byDefault, ...exportedNames(elements)],
  };
}

function namedExport(node: ts.ExportDeclaration, module: string): Import {
  const clause = node.exportClause;
  if (clause === undefined || !ts.isNamedExports(clause)) {
    return { module, typeOnly: node.isTypeOnly, names: null };
  }
  const { elements } = clause;
  return {
    module,
    typeOnly:
      node.isTypeOnly ||
      (elements.length > 0 && elements.every((element) => element.isTypeOnly)),
    names: exportedNames(elements),
  };
}

/** The names in the imported module, not the local aliases. */
function exportedNames(
  elements: readonly (ts.ImportSpecifier | ts.ExportSpecifier)[],
): string[] {
  return elements
    .filter((element) => !element.isTypeOnly)
    .map((element) => (element.propertyName ?? element.name).text);
}

/** The specifier of `import x = require()`, `require()`, `import()` or `import("x").Y`. */
function loadedModule(node: ts.Node): ts.Node | undefined {
  if (ts.isExternalModuleReference(node)) return node.expression;
  if (ts.isImportTypeNode(node)) {
    return ts.isLiteralTypeNode(node.argument)
      ? node.argument.literal
      : undefined;
  }
  if (!ts.isCallExpression(node)) return undefined;
  const callee = node.expression;
  const loads =
    callee.kind === ts.SyntaxKind.ImportKeyword ||
    (ts.isIdentifier(callee) && callee.text === "require");
  return loads ? node.arguments[0] : undefined;
}

function importOf(node: ts.Node): Import | undefined {
  if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
    const specifier = node.moduleSpecifier;
    if (specifier === undefined || !ts.isStringLiteralLike(specifier)) {
      return undefined;
    }
    return ts.isImportDeclaration(node)
      ? namedImport(node, specifier.text)
      : namedExport(node, specifier.text);
  }
  const specifier = loadedModule(node);
  if (specifier === undefined || !ts.isStringLiteralLike(specifier)) {
    return undefined;
  }
  return {
    module: specifier.text,
    typeOnly: ts.isImportTypeNode(node),
    names: null,
  };
}

function importsOf({ path, source }: SourceFile): Import[] {
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true);
  const found: Import[] = [];
  const visit = (node: ts.Node): void => {
    const one = importOf(node);
    if (one !== undefined) found.push(one);
    ts.forEachChild(node, visit);
  };
  visit(file);
  return found;
}

const isPackage = (module: string, name: string): boolean =>
  module === name || module.startsWith(`${name}/`);

/** A limited package inside src/ui/: only `allowed`, by name, from its root, and types. */
function limitedProblem(
  { module, typeOnly, names }: Import,
  root: string,
  allowed: readonly string[],
): string | undefined {
  const only = `only ${allowed.join(", ")} may be imported from the root of`;
  if (module !== root) return `${only} ${root}, not from a subpath`;
  if (typeOnly) return undefined;
  if (names === null || names.length === 0) return `${only} ${root}, by name`;
  const others = names.filter((name) => !allowed.includes(name));
  return others.length === 0
    ? undefined
    : `${only} ${root}, not ${others.join(", ")}`;
}

function problemOf(path: string, imported: Import): string | undefined {
  const { module } = imported;
  const inUi = path.startsWith("src/ui/");
  if (isPackage(module, "jsqr")) {
    const inTests = path.startsWith("tests/") || /\.test\.tsx?$/.test(path);
    return inTests ? undefined : "jsqr is only for tests";
  }
  if (isPackage(module, "qrcode-generator")) {
    return inUi ? undefined : "only src/ui/ may import qrcode-generator";
  }
  if (isPackage(module, SVG)) {
    return inUi
      ? limitedProblem(imported, SVG, SVG_NAMES)
      : `only src/ui/ may import ${SVG}`;
  }
  if (isPackage(module, CAMERA)) {
    return inUi
      ? limitedProblem(imported, CAMERA, CAMERA_NAMES)
      : `only src/ui/ may import ${CAMERA}`;
  }
  return undefined;
}

/** One violation per offending statement, in file order. */
export function qrPackageViolations(files: readonly SourceFile[]): Violation[] {
  return files.flatMap((file) =>
    importsOf(file).flatMap((imported) => {
      const reason = problemOf(file.path, imported);
      if (reason === undefined) return [];
      const { module } = imported;
      return [{ file: file.path, module, reason: `${reason} (ADR-010)` }];
    }),
  );
}
