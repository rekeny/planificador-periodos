/// <reference types="node" />
// Reads back, with an independent decoder, the QR codes that `qrModules` draws (T009). It holds no
// test calls. Nothing here uses `qrModules`, `qrPath` or `qrcode-generator`: the modules come in as
// plain booleans, and every expected figure (the capacity of each version, the format bits) is
// written from ISO/IEC 18004, so a mistake of the encoder cannot hide in the oracle.
import jsQR from "jsqr";

/** Rows of modules, `true` for a dark one (the shape of `QrModules`). */
export type Modules = readonly (readonly boolean[])[];

export interface CodeRead {
  /** The text jsQR decoded. */
  text: string;
  /** The bytes of the data segment, as jsQR read them from the modules. */
  bytes: number[];
  /** The version jsQR read from the modules. */
  version: number;
  /** Modules per side, as drawn. */
  side: number;
}

/** Modules per side of a version: 17 + 4 × version (21 for version 1, 177 for version 40). */
export const sideOfVersion = (version: number): number => 17 + 4 * version;

/**
 * Bytes that a QR code of each version holds in byte mode at error correction level M (ISO/IEC
 * 18004, table 7), version 1 first. Version 1 holds 14 and version 40 holds 2,331.
 */
export const M_CAPACITY_BYTES: readonly number[] = [
  14, 26, 42, 62, 84, 106, 122, 152, 180, 213, 251, 287, 331, 362, 412, 450,
  504, 560, 624, 666, 711, 779, 857, 911, 997, 1059, 1125, 1190, 1264, 1370,
  1452, 1538, 1628, 1722, 1809, 1911, 1989, 2099, 2213, 2331,
];

/** Byte-mode capacity of version 40 at level Q (ISO/IEC 18004), one level above M. */
export const Q_VERSION_40_CAPACITY_BYTES = 1663;

/** The smallest version that holds `bytes` bytes at level M, or null when no version does. */
export function smallestVersionAtM(bytes: number): number | null {
  const index = M_CAPACITY_BYTES.findIndex((capacity) => capacity >= bytes);
  return index === -1 ? null : index + 1;
}

const PIXELS_PER_MODULE = 4;
const QUIET_ZONE = 4;

/** The modules as a black and white RGBA image with a quiet zone, the way a camera would see it. */
export function modulesToImage(modules: Modules): {
  data: Uint8ClampedArray;
  width: number;
  height: number;
} {
  const modulesPerSide = modules.length + 2 * QUIET_ZONE;
  const width = modulesPerSide * PIXELS_PER_MODULE;
  const data = new Uint8ClampedArray(width * width * 4).fill(255);
  modules.forEach((row, r) =>
    row.forEach((dark, c) => {
      if (!dark) return;
      for (let y = 0; y < PIXELS_PER_MODULE; y++) {
        for (let x = 0; x < PIXELS_PER_MODULE; x++) {
          const pixelY = (r + QUIET_ZONE) * PIXELS_PER_MODULE + y;
          const pixelX = (c + QUIET_ZONE) * PIXELS_PER_MODULE + x;
          const at = (pixelY * width + pixelX) * 4;
          data[at] = 0;
          data[at + 1] = 0;
          data[at + 2] = 0;
        }
      }
    }),
  );
  return { data, width, height: width };
}

/** Reads the modules with jsQR; null when it finds no code. Never tries the inverted image. */
export function readModules(modules: Modules): CodeRead | null {
  const { data, width, height } = modulesToImage(modules);
  const read = jsQR(data, width, height, { inversionAttempts: "dontInvert" });
  if (read === null) return null;
  return {
    text: read.data,
    bytes: read.binaryData,
    version: read.version,
    side: modules.length,
  };
}

export type Level = "L" | "M" | "Q" | "H";

export interface FormatInfo {
  level: Level;
  /** The data mask pattern, 0 to 7. */
  mask: number;
  /** The 15 bits are a valid BCH(15,5) word: what a scanner needs to trust them. */
  valid: boolean;
  /** The copy around the top-left finder and the copy split between the other two agree. */
  copiesAgree: boolean;
}

// ISO/IEC 18004, 7.9: the two level bits are 01 for L, 00 for M, 11 for Q and 10 for H.
const LEVEL_OF_BITS: readonly Level[] = ["M", "L", "H", "Q"];
const FORMAT_MASK = 0b101010000010010;
const BCH_GENERATOR = 0b10100110111;

function bchRemainder(word: number): number {
  let remainder = word;
  for (let bit = 14; bit >= 10; bit--) {
    if ((remainder >> bit) & 1) remainder ^= BCH_GENERATOR << (bit - 10);
  }
  return remainder;
}

/** Bits from the most significant, `true` for a dark module, as one number. */
function wordOf(cells: readonly boolean[]): number {
  return cells.reduce((word, dark) => (word << 1) | (dark ? 1 : 0), 0);
}

/**
 * The error correction level and mask pattern written in the format information of a code.
 * The first copy runs along row 8 and column 8 next to the top-left finder pattern (column 6 and
 * row 6 are the timing patterns and are skipped); the second is split between the bottom-left and
 * top-right finders. Positions: ISO/IEC 18004, figure 25.
 */
export function formatInfoOf(modules: Modules): FormatInfo {
  const n = modules.length;
  const at = (row: number, column: number): boolean =>
    modules[row]?.[column] === true;
  const first = wordOf([
    ...[0, 1, 2, 3, 4, 5, 7, 8].map((column) => at(8, column)),
    ...[7, 5, 4, 3, 2, 1, 0].map((row) => at(row, 8)),
  ]);
  const second = wordOf([
    ...[1, 2, 3, 4, 5, 6, 7].map((offset) => at(n - offset, 8)),
    ...[8, 7, 6, 5, 4, 3, 2, 1].map((offset) => at(8, n - offset)),
  ]);
  const data = first ^ FORMAT_MASK;
  return {
    level: LEVEL_OF_BITS[data >> 13] ?? "M",
    mask: (data >> 10) & 0b111,
    valid: bchRemainder(data) === 0,
    copiesAgree: first === second,
  };
}

/** A text of exactly `bytes` UTF-8 bytes: the letters repeated and cut so none is split, then "a"s. */
export function textOfBytes(bytes: number, letters: readonly string[]): string {
  let text = "";
  for (let i = 0; Buffer.byteLength(text) < bytes; i++) {
    const letter = letters[i % letters.length] ?? "a";
    if (Buffer.byteLength(text + letter) > bytes) break;
    text += letter;
  }
  return text + "a".repeat(bytes - Buffer.byteLength(text));
}
