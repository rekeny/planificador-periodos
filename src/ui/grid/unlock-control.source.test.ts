/// <reference types="node" />
// T013 of spec 002 (RF-106, RF-107): what the source of the «Desbloquear» control may say, read as
// text. It is a piece of the interface: it imports no function of the domain and no data layer, it
// says its texts only through es.json (no Spanish text in the file) and its time is the one of
// `Animated.timing` with the JS driver, so no native module and no extra timer.
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = () => readFileSync(join(__dirname, "unlock-control.tsx"), "utf8");

describe("unlock control, source", () => {
  it("RF-106: it imports no function from src/domain (types only) and no data layer", () => {
    const source = read();
    const imports = [
      ...source.matchAll(/import\s+(?:[^;"']*?\s+from\s+)?["']([^"']+)["']/g),
    ].map((match) => ({ text: match[0], from: match[1] ?? "" }));
    expect(imports.length).toBeGreaterThan(0);
    for (const { text, from } of imports) {
      if (/^@\/domain\//.test(from)) expect(text).toMatch(/^import\s+type\b/);
      expect(from).not.toMatch(/^@\/data\b|expo-sqlite|drizzle|haptics/);
    }
  });

  it("RF-106 RF-107: its texts come from the grid.unlock and grid.unlockHint keys, with no Spanish text in the file", () => {
    const source = read();
    expect(source).toContain("grid.unlock");
    expect(source).toContain("grid.unlockHint");
    expect(source).not.toMatch(/Desbloquear|Mantén|pulsado/);
  });

  it("RF-106: the progress is Animated.timing of 2,000 ms with the JS driver and its colours are the constants of grid-colors.ts", () => {
    const source = read();
    expect(source).toMatch(/Animated\.timing/);
    expect(source).toMatch(/duration:\s*2000|duration:\s*2_000/);
    expect(source).toMatch(/useNativeDriver:\s*false/);
    expect(source).toContain("UNLOCK_PROGRESS");
    expect(source).toContain("UNLOCK_TRACK");
    expect(source).not.toMatch(/#[0-9a-fA-F]{6}\b/);
  });
});
