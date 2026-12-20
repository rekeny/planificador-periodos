// T009: how much `qrModules` holds, and at which level (RF-116, E-093). The expected figures come from
// ISO/IEC 18004 (the table in tests/support/qr-reading.ts, checked against the tables of jsQR's
// decoder: all 40 capacities at level M, and 1,663 at level Q and 2,953 at level L for version 40) or
// from `Buffer`, never from `qrModules` itself. `@/ui/qr-matrix` does not exist yet (missing module).
import { array, assert, constantFrom, integer, property } from "fast-check";

import { fitsInOneQrCode } from "@/domain/qr-capacity";
import { qrModules } from "@/ui/qr-matrix";
import {
  M_CAPACITY_BYTES,
  Q_VERSION_40_CAPACITY_BYTES,
  formatInfoOf,
  readModules,
  sideOfVersion,
  smallestVersionAtM,
  textOfBytes,
  type Modules,
} from "../../tests/support/qr-reading";
import {
  handBuiltText,
  teamOfBytes,
} from "../../tests/support/team-code-fixtures";

/** A code is a big job: on a loaded machine one version 40 code and its reading take seconds. */
const SLOW = 60_000;

function drawn(text: string): Modules {
  const modules = qrModules(text);
  if (modules === null) throw new Error(`not drawn: ${text.length} characters`);
  return modules;
}

describe("qrModules: the capacity", () => {
  it.each([
    ["ASCII letters", ["a"]],
    ["two-byte letters", ["ñ"]],
    ["a mix of one, two, three and four bytes", ["a", "ñ", "€", "😀"]],
  ])(
    "RF-116 E-093: a text of 2,331 bytes of %s is drawn",
    (_, letters) => {
      const text = textOfBytes(2331, [...letters]);
      expect(Buffer.byteLength(text)).toBe(2331);
      expect(drawn(text)).toHaveLength(sideOfVersion(40));
    },
    SLOW,
  );

  it.each([
    ["ASCII letters", ["a"]],
    ["two-byte letters", ["ñ"]],
    ["a mix of one, two, three and four bytes", ["a", "ñ", "€", "😀"]],
  ])(
    "RF-116 E-093: a text of 2,332 bytes of %s is not drawn: null",
    (_, letters) => {
      const text = textOfBytes(2332, [...letters]);
      expect(Buffer.byteLength(text)).toBe(2332);
      expect(qrModules(text)).toBeNull();
    },
  );

  it(
    "RF-116 E-093: the team texts of 2,331 and 2,332 bytes of the fixtures are drawn and refused",
    () => {
      const fits = handBuiltText(teamOfBytes(2331));
      const over = handBuiltText(teamOfBytes(2332));
      expect([Buffer.byteLength(fits), Buffer.byteLength(over)]).toEqual([
        2331, 2332,
      ]);
      expect(qrModules(fits)).not.toBeNull();
      expect(qrModules(over)).toBeNull();
    },
    SLOW,
  );

  it("RF-116 E-093: the size is counted in bytes, not characters: 2,331 letters of two bytes and 1,166 emoji are refused", () => {
    expect(qrModules("ñ".repeat(2331))).toBeNull();
    expect(qrModules("😀".repeat(1166))).toBeNull();
  });

  it(
    "RF-116 E-093: for generated texts of 2,300 to 2,360 bytes, the library draws exactly when the domain says it fits",
    () => {
      const letter = constantFrom("a", "ñ", "€", "😀", "¿");
      assert(
        property(
          integer({ min: 2300, max: 2360 }),
          array(letter, { minLength: 1, maxLength: 8 }),
          (bytes, letters) => {
            const text = textOfBytes(bytes, letters);
            expect(Buffer.byteLength(text)).toBe(bytes);
            const fits = bytes <= 2331;
            expect(qrModules(text) !== null).toBe(fits);
            expect(fitsInOneQrCode(text)).toBe(fits);
          },
        ),
        { numRuns: 25 },
      );
    },
    SLOW,
  );

  it.each(M_CAPACITY_BYTES.map((capacity, i) => [i + 1, capacity] as const))(
    "RF-116: version %i holds %i bytes and the next byte makes the code one version bigger (or is refused at 40)",
    (version, capacity) => {
      expect(qrModules("a".repeat(capacity))).toHaveLength(
        sideOfVersion(version),
      );
      const over = qrModules("a".repeat(capacity + 1));
      if (version === 40) expect(over).toBeNull();
      else expect(over).toHaveLength(sideOfVersion(version + 1));
    },
    SLOW,
  );

  it("RF-116: the smallest version of a text is that of its bytes, not its characters", () => {
    expect(smallestVersionAtM(14)).toBe(1);
    expect(smallestVersionAtM(15)).toBe(2);
    const text = "ñ".repeat(7);
    expect(Buffer.byteLength(text)).toBe(14);
    expect(drawn(text)).toHaveLength(21);
    expect(drawn("ñ".repeat(8))).toHaveLength(25);
    expect(drawn("😀😀😀")).toHaveLength(21);
    expect(drawn("😀😀😀a😀")).toHaveLength(25);
  });
});

describe("qrModules: level M and not Q", () => {
  it("RF-116: 14 bytes draw 21 × 21 (version 1) and 15 bytes draw 25 × 25 (version 2)", () => {
    expect(drawn("a".repeat(14))).toHaveLength(21);
    expect(drawn("a".repeat(15))).toHaveLength(25);
  });

  it(
    "RF-116: a text of 1,664 bytes, one over level Q's 1,663 at version 40, is drawn at level M and read back",
    () => {
      expect(Q_VERSION_40_CAPACITY_BYTES + 1).toBe(1664);
      const text = "a".repeat(1664);
      const modules = drawn(text);
      expect(modules).toHaveLength(
        sideOfVersion(smallestVersionAtM(1664) ?? 0),
      );
      expect(readModules(modules)?.bytes).toEqual([...Buffer.from(text)]);
    },
    SLOW,
  );

  it.each([
    ["a usual size", "a".repeat(100)],
    ["version 1", "a".repeat(14)],
    ["Q's limit", "a".repeat(1663)],
    ["one over Q's limit", "a".repeat(1664)],
    ["a team of 2,030 bytes", "ñ".repeat(1015)],
    ["version 40", "a".repeat(2331)],
  ])(
    "RF-116: the format bits of a code drawn for %s say level M, are a valid BCH word and agree in both copies",
    (_, text) => {
      const info = formatInfoOf(drawn(text));
      expect(info).toMatchObject({
        level: "M",
        valid: true,
        copiesAgree: true,
      });
    },
    SLOW,
  );

  it.each([
    ["L", "111011111000100"],
    ["M", "101010000010010"],
    ["Q", "011010101011111"],
    ["H", "001011010001001"],
  ])(
    "RF-116: the helper reads level %s and mask 0 from the 15 format bits of the standard (%s)",
    (level, word) => {
      // ISO/IEC 18004, table C.1, written by hand along row 8 and column 8 (first copy) and split
      // between the bottom-left and top-right finders (second copy), most significant bit first.
      const n = 21;
      const modules = Array.from({ length: n }, () =>
        Array<boolean>(n).fill(false),
      );
      const set = (row: number, column: number, bit: string): void => {
        (modules[row] as boolean[])[column] = bit === "1";
      };
      [0, 1, 2, 3, 4, 5, 7, 8].forEach((c, i) => set(8, c, word.charAt(i)));
      [7, 5, 4, 3, 2, 1, 0].forEach((r, i) => set(r, 8, word.charAt(8 + i)));
      [1, 2, 3, 4, 5, 6, 7].forEach((offset, i) =>
        set(n - offset, 8, word.charAt(i)),
      );
      [8, 7, 6, 5, 4, 3, 2, 1].forEach((offset, i) =>
        set(8, n - offset, word.charAt(7 + i)),
      );
      expect(formatInfoOf(modules)).toEqual({
        level,
        mask: 0,
        valid: true,
        copiesAgree: true,
      });
    },
  );
});
