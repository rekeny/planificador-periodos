// T005 of spec 002 (RF-096, RF-099, RF-100): the neutral colours of the grid and of the lock, and the
// WCAG 2.x contrast of every pair the plan lists ("Colours"). The relative-luminance computation
// lives here, in the test, so a changed constant changes the ratio and fails its row.
// T022 (2026-12-05, RF-099): the light red cell has no border of its own, so the contrast rows of a
// border are gone; the figures of the fill alone are pinned as accepted values, not as thresholds.
import * as grid from "@/ui/theme/grid-colors";
import {
  GRID_LINE,
  GRID_TEXT,
  HEADER_ROW,
  HINT_BACKGROUND,
  HINT_TEXT,
  LOCKED_TEXT,
  ROW_BASE,
  ROW_SHADE,
  UNLOCK_PROGRESS,
  UNLOCK_TRACK,
} from "@/ui/theme/grid-colors";
import { LIGHT_RED, RED_ROW, WARNING_BANNER } from "@/ui/theme/warning-colors";

type Rgb = [number, number, number];

function channels(colour: string): Rgb {
  const n = parseInt(colour.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const linear = (value: number): number => {
  const s = value / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};

/** Relative luminance of WCAG 2.x. */
function luminance(colour: string): number {
  const [r, g, b] = channels(colour).map(linear) as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

const meets = (a: string, b: string, minimum: number): boolean =>
  ratio(a, b) >= minimum;

/** A neutral colour is a grey: its red channel is never above its green or its blue one. */
function isNeutral(colour: string): boolean {
  const [r, g, b] = channels(colour);
  return r <= g && r <= b;
}

// Colours that the plan lists but that are not constants: the text of «Desbloquear» (the same blue
// as UNLOCK_PROGRESS) and of «Limpiar cuadrícula», which the match details already draw.
const BLUE = "#1d4ed8";
const CLEAR_TEXT = "#b00020";
const DETAILS_BACKGROUND = "#f2f2f2";
const WHITE = "#ffffff";

const NEUTRALS = {
  GRID_TEXT,
  ROW_BASE,
  ROW_SHADE,
  HEADER_ROW,
  GRID_LINE,
  HINT_BACKGROUND,
  HINT_TEXT,
  UNLOCK_TRACK,
  UNLOCK_PROGRESS,
  LOCKED_TEXT,
};
const WARNINGS = { RED_ROW, LIGHT_RED, WARNING_BANNER };

describe("grid colours, the values of the plan", () => {
  it.each(Object.entries(NEUTRALS))(
    "RF-096 RF-100: %s is a lower-case #rrggbb colour",
    (_name, colour) => {
      expect(colour).toMatch(/^#[0-9a-f]{6}$/);
    },
  );

  it("RF-096: every export of grid-colors.ts is a #rrggbb string (no #fff, no rgb())", () => {
    const exported = Object.entries(grid);
    expect(exported.map(([name]) => name).sort()).toEqual(
      Object.keys(NEUTRALS).sort(),
    );
    for (const [, colour] of exported) {
      expect(colour).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it.each([
    ["GRID_TEXT", GRID_TEXT, "#111827"],
    ["ROW_BASE", ROW_BASE, "#ffffff"],
    ["ROW_SHADE", ROW_SHADE, "#f3f4f6"],
    ["HEADER_ROW", HEADER_ROW, "#e5e7eb"],
    ["GRID_LINE", GRID_LINE, "#9ca3af"],
    ["HINT_BACKGROUND", HINT_BACKGROUND, "#111827"],
    ["HINT_TEXT", HINT_TEXT, "#ffffff"],
    ["UNLOCK_PROGRESS", UNLOCK_PROGRESS, "#1d4ed8"],
    ["UNLOCK_TRACK", UNLOCK_TRACK, "#e5e7eb"],
    ["LOCKED_TEXT", LOCKED_TEXT, "#9ca3af"],
  ])(
    "RF-096 RF-100: %s is the colour of plan.md, «Colours»",
    (_name, colour, expected) => {
      expect(colour).toBe(expected);
    },
  );
});

describe("WCAG contrast of the colours of the grid", () => {
  it.each([
    ["GRID_TEXT on ROW_BASE", GRID_TEXT, ROW_BASE, 17.74],
    ["GRID_TEXT on ROW_SHADE", GRID_TEXT, ROW_SHADE, 16.12],
    ["GRID_TEXT on HEADER_ROW", GRID_TEXT, HEADER_ROW, 14.33],
    ["GRID_TEXT on RED_ROW", GRID_TEXT, RED_ROW, 9.35],
    ["GRID_TEXT on LIGHT_RED", GRID_TEXT, LIGHT_RED, 14.52],
    ["HINT_TEXT on HINT_BACKGROUND", HINT_TEXT, HINT_BACKGROUND, 17.74],
    ["Desbloquear blue on white", BLUE, WHITE, 6.7],
    ["Limpiar cuadrícula on white", CLEAR_TEXT, WHITE, 7.33],
    [
      "Limpiar cuadrícula on the details grey",
      CLEAR_TEXT,
      DETAILS_BACKGROUND,
      6.54,
    ],
  ])(
    "RF-100: %s is %s:1 and reaches the 4.5:1 of text (marks need 3:1)",
    (_name, foreground, background, expected) => {
      expect(Math.abs(ratio(foreground, background) - expected)).toBeLessThan(
        0.01,
      );
      expect(meets(foreground, background, 4.5)).toBe(true);
    },
  );

  it("RF-100: the bar that fills under Desbloquear on its track is 5.41:1, over the 3:1 of non-text", () => {
    expect(Math.abs(ratio(UNLOCK_PROGRESS, UNLOCK_TRACK) - 5.41)).toBeLessThan(
      0.01,
    );
    expect(meets(UNLOCK_PROGRESS, UNLOCK_TRACK, 3)).toBe(true);
  });

  // Accepted, not required: the light red cell is told apart by its fill alone (RF-099, decided by Fernando
  // on 2026-12-05), so these ratios are below the 3:1 of non-text and only pin what was accepted.
  it.each([
    ["LIGHT_RED against RED_ROW", LIGHT_RED, RED_ROW, 1.55],
    ["LIGHT_RED against ROW_BASE", LIGHT_RED, ROW_BASE, 1.22],
    ["LIGHT_RED against ROW_SHADE", LIGHT_RED, ROW_SHADE, 1.11],
    ["GRID_LINE on LIGHT_RED", GRID_LINE, LIGHT_RED, 2.08],
  ])(
    "RF-099: %s is the accepted value %s:1 (an accepted figure, not a threshold) and above 1, so the two colours differ",
    (_name, a, b, expected) => {
      expect(Math.abs(ratio(a, b) - expected)).toBeLessThan(0.01);
      expect(ratio(a, b)).toBeGreaterThan(1);
    },
  );
});

describe("the contrast helper", () => {
  it("RF-100: the lowest required pair, the unlock bar on its track (5.41 against 3), passes", () => {
    expect(ratio(UNLOCK_PROGRESS, UNLOCK_TRACK)).toBeGreaterThanOrEqual(3);
    expect(meets(UNLOCK_PROGRESS, UNLOCK_TRACK, 3)).toBe(true);
  });

  it("RF-100: a pair just under 4.5 fails the text check, and one just over 3 passes the non-text check", () => {
    // #777777 on white is 4.48, #767676 is 4.54; #959595 is 2.995 and #949494 is 3.03.
    expect(meets("#777777", WHITE, 4.5)).toBe(false);
    expect(meets("#767676", WHITE, 4.5)).toBe(true);
    expect(meets("#959595", WHITE, 3)).toBe(false);
    expect(meets("#949494", WHITE, 3)).toBe(true);
  });

  it("RF-100: black on white is 21:1, a colour on itself is 1:1, and the order of the pair does not matter", () => {
    expect(ratio("#000000", WHITE)).toBeCloseTo(21, 5);
    expect(ratio(WHITE, WHITE)).toBeCloseTo(1, 5);
    expect(ratio(GRID_TEXT, RED_ROW)).toBe(ratio(RED_ROW, GRID_TEXT));
  });

  it.each([
    [GRID_TEXT, ROW_SHADE],
    [GRID_TEXT, RED_ROW],
    [HINT_TEXT, HINT_BACKGROUND],
  ])(
    "RF-100: upper-case hex gives the same ratio as lower-case (%s on %s)",
    (a, b) => {
      expect(ratio(a.toUpperCase(), b)).toBeCloseTo(ratio(a, b), 10);
      expect(ratio(a, b.toUpperCase())).toBeCloseTo(ratio(a, b), 10);
    },
  );
});

describe("no warning colour in the neutral ones", () => {
  it.each(Object.entries(NEUTRALS))(
    "RF-096: %s has no red channel above its green or its blue one",
    (_name, colour) => {
      expect(isNeutral(colour)).toBe(true);
    },
  );

  it.each(Object.entries(NEUTRALS))(
    "RF-096: %s is not a warning colour",
    (_name, colour) => {
      const warnings = Object.values(WARNINGS).map((c) => c.toLowerCase());
      expect(warnings).not.toContain(colour.toLowerCase());
    },
  );

  it("RF-096: the check does reject a made-up neutral whose red channel is raised", () => {
    expect(isNeutral("#9ca3af")).toBe(true);
    expect(isNeutral("#efa3af")).toBe(false);
  });
});

describe("the three reds", () => {
  it("RF-099: the row in red, the light red cell and the warning banner are three different colours", () => {
    const reds = [RED_ROW, LIGHT_RED, WARNING_BANNER].map((c) =>
      c.toLowerCase(),
    );
    expect(new Set(reds).size).toBe(3);
  });

  it("RF-099: the light red cell is lighter than the row in red and than the warning banner, so the fill alone is the palest of the three", () => {
    expect(luminance(LIGHT_RED)).toBeGreaterThan(luminance(RED_ROW));
    expect(luminance(LIGHT_RED)).toBeGreaterThan(luminance(WARNING_BANNER));
  });
});
