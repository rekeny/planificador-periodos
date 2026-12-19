// Generators of the team code properties (T005). This file holds no test calls.
// A valid team is what the app's own forms would save unchanged (D96): no blank name, no space at
// an end, at most 40 UTF-16 units, a number of one digit, two digits not starting with 0, or "00".
import {
  array,
  boolean,
  constant,
  constantFrom,
  integer,
  oneof,
  record,
  string,
  tuple,
  type Arbitrary,
} from "fast-check";
import type { SharedPlayer, SharedTeam } from "@/domain/team-code";
import { ACCENTED_40, codeOf } from "./team-code-fixtures";

/** Names with accents, ñ, quotes, a backslash, colons, brackets, the prefix, emoji and the 40 edge. */
const NAME_POOL: readonly string[] = [
  "Ana",
  "A",
  "Alevín A",
  "Alevín  A",
  "Ñandú Ibáñez ¿¡",
  "Pingüino Ü",
  "José (2)",
  ACCENTED_40,
  'a"b\\c/d:e,f[g]',
  '"'.repeat(40),
  "\\".repeat(40),
  "€".repeat(40),
  "😀".repeat(20),
  "a".repeat(40),
  "PLANPER:1:abcd1234:x",
];

const POOL_UNITS = [...'abcxyz áéñüÁÑ¿¡0123456789"\\:,[]€(-)'].concat("😀");

const isValidText = (text: string): boolean =>
  text !== "" && text.trim() === text && text.length <= 40;

/** A team name, category or player name that the forms would save unchanged. */
export const validName: Arbitrary<string> = oneof(
  constantFrom(...NAME_POOL),
  string({
    unit: constantFrom(...POOL_UNITS),
    minLength: 1,
    maxLength: 20,
  }).filter(isValidText),
);

/** A shirt number as RF-016 allows it: «0» to «99» without a leading zero, and «00». */
export const validNumber: Arbitrary<string> = oneof(
  integer({ min: 0, max: 99 }).map(String),
  constant("00"),
);

export const validPlayer: Arbitrary<SharedPlayer> = record({
  name: validName,
  number: validNumber,
  isActive: boolean(),
});

/** A valid team of 0 to 24 players; the category may be none (null or ""). */
export const validTeam: Arbitrary<SharedTeam> = record({
  name: validName,
  category: oneof(constantFrom<string | null>(null, ""), validName),
  defaultFormat: constantFrom(4 as const, 6 as const, 8 as const),
  players: array(validPlayer, { maxLength: 24 }),
});

/** The team a reader must return for a valid one: an empty category comes back as null. */
export function expectedReading(team: SharedTeam): SharedTeam {
  return { ...team, category: team.category === "" ? null : team.category };
}

/** The text of the plan's version 1 format put together here: JSON.stringify and zlib's CRC-32. */
export function referenceCode(team: SharedTeam): string {
  return codeOf(
    JSON.stringify([
      team.name,
      team.category ?? "",
      team.defaultFormat,
      team.players.map((p) => [p.name, p.number, p.isActive ? 1 : 0]),
    ]),
  );
}

/** Any text: random strings with lone surrogates, and strings that start like a code. */
export const anyText: Arbitrary<string> = oneof(
  string({ unit: "binary", maxLength: 200 }),
  string({ unit: "binary", maxLength: 100 }).map((s) => `PLANPER:${s}`),
  string({ unit: "binary", maxLength: 100 }).map((s) => `PLANPER:1:${s}`),
  tuple(
    string({
      unit: constantFrom(..."0123456789abcdef"),
      minLength: 8,
      maxLength: 8,
    }),
    string({ unit: "binary", maxLength: 100 }),
  ).map(([check, rest]) => `PLANPER:1:${check}:${rest}`),
);

/** Characters by UTF-8 length, two or more of each, so another one of the same length exists. */
const BY_BYTES: Readonly<Record<number, readonly string[]>> = {
  1: ["a", "Z", "0", " ", '"', "]"],
  2: ["á", "ñ", "ü", "¿"],
  3: ["€", "—", "…"],
  4: ["😀", "😁"],
};

/**
 * Changes the character of `part` at a position to another character of the same UTF-8 length
 * (at most 32 bits of the bytes change, a burst that CRC-32 always detects). `position` and `pick`
 * are any natural numbers; the position counts characters (code points), not UTF-16 units.
 */
export function changeOneCharacter(
  part: string,
  position: number,
  pick: number,
): string {
  const characters = Array.from(part);
  const index = position % characters.length;
  const original = characters[index] as string;
  const options = (BY_BYTES[Buffer.byteLength(original)] ?? []).filter(
    (c) => c !== original,
  );
  characters[index] = options[pick % options.length] as string;
  return characters.join("");
}

/** Changes one hex digit of a check value to another lower-case hex digit. */
export function changeOneHexDigit(
  check: string,
  position: number,
  pick: number,
): string {
  const index = position % check.length;
  const others = [..."0123456789abcdef"].filter((d) => d !== check[index]);
  const digit = others[pick % others.length] as string;
  return `${check.slice(0, index)}${digit}${check.slice(index + 1)}`;
}
