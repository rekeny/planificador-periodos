/// <reference types="node" />
// T006 of spec 002 (RF-098): what the source may say, read as text. The colour of a row comes only
// from the flags of the view, so the file that picks it imports no function of the domain (the
// interface does not compute rules), and the colour RED, the old colour of the name, is imported by
// nobody (it is removed with its last user, review P-01).
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(__dirname, "..", "..", "..");

function sourcesUnder(folder: string): string[] {
  return readdirSync(join(ROOT, folder), { withFileTypes: true }).flatMap(
    (entry) => {
      const path = join(folder, entry.name);
      if (entry.isDirectory()) return sourcesUnder(path);
      return /\.(ts|tsx)$/.test(entry.name) ? [path] : [];
    },
  );
}

describe("row colours, source", () => {
  it("RF-098: row-colors.ts imports no function from src/domain (types only) and no store or data layer", () => {
    const source = readFileSync(
      join(ROOT, "src/ui/grid/row-colors.ts"),
      "utf8",
    );
    const imports = [
      ...source.matchAll(/import\s+(?:[^;"']*?\s+from\s+)?["']([^"']+)["']/g),
    ].map((match) => ({ text: match[0], from: match[1] ?? "" }));
    for (const { text, from } of imports) {
      if (/^@\/(domain|state)\//.test(from)) {
        expect(text).toMatch(/^import\s+type\b/);
      }
      expect(from).not.toMatch(/^@\/data\b|zustand|expo-sqlite|drizzle/);
    }
  });

  it("RF-098 RF-100: no file under src/ or tests/ imports RED from warning-colors, the name of a player in red is never red", () => {
    const importsRed =
      /import\s*(?:type\s*)?\{[^}]*\bRED\b[^}]*\}\s*from\s*["']@\/ui\/theme\/warning-colors["']/;
    const files = [...sourcesUnder("src"), ...sourcesUnder("tests")];
    expect(files.length).toBeGreaterThan(100);
    const offenders = files.filter((file) =>
      importsRed.test(readFileSync(join(ROOT, file), "utf8")),
    );
    expect(offenders).toEqual([]);
  });
});
