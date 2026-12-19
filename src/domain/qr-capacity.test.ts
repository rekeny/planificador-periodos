import { array, assert, constantFrom, property } from "fast-check";
import { QR_CODE_CAPACITY_BYTES, fitsInOneQrCode } from "@/domain/qr-capacity";

// Byte counts are measured with Buffer.byteLength, never with the code under test.
describe("fitsInOneQrCode, happy path", () => {
  it("RF-116 E-093: the capacity of one QR code is 2,331 bytes", () => {
    expect(QR_CODE_CAPACITY_BYTES).toBe(2331);
  });

  it("RF-116 E-093: 2,331 ASCII characters fit and 2,332 do not", () => {
    expect(fitsInOneQrCode("a".repeat(2331))).toBe(true);
    expect(fitsInOneQrCode("a".repeat(2332))).toBe(false);
  });
});

describe("fitsInOneQrCode, bytes and not characters", () => {
  it("RF-116 E-092 E-093: 1,165 «á» plus one ASCII letter is 2,331 bytes in 1,166 characters and fits", () => {
    const text = "á".repeat(1165) + "a";
    expect(Buffer.byteLength(text)).toBe(2331);
    expect(text).toHaveLength(1166);
    expect(fitsInOneQrCode(text)).toBe(true);
  });

  it("RF-116 E-092 E-093: 1,166 «á» is 2,332 bytes in 1,166 characters and does not fit", () => {
    const text = "á".repeat(1166);
    expect(Buffer.byteLength(text)).toBe(2332);
    expect(text).toHaveLength(1166);
    expect(fitsInOneQrCode(text)).toBe(false);
  });

  it("RF-116 E-092 E-093: 777 «€» fit and 778 do not", () => {
    expect(Buffer.byteLength("€".repeat(777))).toBe(2331);
    expect(fitsInOneQrCode("€".repeat(777))).toBe(true);
    expect(Buffer.byteLength("€".repeat(778))).toBe(2334);
    expect(fitsInOneQrCode("€".repeat(778))).toBe(false);
  });

  it("RF-116 E-092 E-093: 582 emoji plus 3 ASCII letters fit and 583 emoji do not", () => {
    const fits = "😀".repeat(582) + "abc";
    expect(Buffer.byteLength(fits)).toBe(2331);
    expect(fitsInOneQrCode(fits)).toBe(true);
    const tooLong = "😀".repeat(583);
    expect(Buffer.byteLength(tooLong)).toBe(2332);
    expect(fitsInOneQrCode(tooLong)).toBe(false);
  });
});

describe("fitsInOneQrCode, odd data", () => {
  it("RF-116: the empty text fits", () => {
    expect(fitsInOneQrCode("")).toBe(true);
  });

  it("RF-116 E-093: a text of 100,000 characters does not fit and raises no error", () => {
    expect(fitsInOneQrCode("a".repeat(100_000))).toBe(false);
  });
});

describe("fitsInOneQrCode properties", () => {
  const pieces = ["a", "á", "€", "😀", "\ud83d", "Ñ", "0"];
  const textNearTheLimit = array(constantFrom(...pieces), {
    minLength: 600,
    maxLength: 1500,
  }).map((list) => list.join(""));

  it("RF-116 E-093: fitsInOneQrCode is true exactly when the text is 2,331 bytes or fewer", () => {
    assert(
      property(textNearTheLimit, (text) => {
        expect(fitsInOneQrCode(text)).toBe(
          new TextEncoder().encode(text).length <= 2331,
        );
      }),
    );
  });
});
