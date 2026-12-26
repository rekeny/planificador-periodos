import qrcode from "qrcode-generator";

/** Rows of modules of a QR code, `true` for a dark one. Always square. */
export type QrModules = readonly (readonly boolean[])[];

// The UTF-8 bytes of a text; a lone surrogate is U+FFFD. Written here because the build of
// qrcode-generator that Metro bundles brings no UTF-8 converter, unlike the one Jest loads.
function utf8(text: string): number[] {
  const bytes: number[] = [];
  for (const character of text) {
    let point = character.codePointAt(0) as number;
    if (point >= 0xd800 && point <= 0xdfff) point = 0xfffd;
    if (point < 0x80) {
      bytes.push(point);
      continue;
    }
    // The bytes after the first hold 6 bits each; the first one says how many there are.
    const following = point < 0x800 ? 1 : point < 0x10000 ? 2 : 3;
    bytes.push(
      ((0xf00 >> (following + 1)) & 0xff) | (point >> (6 * following)),
    );
    for (let left = following - 1; left >= 0; left -= 1) {
      bytes.push(0x80 | ((point >> (6 * left)) & 0x3f));
    }
  }
  return bytes;
}

// qrcode-generator turns text into bytes with a global function. Its default keeps only the low
// byte of each UTF-16 unit, which breaks every accent, so ours is set for the call and the default
// is put back afterwards, even when `make()` throws.
function withUtf8<T>(work: () => T): T {
  const previous = qrcode.stringToBytes;
  qrcode.stringToBytes = utf8;
  try {
    return work();
  } finally {
    qrcode.stringToBytes = previous;
  }
}

// The modules of the code of a text, at error correction level M and the smallest version that holds
// its UTF-8 bytes (RF-113). `null` when it does not fit in version 40 (RF-116).
export function qrModules(text: string): QrModules | null {
  try {
    return withUtf8(() => {
      const code = qrcode(0, "M");
      code.addData(text);
      code.make();
      const side = code.getModuleCount();
      return Array.from({ length: side }, (_, row) =>
        Array.from({ length: side }, (__, column) => code.isDark(row, column)),
      );
    });
  } catch {
    return null;
  }
}

// One SVG path that paints exactly the dark modules, shifted by the quiet zone. Each run of dark
// modules in a row is a rectangle, all drawn the same way round, so touching ones join.
export function qrPath(modules: QrModules, quietZone: number): string {
  const rectangles: string[] = [];
  modules.forEach((row, r) => {
    let column = 0;
    while (column < row.length) {
      if (!row[column]) {
        column += 1;
        continue;
      }
      const start = column;
      while (row[column]) column += 1;
      rectangles.push(
        `M${start + quietZone} ${r + quietZone}h${column - start}v1H${start + quietZone}Z`,
      );
    }
  });
  return rectangles.join("");
}
