/// <reference types="node" />
// T016 of spec 002 (RF-105): what the source of the hint may say, read as text. It is a piece of
// the interface: it imports no function of the domain and no data layer, says its text only
// through es.json, takes its colours from grid-colors.ts, reads aloud with
// `AccessibilityInfo.announceForAccessibility` (review P-06) and never uses `accessibilityLiveRegion`
// (it would make TalkBack read the hint twice).
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = () => readFileSync(join(__dirname, "lock-hint.tsx"), "utf8");

describe("lock hint, source", () => {
  it("RF-105: it imports no function from src/domain (types only) and no data layer", () => {
    const source = read();
    const imports = [
      ...source.matchAll(/import\s+(?:[^;"']*?\s+from\s+)?["']([^"']+)["']/g),
    ].map((match) => ({ text: match[0], from: match[1] ?? "" }));
    expect(imports.length).toBeGreaterThan(0);
    for (const { text, from } of imports) {
      if (/^@\/domain\//.test(from)) expect(text).toMatch(/^import\s+type\b/);
      expect(from).not.toMatch(/^@\/data\b|expo-sqlite|drizzle/);
    }
  });

  it("RF-105: its text comes from the grid.lockedHint key, with no Spanish text in the file", () => {
    const source = read();
    expect(source).toContain("grid.lockedHint");
    expect(source).not.toMatch(/Pantalla|Mantén|pulsado|Desbloquear/);
  });

  it("RF-105: it reads the hint aloud with announceForAccessibility and never uses accessibilityLiveRegion", () => {
    const source = read();
    expect(source).toContain("announceForAccessibility");
    expect(source).not.toMatch(/accessibilityLiveRegion|aria-live/);
  });

  it("RF-105: it hides itself with one setTimeout of 3,000 ms and its colours are the constants of grid-colors.ts", () => {
    const source = read();
    expect(source).toMatch(/setTimeout/);
    expect(source).toMatch(/3000|3_000/);
    expect(source).toContain("HINT_BACKGROUND");
    expect(source).toContain("HINT_TEXT");
    expect(source).toMatch(/pointerEvents/);
    expect(source).toMatch(/["']none["']/);
    expect(source).not.toMatch(/#[0-9a-fA-F]{6}\b/);
  });
});
