// What one QR code can hold (RF-116). Pure: it imports nothing.
import { utf8Length } from "@/domain/text-bytes";

/** Bytes that one QR code holds in byte mode at version 40, error correction M (ISO/IEC 18004). */
export const QR_CODE_CAPACITY_BYTES = 2331;

/** RF-116: whether the text of a code fits in one QR code (bytes, not characters). */
export function fitsInOneQrCode(text: string): boolean {
  return utf8Length(text) <= QR_CODE_CAPACITY_BYTES;
}
