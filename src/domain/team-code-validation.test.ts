import { NAME_MAX_LENGTH } from "@/ui/input-limits";
import { TEXT_MAX_LENGTH, toSharedTeam } from "@/domain/team-code-validation";
import type { SharedTeam } from "@/domain/team-code";
import { deepFreeze } from "../../tests/support/team-code-fixtures";
import {
  LABEL,
  TEXT_FIELDS,
  good,
  readBack,
  withField,
  type Field,
} from "../../tests/support/team-code-raw";

// toSharedTeam gets the value inside a parsed version 1 code: valid means what the app's own forms
// would save unchanged (D96, D117), so nothing is fixed, trimmed or cut, and any bad value refuses
// the whole team. The values below are written by hand.

describe("toSharedTeam, the team of a good code", () => {
  it("RF-121 E-067: a valid value is the team with its players in the order given", () => {
    expect(toSharedTeam(good())).toEqual({
      name: "Alevín A",
      category: "2014",
      defaultFormat: 6,
      players: [
        { name: "Juan", number: "7", isActive: true },
        { name: "Luis", number: "00", isActive: false },
      ],
    });
  });

  it("RF-121 E-094: an empty category is a null category and no players is an empty list", () => {
    expect(toSharedTeam(["Benjamín C", "", 6, []])).toEqual({
      name: "Benjamín C",
      category: null,
      defaultFormat: 6,
      players: [],
    });
  });

  it("RF-121 RF-125 E-074: repeated numbers and repeated names are valid", () => {
    const players = [
      ["Ana", "7", 1],
      ["Ana", "7", 1],
      ["Bea", "7", 0],
    ];
    expect(toSharedTeam(["Alevín A", "", 4, players])?.players).toHaveLength(3);
  });
});

describe("toSharedTeam, TEXT_MAX_LENGTH and arguments", () => {
  it("RF-121: TEXT_MAX_LENGTH is the limit of the forms, 40", () => {
    expect(TEXT_MAX_LENGTH).toBe(NAME_MAX_LENGTH);
    expect(TEXT_MAX_LENGTH).toBe(40);
  });

  it.each([[undefined], [null], [() => good()]])(
    "RF-121: %p is not a team and gives null without throwing",
    (value) => {
      expect(toSharedTeam(value)).toBeNull();
    },
  );

  it("RF-121: it trims nothing and does not touch a frozen argument", () => {
    const value = deepFreeze(good());
    const before = JSON.stringify(value);
    expect(toSharedTeam(value)?.name).toBe("Alevín A");
    expect(JSON.stringify(value)).toBe(before);
    const spaced = deepFreeze(withField("teamName", " Alevín A "));
    expect(toSharedTeam(spaced)).toBeNull();
    expect(spaced[0]).toBe(" Alevín A ");
  });
});

describe("toSharedTeam, value edges", () => {
  const long = (n: number): string => "á".repeat(n);
  it.each(
    TEXT_FIELDS.flatMap((field) => [
      [field, long(40), long(40)],
      [field, long(1), long(1)],
      [field, "😀".repeat(20), "😀".repeat(20)],
      [field, `${"a".repeat(38)}😀`, `${"a".repeat(38)}😀`],
      [field, "Alevín  A", "Alevín  A"],
    ]),
  )(
    "RF-121 E-085: the %s %# of up to 40 UTF-16 units is valid as it is",
    (field, value, back) => {
      const team = toSharedTeam(withField(field as Field, value));
      expect(team).not.toBeNull();
      expect(readBack(team as SharedTeam, field as Field)).toBe(back);
    },
  );

  it.each(
    TEXT_FIELDS.flatMap((field) => [
      [field, long(41)],
      [field, `${"a".repeat(39)}😀`],
      [field, "😀".repeat(21)],
    ]),
  )("RF-121 E-085: the %s %# of 41 UTF-16 units is refused", (field, value) => {
    expect(toSharedTeam(withField(field as Field, value))).toBeNull();
  });

  it.each(["0", "9", "10", "99", "00"])(
    "RF-121 E-085: the number %j is valid",
    (number) => {
      expect(
        toSharedTeam(withField("number", number))?.players[0]?.number,
      ).toBe(number);
    },
  );

  it.each([
    "07",
    "000",
    "100",
    "7 ",
    " 7",
    "-1",
    "1.5",
    "",
    "٧",
    "0 ",
    "٠٠",
    "7\n",
  ])("RF-121 E-085: the number %j is refused", (number) => {
    expect(toSharedTeam(withField("number", number))).toBeNull();
  });

  it.each([4, 6, 8])("RF-121 E-085: the format %j is valid", (format) => {
    expect(toSharedTeam(withField("format", format))?.defaultFormat).toBe(
      format,
    );
  });

  it.each([5, 7, 0, 10, 6.5, "6", null, true, -6, [6], "8", NaN])(
    "RF-121 E-085: the format %j is refused",
    (format) => {
      expect(toSharedTeam(withField("format", format))).toBeNull();
    },
  );

  it.each([
    [0, false],
    [1, true],
  ])("RF-121 E-085: the active value %j is valid", (active, expected) => {
    expect(
      toSharedTeam(withField("active", active))?.players[0]?.isActive,
    ).toBe(expected);
  });

  it.each([2, -1, true, false, "1", "0", null, 1.5, [1]])(
    "RF-121 E-085: the active value %j is refused",
    (active) => {
      expect(toSharedTeam(withField("active", active))).toBeNull();
    },
  );

  it.each(Object.keys(LABEL) as Field[])(
    "RF-121 E-085: a missing %s is refused",
    (field) => {
      expect(toSharedTeam(withField(field, undefined))).toBeNull();
    },
  );
});
