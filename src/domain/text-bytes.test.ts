import { crc32, utf8Bytes, utf8Length } from "@/domain/text-bytes";

// Every expected value comes from outside the code under test: byte counts from Buffer.byteLength
// or the UTF-8 standard, check values from zlib's CRC-32.
const asciiBytes = (text: string): number[] => Array.from(Buffer.from(text));

describe("utf8Length and utf8Bytes, happy path", () => {
  it("RF-116: «Alevín» is 7 bytes for 6 characters and «Ana» is 3", () => {
    expect("Alevín".length).toBe(6);
    expect(utf8Length("Alevín")).toBe(7);
    expect(utf8Length("Ana")).toBe(3);
  });

  it("RF-116: the bytes of «Alevín» are 65 108 101 118 195 173 110", () => {
    expect(Array.from(utf8Bytes("Alevín"))).toEqual([
      65, 108, 101, 118, 195, 173, 110,
    ]);
  });

  it.each([
    ["á", 2],
    ["é", 2],
    ["í", 2],
    ["ó", 2],
    ["ú", 2],
    ["ü", 2],
    ["ñ", 2],
    ["¿", 2],
    ["¡", 2],
    ["Á", 2],
    ["É", 2],
    ["Í", 2],
    ["Ó", 2],
    ["Ú", 2],
    ["Ü", 2],
    ["Ñ", 2],
    ["€", 3],
    ["😀", 4],
  ])(
    "RF-116 E-092: «%s» is %i bytes and utf8Length equals the length of utf8Bytes",
    (text, bytes) => {
      expect(Buffer.byteLength(text)).toBe(bytes);
      expect(utf8Length(text)).toBe(bytes);
      expect(utf8Bytes(text)).toHaveLength(bytes);
    },
  );

  it("RF-116 E-092: the emoji is 2 characters long in JavaScript and 4 bytes", () => {
    expect("😀".length).toBe(2);
    expect(utf8Length("😀")).toBe(4);
  });
});

describe("crc32, happy path", () => {
  it.each([
    ["123456789", 0xcbf43926],
    ["a", 0xe8b7be43],
    ["The quick brown fox jumps over the lazy dog", 0x414fa339],
  ])(
    "RF-116: the CRC-32 of the bytes of «%s» is the zlib value",
    (text, expected) => {
      expect(crc32(asciiBytes(text))).toBe(expected);
    },
  );

  it("RF-116: the CRC-32 of no bytes is 0", () => {
    expect(crc32([])).toBe(0);
  });

  it("RF-116: the CRC-32 of the single byte 0 is 0xd202ef8d", () => {
    expect(crc32([0x00])).toBe(0xd202ef8d);
  });

  it("RF-116: the CRC-32 of utf8Bytes of «123456789» is the standard check value", () => {
    expect(crc32(utf8Bytes("123456789"))).toBe(0xcbf43926);
  });
});

describe("utf8Length, byte-length edges", () => {
  it.each([
    [0x0000, 1],
    [0x007f, 1],
    [0x0080, 2],
    [0x07ff, 2],
    [0x0800, 3],
    [0xd7ff, 3],
    [0xe000, 3],
    [0xffff, 3],
    [0x10000, 4],
    [0x10ffff, 4],
  ])(
    "RF-116: the code point U+%s takes the right number of bytes",
    (codePoint, bytes) => {
      const text = String.fromCodePoint(codePoint);
      expect(Buffer.byteLength(text)).toBe(bytes);
      expect(utf8Length(text)).toBe(bytes);
      expect(utf8Bytes(text)).toHaveLength(bytes);
    },
  );

  it.each([
    [0x0080, [0xc2, 0x80]],
    [0x07ff, [0xdf, 0xbf]],
    [0x0800, [0xe0, 0xa0, 0x80]],
    [0xffff, [0xef, 0xbf, 0xbf]],
    [0x10000, [0xf0, 0x90, 0x80, 0x80]],
    [0x10ffff, [0xf4, 0x8f, 0xbf, 0xbf]],
  ])(
    "RF-116: the bytes of the code point %i at the edge of a length are the UTF-8 standard ones",
    (codePoint, expected) => {
      expect(Array.from(utf8Bytes(String.fromCodePoint(codePoint)))).toEqual(
        expected,
      );
    },
  );
});

describe("crc32, unsigned result", () => {
  it("RF-116: a value with the top bit set is positive and not above 0xffffffff", () => {
    const value = crc32(asciiBytes("123456789"));
    expect(value).toBeGreaterThan(0);
    expect(value).toBe(0xcbf43926);
    expect(value).toBeLessThanOrEqual(0xffffffff);
  });

  it.each(["a", "123456789", "Alevín A", "The quick brown fox"])(
    "RF-116: the CRC-32 of «%s» is never negative",
    (text) => {
      const value = crc32(utf8Bytes(text));
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(0xffffffff);
      expect(Number.isInteger(value)).toBe(true);
    },
  );
});

describe("utf8Length, odd data", () => {
  const encoder = new TextEncoder();

  it.each([
    ["a high surrogate alone", "\ud83d", 3],
    ["a low surrogate alone", "\ude00", 3],
    ["a high surrogate followed by A", "\ud83dA", 4],
    ["a reversed pair", "\ude00\ud83d", 6],
    ["a proper pair", "\ud83d\ude00", 4],
  ])(
    "RF-116: %s is the same number of bytes as TextEncoder gives",
    (_name, text, bytes) => {
      expect(encoder.encode(text)).toHaveLength(bytes);
      expect(utf8Length(text)).toBe(bytes);
      expect(Array.from(utf8Bytes(text))).toEqual(
        Array.from(encoder.encode(text)),
      );
    },
  );

  it.each(["\ud83d", "\ude00"])(
    "RF-116: the lone surrogate %j is the replacement character, ef bf bd",
    (text) => {
      expect(Array.from(utf8Bytes(text))).toEqual([0xef, 0xbf, 0xbd]);
    },
  );

  it("RF-116: a high surrogate followed by A is ef bf bd and 41", () => {
    expect(Array.from(utf8Bytes("\ud83dA"))).toEqual([0xef, 0xbf, 0xbd, 0x41]);
  });

  it("RF-116: the empty text is 0 bytes and an empty list", () => {
    expect(utf8Length("")).toBe(0);
    expect(Array.from(utf8Bytes(""))).toEqual([]);
  });

  it("RF-116: «n» plus the combining tilde U+0303 is 3 bytes while «ñ» is 2, with no normalisation", () => {
    expect(utf8Length("n\u0303")).toBe(3);
    expect(utf8Length("\u00f1")).toBe(2);
    expect(Array.from(utf8Bytes("n\u0303"))).toEqual([0x6e, 0xcc, 0x83]);
  });

  it("RF-116: a text of 100,000 characters is counted without error", () => {
    expect(utf8Length("a".repeat(100_000))).toBe(100_000);
    expect(utf8Length("ñ".repeat(100_000))).toBe(200_000);
    expect(utf8Bytes("a".repeat(100_000))).toHaveLength(100_000);
  });
});

describe("the functions do not mutate", () => {
  it("RF-116: a frozen array goes into crc32 and gives the same value as a copy", () => {
    const bytes = Object.freeze([49, 50, 51, 52, 53, 54, 55, 56, 57]);
    expect(crc32(bytes)).toBe(0xcbf43926);
    expect(crc32(bytes)).toBe(0xcbf43926);
    expect(bytes).toEqual([49, 50, 51, 52, 53, 54, 55, 56, 57]);
  });

  it("RF-116: changing the list utf8Bytes returned does not change the next call's result", () => {
    const first = utf8Bytes("Alevín") as number[];
    first[0] = 0;
    first.push(99);
    expect(Array.from(utf8Bytes("Alevín"))).toEqual([
      65, 108, 101, 118, 195, 173, 110,
    ]);
  });
});
