// T059: the minimal colour file (docs/architecture.md, "Visual design"). It exports the colours
// the warnings use, as `#rrggbb` strings: LIGHT_RED for the cells that should not be marked
// (RF-062).
// T005 of spec 002 adds RED_ROW (the whole row of a player in red, RF-098), LIGHT_RED_BORDER (the
// mandatory 2-point border of a light red cell, RF-099) and WARNING_BANNER (the general warning,
// unchanged). T006 removes RED, the old colour of the name of a player in red (RF-063, RF-064), with
// its last user: the row is RED_ROW now and the name is never red (RF-100). T022 (2026-12-05) removes
// LIGHT_RED_BORDER: the light red cell has no border of its own and its fill alone marks it (RF-099).
import * as warning from "@/ui/theme/warning-colors";
import { LIGHT_RED, RED_ROW, WARNING_BANNER } from "@/ui/theme/warning-colors";

const HEX = /^#[0-9a-f]{6}$/i;

function channels(colour: string): [number, number, number] {
  const n = parseInt(colour.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const brightness = (colour: string) => {
  const [r, g, b] = channels(colour);
  return r + g + b;
};

describe("warning colours", () => {
  it.each([
    ["light red", LIGHT_RED],
    ["row in red", RED_ROW],
    ["warning banner", WARNING_BANNER],
  ])(
    "RF-062 RF-098 RF-099: the %s is a #rrggbb colour whose red channel is the strongest",
    (_name, colour) => {
      expect(colour).toMatch(HEX);
      const [r, g, b] = channels(colour);
      expect(r).toBeGreaterThan(g);
      expect(r).toBeGreaterThan(b);
    },
  );

  it("RF-096: every export of warning-colors.ts is a #rrggbb string (no #fff, no rgb())", () => {
    expect(Object.keys(warning).sort()).toEqual(
      ["LIGHT_RED", "RED_ROW", "WARNING_BANNER"].sort(),
    );
    for (const colour of Object.values(warning)) {
      expect(colour).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it.each([
    ["RED_ROW", RED_ROW, "#fca5a5"],
    ["LIGHT_RED", LIGHT_RED, "#fee2e2"],
    ["WARNING_BANNER", WARNING_BANNER, "#fecaca"],
  ])(
    "RF-098 RF-099: %s is the colour of plan.md, «Colours»",
    (_name, colour, expected) => {
      expect(colour).toBe(expected);
    },
  );

  it("RF-062 RF-098 RF-099: the light red is a different, lighter colour than the row in red, so the warnings are told apart", () => {
    expect(RED_ROW).toMatch(HEX);
    expect(LIGHT_RED.toLowerCase()).not.toBe(RED_ROW.toLowerCase());
    expect(brightness(LIGHT_RED)).toBeGreaterThan(brightness(RED_ROW));
  });

  it("RF-098 RF-099: the row in red, the light red cell and the warning banner are three different colours", () => {
    const fills = [RED_ROW, LIGHT_RED, WARNING_BANNER].map((c) =>
      String(c).toLowerCase(),
    );
    expect(new Set(fills).size).toBe(3);
  });

  it("RF-098 RF-100: RED, the old colour of the name of a player in red, is gone: the row is RED_ROW and the name is never red", () => {
    expect(warning).not.toHaveProperty("RED");
  });

  it("RF-099: LIGHT_RED_BORDER, the border of a light red cell, is gone: the fill alone marks the cell", () => {
    expect(warning).not.toHaveProperty("LIGHT_RED_BORDER");
  });
});
