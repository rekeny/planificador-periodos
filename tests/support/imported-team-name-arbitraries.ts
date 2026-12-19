// Generators and the reference rule of the imported team name properties (T006). This file holds
// no test calls. The reference rule (`candidateName`) is written here from the plan, so a property
// compares `importedTeamName` with a second, simple version of the rule, never with itself.
import {
  array,
  constantFrom,
  integer,
  oneof,
  record,
  subarray,
  tuple,
  type Arbitrary,
} from "fast-check";
import { validName } from "./team-code-arbitraries";

/** The names are compared ignoring case and spaces at the ends (D99); accents count. */
export const normalised = (name: string): string => name.trim().toLowerCase();

const ADDED_NUMBER = /^([\s\S]*) \(([2-9]|[1-9]\d+)\)$/;

/** The name without a final « (n)», n a whole number from 2 without leading zeros (D100, Q2). */
export function baseOf(name: string): string {
  return ADDED_NUMBER.exec(name)?.[1] ?? name;
}

/** The name with number `n`: the base cut to fit in 40 code units, no lone surrogate, no end space. */
export function candidateName(received: string, n: number): string {
  const suffix = ` (${n})`;
  let cut = baseOf(received).slice(0, 40 - suffix.length);
  if (/[\uD800-\uDBFF]$/.test(cut)) cut = cut.slice(0, -1);
  return cut.trimEnd() + suffix;
}

/** The number a name ends in, or `null`. */
export function endNumber(name: string): number | null {
  const match = /\((\d+)\)$/.exec(name);
  return match ? Number(match[1]) : null;
}

/** Whether a name ends in the number of D100: « (n)» with n from 2, no leading zero. */
export const endsInAddedNumber = (name: string): boolean =>
  ADDED_NUMBER.test(name);

/** A received name: a valid name of the pool, or one that already ends in a bracketed number. */
export const receivedName: Arbitrary<string> = oneof(
  { weight: 3, arbitrary: validName },
  {
    weight: 2,
    arbitrary: tuple(validName, integer({ min: 0, max: 120 }))
      .map(([base, n]) => `${base} (${n})`)
      .filter((name) => name.length <= 40),
  },
);

/** A received name that does not end in an added number: the numbers of an import start at 2. */
export const plainReceivedName: Arbitrary<string> = validName.filter(
  (name) => !endsInAddedNumber(name),
);

const STYLES = ["same", "upper", "lower", "padded"] as const;
type Style = (typeof STYLES)[number];

function styled(name: string, style: Style): string {
  if (style === "upper") return name.toUpperCase();
  if (style === "lower") return name.toLowerCase();
  return style === "padded" ? `  ${name} ` : name;
}

const NUMBERS = Array.from({ length: 15 }, (_, i) => i + 2);

/** A received name and the names on the device: the received one, some of its numbers, and noise. */
export const importScenario: Arbitrary<{
  readonly received: string;
  readonly existing: readonly string[];
}> = receivedName.chain((received) =>
  record({
    withReceived: constantFrom(true, true, true, false),
    numbers: oneof(
      subarray(NUMBERS),
      integer({ min: 0, max: NUMBERS.length }).map((k) => NUMBERS.slice(0, k)),
    ),
    noise: array(validName, { maxLength: 4 }),
    styles: array(constantFrom(...STYLES), { minLength: 20, maxLength: 20 }),
  }).map(({ withReceived, numbers, noise, styles }) => ({
    received,
    existing: [
      ...(withReceived ? [received] : []),
      ...numbers.map((n) => candidateName(received, n)),
      ...noise,
    ].map((name, i) => styled(name, styles[i % styles.length] ?? "same")),
  })),
);

/** Two names for `isSameTeamName`: unrelated, or the second one written differently. */
export const namePair: Arbitrary<readonly [string, string]> = oneof(
  tuple(validName, validName),
  tuple(validName, constantFrom(...STYLES), integer({ min: 0, max: 3 })).map(
    ([name, style, spaces]): readonly [string, string] => [
      name,
      " ".repeat(spaces) + styled(name, style).trim() + " ".repeat(spaces),
    ],
  ),
);
