// T009: `qrPath(modules, quietZone)`, the one SVG path that draws every dark module of a code, shifted
// by the quiet zone (RF-113). The tests do not look at how the path is written: they paint it the way
// an SVG renderer does (tests/support/path-modules.ts) and compare the cells it paints with the
// modules. `@/ui/qr-matrix` does not exist yet (missing module).
import { array, assert, boolean, integer, property } from "fast-check";

import { qrModules, qrPath } from "@/ui/qr-matrix";
import {
  paintedModules,
  withQuietZone,
} from "../../tests/support/path-modules";
import type { Modules } from "../../tests/support/qr-reading";

/** 1,000 matrices of up to 40 × 40 take seconds; a loaded machine, more. */
const SLOW = 60_000;

/** Matrices written as rows of `#` and `.`, so a test can see what it draws. */
const matrix = (...rows: string[]): Modules =>
  rows.map((row) => [...row].map((cell) => cell === "#"));

/** What `qrPath(modules, quietZone)` paints on a canvas with `extra` more cells all round. */
function painted(modules: Modules, quietZone: number, extra = 3): boolean[][] {
  const path = qrPath(modules, quietZone);
  return paintedModules(path, modules.length + 2 * quietZone, extra);
}

/** What it should paint: the modules inside their quiet zone, inside the extra cells. */
const expected = (modules: Modules, quietZone: number, extra = 3) =>
  withQuietZone(modules, quietZone + extra);

describe("qrPath: the quiet zone", () => {
  it.each([0, 1, 4, 8])(
    "RF-113: the modules of a real code are painted shifted by %i and nothing is painted before or after them",
    (quietZone) => {
      const modules = qrModules("Alevín A");
      if (modules === null) throw new Error("not drawn");
      expect(painted(modules, quietZone)).toEqual(expected(modules, quietZone));
    },
  );

  it("RF-113: qrPath(modules, 4) paints no cell before 4 and none from n + 4 on, and the first finder corner at 4, 4", () => {
    const modules = qrModules("Alevín A");
    if (modules === null) throw new Error("not drawn");
    const n = modules.length;
    const cells = painted(modules, 4, 3);
    const at = (row: number, column: number) => cells[row + 3]?.[column + 3];
    expect(at(4, 4)).toBe(true);
    for (let i = -3; i < n + 8 + 3; i++) {
      for (const edge of [0, 1, 2, 3, n + 4, n + 5, n + 6, n + 7]) {
        expect(at(edge, i)).toBe(false);
        expect(at(i, edge)).toBe(false);
      }
    }
  });

  it("RF-113: qrPath(modules, 0) starts at 0: the finder corner, the first module, is painted at 0, 0", () => {
    const modules = qrModules("Alevín A");
    if (modules === null) throw new Error("not drawn");
    const cells = painted(modules, 0, 2);
    expect(cells[2]?.[2]).toBe(true);
    expect(cells[1]).not.toContain(true);
    expect(cells.map((row) => row[1])).not.toContain(true);
  });

  it.each([
    ["one module at the top right", matrix("..#", "...", "...")],
    ["one module at the bottom left", matrix("...", "...", "#..")],
    ["an L", matrix("#..", "#..", "###")],
    ["a column of two at the right", matrix("..#", "..#", "...")],
  ])(
    "RF-113: %s is painted at its own row and column, not transposed or mirrored, with any quiet zone",
    (_, modules) => {
      for (const quietZone of [0, 4]) {
        expect(painted(modules, quietZone)).toEqual(
          expected(modules, quietZone),
        );
      }
    },
  );

  it("RF-113: no number of the path is NaN, undefined or infinite", () => {
    const modules = qrModules("Alevín A");
    if (modules === null) throw new Error("not drawn");
    for (const quietZone of [0, 4]) {
      expect(qrPath(modules, quietZone)).not.toMatch(/NaN|undefined|Infinity/);
    }
  });
});

describe("qrPath: degenerate matrices", () => {
  it.each([0, 4])(
    "RF-113: a 1 × 1 dark module is rebuilt exactly with a quiet zone of %i",
    (quietZone) => {
      const modules = matrix("#");
      expect(painted(modules, quietZone)).toEqual(expected(modules, quietZone));
      expect(painted(modules, quietZone).flat().filter(Boolean)).toHaveLength(
        1,
      );
    },
  );

  it.each([0, 4])(
    "RF-113: an all-light matrix gives an empty path, paints nothing and has no NaN (quiet zone %i)",
    (quietZone) => {
      const modules = matrix("...", "...", "...");
      const path = qrPath(modules, quietZone);
      expect(path).toBe("");
      expect(painted(modules, quietZone).flat()).not.toContain(true);
    },
  );

  it("RF-113: an empty matrix and a 1 × 1 light module give an empty path", () => {
    expect(qrPath([], 4)).toBe("");
    expect(qrPath(matrix("."), 4)).toBe("");
  });

  it.each([0, 4])(
    "RF-113: an all-dark 5 × 5 is rebuilt exactly with a quiet zone of %i",
    (quietZone) => {
      const modules = matrix("#####", "#####", "#####", "#####", "#####");
      const cells = painted(modules, quietZone);
      expect(cells).toEqual(expected(modules, quietZone));
      expect(cells.flat().filter(Boolean)).toHaveLength(25);
    },
  );

  it("RF-113: a checkerboard, where no two dark modules touch, is rebuilt exactly", () => {
    const modules = Array.from({ length: 7 }, (_, r) =>
      Array.from({ length: 7 }, (_, c) => (r + c) % 2 === 0),
    );
    expect(painted(modules, 4)).toEqual(expected(modules, 4));
  });

  it("RF-113: rows that are dark from end to end and a full column are rebuilt exactly", () => {
    const modules = matrix(
      "######",
      "......",
      "######",
      "#.....",
      "#.....",
      "#.....",
    );
    expect(painted(modules, 2)).toEqual(expected(modules, 2));
  });
});

describe("qrPath: a property", () => {
  const squareMatrix = integer({ min: 1, max: 40 }).chain((n) =>
    array(array(boolean(), { minLength: n, maxLength: n }), {
      minLength: n,
      maxLength: n,
    }),
  );

  it(
    "RF-113: for any square matrix up to 40 × 40 and a quiet zone of 0 to 8, the path paints exactly the dark modules and nothing else",
    () => {
      assert(
        property(squareMatrix, integer({ min: 0, max: 8 }), (modules, q) => {
          const path = qrPath(modules, q);
          expect(path).not.toMatch(/NaN|undefined|Infinity/);
          expect(painted(modules, q, 2)).toEqual(expected(modules, q, 2));
        }),
      );
    },
    SLOW,
  );
});
