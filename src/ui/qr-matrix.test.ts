// T009: the shape of the modules of a team's QR code (RF-113). `qrModules(text)` is the square of
// dark and light modules at level M and the smallest version that holds the text as UTF-8. The
// capacity and the level are in qr-matrix.capacity.test.ts. `@/ui/qr-matrix` does not exist yet
// (missing module).
import { qrModules } from "@/ui/qr-matrix";
import type { Modules } from "../../tests/support/qr-reading";

function drawn(text: string): Modules {
  const modules = qrModules(text);
  if (modules === null) throw new Error(`not drawn: ${text.length} characters`);
  return modules;
}

const FINDER = [
  "#######",
  "#.....#",
  "#.###.#",
  "#.###.#",
  "#.###.#",
  "#.....#",
  "#######",
];

/** The 7 × 7 square whose top-left module is (row, column), as `#` and `.`. */
const squareAt = (modules: Modules, row: number, column: number): string[] =>
  FINDER.map((_, r) =>
    FINDER.map((__, c) => (modules[row + r]?.[column + c] ? "#" : ".")).join(
      "",
    ),
  );

describe("qrModules: the shape of a code", () => {
  it("RF-113: «Alevín A» is a square of 21 modules, version 1, of booleans only", () => {
    const modules = drawn("Alevín A");
    expect(modules).toHaveLength(21);
    for (const row of modules) {
      expect(row).toHaveLength(21);
      expect(row.every((module) => typeof module === "boolean")).toBe(true);
    }
  });

  it.each([
    ["the top left", 0, 0],
    ["the top right", 0, 21 - 7],
    ["the bottom left", 21 - 7, 0],
  ])(
    "RF-113: the %s corner is the standard 7 × 7 finder pattern",
    (_, r, c) => {
      expect(squareAt(drawn("Alevín A"), r, c)).toEqual(FINDER);
    },
  );

  it("RF-113: a light separator surrounds each finder pattern, the timing pattern alternates and the dark module is dark", () => {
    const m = drawn("Alevín A");
    const n = m.length;
    const range = (from: number, to: number): number[] =>
      Array.from({ length: to - from }, (_, i) => from + i);
    const light = (cells: [number, number][]): boolean[] =>
      cells.map(([row, column]) => m[row]?.[column] ?? true);
    const row = (r: number, from: number, to: number): [number, number][] =>
      range(from, to).map((c) => [r, c]);
    const column = (c: number, from: number, to: number): [number, number][] =>
      range(from, to).map((r) => [r, c]);
    const separators = [
      ...row(7, 0, 8),
      ...column(7, 0, 8),
      ...row(7, n - 8, n),
      ...column(n - 8, 0, 8),
      ...row(n - 8, 0, 8),
      ...column(7, n - 8, n),
    ];
    expect(light(separators).every((module) => module === false)).toBe(true);
    for (let i = 8; i < n - 8; i++) {
      expect(m[6]?.[i]).toBe(i % 2 === 0);
      expect(m[i]?.[6]).toBe(i % 2 === 0);
    }
    expect(m[n - 8]?.[8]).toBe(true);
  });

  it.each([
    ["a text of one byte", "a", 21],
    ["«Alevín A» (9 bytes)", "Alevín A", 21],
    ["15 bytes", "a".repeat(15), 25],
    ["the empty text", "", 21],
  ])(
    "RF-113: %s draws a square of side 17 + 4 × version, and at least 21",
    (_, text, side) => {
      const modules = drawn(text);
      expect(modules).toHaveLength(side);
      expect(modules.every((row) => row.length === side)).toBe(true);
    },
  );
});

describe("qrModules: a new matrix each time", () => {
  it("RF-113: two calls with the same text give equal matrices that share nothing", () => {
    const first = drawn("Alevín A");
    const second = drawn("Alevín A");
    expect(second).toEqual(first);
    expect(second).not.toBe(first);
    expect(second[0]).not.toBe(first[0]);
    const original = first.map((row) => [...row]);
    const row = first[0] as boolean[];
    row[0] = !row[0];
    expect(second).toEqual(original);
    expect(drawn("Alevín A")).toEqual(original);
  });

  it("RF-113: another text gives another matrix, and the call does not depend on the one before", () => {
    const a = drawn("Alevín A");
    const b = drawn("Alevín B");
    expect(b).not.toEqual(a);
    expect(drawn("Alevín A")).toEqual(a);
  });
});
