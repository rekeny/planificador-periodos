// The bytes of a text as UTF-8 and the CRC-32 check value (RF-116). Pure: it imports nothing.

const encoder = new TextEncoder();

/** RF-116: the UTF-8 bytes of a text; a lone surrogate is U+FFFD (3 bytes), as TextEncoder gives. */
export function utf8Bytes(text: string): number[] {
  return Array.from(encoder.encode(text));
}

/** RF-116: how many bytes the text takes in UTF-8; the same as `utf8Bytes(text).length`. */
export function utf8Length(text: string): number {
  return utf8Bytes(text).length;
}

const CRC_TABLE: readonly number[] = Array.from({ length: 256 }, (_, n) => {
  let value = n;
  for (let bit = 0; bit < 8; bit += 1) {
    value = value & 1 ? (value >>> 1) ^ 0xedb88320 : value >>> 1;
  }
  return value >>> 0;
});

/** RF-116: the CRC-32 (zlib, IEEE 802.3) of the bytes, as an unsigned integer. */
export function crc32(bytes: readonly number[]): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc = (CRC_TABLE[(crc ^ byte) & 0xff] as number) ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
