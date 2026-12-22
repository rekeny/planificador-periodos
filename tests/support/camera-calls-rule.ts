/// <reference types="node" />
// The calls of expo-camera that the app never makes (T014; ADR-010): they take or keep images, or
// open Google's scanner. The sources under src/ are parsed, never run: a comment or a sentence that
// names one is not a use, but any identifier or whole string that is one of these names is.
import ts from "typescript";

import type { SourceFile } from "./qr-packages-rule";

export const FORBIDDEN_CAMERA_CALLS = [
  "takePictureAsync",
  "recordAsync",
  "scanFromURLAsync",
  "launchScanner",
  "scanDocumentAsync",
] as const;

export interface CameraCall {
  file: string;
  name: string;
}

const FORBIDDEN = new Set<string>(FORBIDDEN_CAMERA_CALLS);

const nameIn = (node: ts.Node): string | undefined =>
  (ts.isIdentifier(node) || ts.isStringLiteralLike(node)) &&
  FORBIDDEN.has(node.text)
    ? node.text
    : undefined;

function callsOf({ path, source }: SourceFile): CameraCall[] {
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true);
  const found: CameraCall[] = [];
  const visit = (node: ts.Node): void => {
    const name = nameIn(node);
    if (name !== undefined) found.push({ file: path, name });
    ts.forEachChild(node, visit);
  };
  visit(file);
  return found;
}

/** One entry per place in src/ that names a forbidden call, in file order. */
export function cameraCallViolations(
  files: readonly SourceFile[],
): CameraCall[] {
  return files.filter(({ path }) => path.startsWith("src/")).flatMap(callsOf);
}
