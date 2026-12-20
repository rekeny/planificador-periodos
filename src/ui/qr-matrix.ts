import qrcode from "qrcode-generator";

/** Rows of modules of a QR code, `true` for a dark one. Always square. */
export type QrModules = readonly (readonly boolean[])[];

// qrcode-generator turns text into bytes with a global function. Its default keeps only the low
// byte of each UTF-16 unit, which breaks every accent, so the UTF-8 one is set for the call and the
// default is put back afterwards, even when `make()` throws.
function withUtf8<T>(work: () => T): T {
  const previous = qrcode.stringToBytes;
  qrcode.stringToBytes = qrcode.stringToBytesFuncs["UTF-8"] ?? previous;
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
