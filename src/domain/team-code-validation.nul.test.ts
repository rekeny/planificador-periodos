import { assert, constantFrom, nat, property } from "fast-check";
import { toSharedTeam } from "@/domain/team-code-validation";
import { decodeTeamCode } from "@/domain/team-code-decode";
import { codeOf } from "../../tests/support/team-code-fixtures";
import {
  LABEL,
  TEXT_FIELDS,
  good,
  readBack,
  withField,
  type Field,
  type Raw,
} from "../../tests/support/team-code-raw";

// F-003-10 = SEC-003-03: a text with U+0000 is not a text the app can save (the native SQLite of the
// device cuts it there), so the whole code is refused and nothing is fixed or cut. Jest's SQLite
// keeps the whole text, so only the validation can be tested. Nothing is decided here about any
// other control character.

const NUL = "\u0000";
const NOT_A_TEAM = { kind: "notATeam" } as const;

const PLACES = [
  ["at the start", `${NUL}Ana`],
  ["in the middle", `An${NUL}a`],
  ["at the end", `Ana${NUL}`],
  ["and nothing else", NUL],
  ["twice and nothing else", `${NUL}${NUL}`],
  ["between two spaces inside it", `Ana ${NUL} Gil`],
] as const;

const CASES = TEXT_FIELDS.flatMap((field) =>
  PLACES.map(([place, value]) => [LABEL[field], place, field, value] as const),
);

/** A whole code with a right check value: JSON writes each U+0000 as `\u0000`. */
const codeFor = (team: Raw): string => codeOf(JSON.stringify(team));

/** A good team whose second player, a deactivated one, has `name`. */
function withSecondPlayer(name: string): Raw {
  const team = good();
  (team[3][1] as unknown[])[0] = name;
  return team;
}

describe("toSharedTeam, U+0000", () => {
  it.each(CASES)(
    "RF-121 RF-124 E-085 F-003-10: a %s with U+0000 %s is refused whole",
    (_label, _place, field, value) => {
      expect(toSharedTeam(withField(field, value))).toBeNull();
    },
  );

  it.each(PLACES)(
    "RF-121 RF-124 E-085 F-003-10: U+0000 %s in the name of a later, deactivated player refuses the whole team",
    (_place, value) => {
      expect(toSharedTeam(withSecondPlayer(value))).toBeNull();
    },
  );

  it("RF-121 E-085 F-003-10: whatever the field and the place, a text with U+0000 is refused whole", () => {
    const text = constantFrom(
      "Ana",
      "Alevín A",
      "2014",
      "Ana 😀",
      "a".repeat(9),
    );
    assert(
      property(
        constantFrom<Field>(...TEXT_FIELDS),
        text,
        nat(40),
        (field, base, at) => {
          const chars = [...base];
          chars.splice(at % (chars.length + 1), 0, NUL);
          expect(toSharedTeam(withField(field, chars.join("")))).toBeNull();
        },
      ),
    );
  });
});

describe("decodeTeamCode, U+0000", () => {
  it.each(CASES)(
    "RF-121 E-085 F-003-10: a code with a right check value and a %s with U+0000 %s is notATeam",
    (_label, _place, field, value) => {
      const text = codeFor(withField(field, value));
      expect(text).toContain("\\u0000");
      expect(decodeTeamCode(text)).toEqual(NOT_A_TEAM);
    },
  );

  // The six characters backslash-u-0-0-0-0 are ordinary text: only the character U+0000 is refused.
  it.each(TEXT_FIELDS)(
    "RF-121 E-085 F-003-10: a %s that spells a backslash, a u and four zeros holds no U+0000 and is read as written",
    (field) => {
      const value = "A\\u0000B";
      const reading = decodeTeamCode(codeFor(withField(field, value)));
      if (reading.kind !== "team") throw new Error(reading.kind);
      expect(readBack(reading.team, field)).toBe(value);
    },
  );
});
