/// <reference types="node" />
// What the source tests of the share screen read (T010 of spec 003). This file holds no test calls.
// The sources are parsed, never run: a comment or a string that names a package is not an import.
import { readFileSync } from "node:fs";
import { join } from "node:path";

import ts from "typescript";

import { repositorySources } from "./qr-packages-rule";
import type { SourceFile } from "./qr-packages-rule";

export const ROOT = join(__dirname, "..", "..");
export const read = (file: string): string =>
  readFileSync(join(ROOT, file), "utf8");

export interface Loaded {
  readonly module: string;
  /** The names asked for; `null` when it takes the whole module. */
  readonly names: readonly string[] | null;
  readonly typeOnly: boolean;
}

const parse = (path: string, source: string): ts.SourceFile =>
  ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true);

function visit(file: ts.SourceFile, each: (node: ts.Node) => void): void {
  const walk = (node: ts.Node): void => {
    each(node);
    ts.forEachChild(node, walk);
  };
  walk(file);
}

/** Every import, re-export, `require` and `import()` of a file, with the names it takes. */
export function loadedBy(path: string, source: string): Loaded[] {
  const found: Loaded[] = [];
  visit(parse(path, source), (node) => {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier !== undefined &&
      ts.isStringLiteralLike(node.moduleSpecifier)
    ) {
      const clause = ts.isImportDeclaration(node)
        ? node.importClause
        : undefined;
      const bindings = clause?.namedBindings;
      const elements =
        bindings !== undefined && ts.isNamedImports(bindings)
          ? bindings.elements
          : [];
      const typeOnly = ts.isImportDeclaration(node)
        ? clause?.phaseModifier === ts.SyntaxKind.TypeKeyword ||
          (elements.length > 0 && elements.every((e) => e.isTypeOnly))
        : node.isTypeOnly;
      const names = elements
        .filter((e) => !e.isTypeOnly)
        .map((e) => (e.propertyName ?? e.name).text);
      const whole =
        clause === undefined ||
        clause.name !== undefined ||
        (bindings !== undefined && !ts.isNamedImports(bindings));
      found.push({
        module: node.moduleSpecifier.text,
        names: whole ? null : names,
        typeOnly,
      });
    } else if (
      ts.isCallExpression(node) &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        (ts.isIdentifier(node.expression) &&
          node.expression.text === "require")) &&
      node.arguments[0] !== undefined &&
      ts.isStringLiteralLike(node.arguments[0])
    ) {
      found.push({
        module: node.arguments[0].text,
        names: null,
        typeOnly: false,
      });
    }
  });
  return found;
}

/** Every identifier of a file, property names included. */
export function identifiersOf(path: string, source: string): Set<string> {
  const found = new Set<string>();
  visit(parse(path, source), (node) => {
    if (ts.isIdentifier(node)) found.add(node.text);
  });
  return found;
}

/** The text keys of every call `t("key")` or `i18n.t("key")` with a string literal first argument. */
export function textKeysOf(path: string, source: string): string[] {
  const keys: string[] = [];
  visit(parse(path, source), (node) => {
    if (!ts.isCallExpression(node)) return;
    const callee = node.expression;
    const isT =
      (ts.isIdentifier(callee) && callee.text === "t") ||
      (ts.isPropertyAccessExpression(callee) && callee.name.text === "t");
    const first = node.arguments[0];
    if (isT && first !== undefined && ts.isStringLiteralLike(first)) {
      keys.push(first.text);
    }
  });
  return keys;
}

/** Uses of `Share.share(...)`. */
export function shareCallsOf(path: string, source: string): number {
  let calls = 0;
  visit(parse(path, source), (node) => {
    if (
      ts.isPropertyAccessExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === "Share" &&
      node.name.text === "share"
    ) {
      calls += 1;
    }
  });
  return calls;
}

/** The functions of the squad store's state: its actions, read from the type in the source. */
export function squadActions(): string[] {
  const path = "src/state/squad-store.ts";
  const names: string[] = [];
  visit(parse(path, read(path)), (node) => {
    if (ts.isInterfaceDeclaration(node) && node.name.text === "SquadState") {
      for (const member of node.members) {
        const isFunction =
          ts.isMethodSignature(member) ||
          (ts.isPropertySignature(member) &&
            member.type !== undefined &&
            ts.isFunctionTypeNode(member.type));
        if (isFunction && ts.isIdentifier(member.name)) {
          names.push(member.name.text);
        }
      }
    }
  });
  return names;
}

/** The files of `src/` that are not tests. */
export function appSources(): SourceFile[] {
  return repositorySources(ROOT).filter(
    ({ path }) => path.startsWith("src/") && !/\.test\.tsx?$/.test(path),
  );
}

/** Lines as ESLint's `max-lines` counts them: no blank lines and no comments. */
export function codeLines(source: string): number {
  return source
    .split("\n")
    .filter((line) => !/^\s*(\/\/.*|\/?\*.*)?$/.test(line)).length;
}
