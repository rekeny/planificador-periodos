import { array, assert, integer, property, string } from "fast-check";
import { crc32, utf8Bytes, utf8Length } from "@/domain/text-bytes";

const anyText = string({ unit: "binary", maxLength: 200 });
const anyBytes = array(integer({ min: 0, max: 255 }), { maxLength: 200 });
const someBytes = array(integer({ min: 0, max: 255 }), {
  minLength: 1,
  maxLength: 200,
});

describe("text bytes properties", () => {
  it("RF-116: for any text, lone surrogates included, utf8Length equals utf8Bytes length and the length TextEncoder gives, and every byte is an integer 0 to 255", () => {
    const encoder = new TextEncoder();
    assert(
      property(anyText, (text) => {
        const bytes = utf8Bytes(text);
        expect(utf8Length(text)).toBe(bytes.length);
        expect(utf8Length(text)).toBe(encoder.encode(text).length);
        expect(Array.from(bytes)).toEqual(Array.from(encoder.encode(text)));
        for (const byte of bytes) {
          expect(Number.isInteger(byte)).toBe(true);
          expect(byte).toBeGreaterThanOrEqual(0);
          expect(byte).toBeLessThanOrEqual(255);
        }
      }),
    );
  });

  it("RF-116: crc32 of any bytes is an integer from 0 to 4,294,967,295 and the same on a second call", () => {
    assert(
      property(anyBytes, (bytes) => {
        const value = crc32(bytes);
        expect(Number.isInteger(value)).toBe(true);
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThanOrEqual(4_294_967_295);
        expect(crc32(bytes)).toBe(value);
      }),
    );
  });

  it("RF-116: flipping any one bit of any byte changes the crc32", () => {
    assert(
      property(
        someBytes,
        integer({ min: 0, max: 10_000 }),
        integer({ min: 0, max: 7 }),
        (bytes, position, bit) => {
          const index = position % bytes.length;
          const changed = bytes.map((byte, at) =>
            at === index ? byte ^ (1 << bit) : byte,
          );
          expect(crc32(changed)).not.toBe(crc32(bytes));
        },
      ),
    );
  });
});
