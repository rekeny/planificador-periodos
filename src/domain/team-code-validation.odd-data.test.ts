import { toSharedTeam } from "@/domain/team-code-validation";
import type { SharedTeam } from "@/domain/team-code";
import {
  TEXT_FIELDS,
  readBack,
  withField,
  type Field,
} from "../../tests/support/team-code-raw";

// Shapes, spaces, a null category and lone surrogates: each is refused whole, nothing is fixed.

describe("toSharedTeam, shapes", () => {
  const shapes: [string, unknown][] = [
    ["an object", { name: "Alevín A", players: [] }],
    ["a string", "Alevín A"],
    ["a number", 7],
    ["a true", true],
    ["an empty array", []],
    ["3 elements", ["Alevín A", "2014", 6]],
    ["5 elements", ["Alevín A", "2014", 6, [], "x"]],
    ["a name that is a number", [7, "2014", 6, []]],
    ["a name that is null", [null, "2014", 6, []]],
    ["a name that is an array", [["Alevín A"], "2014", 6, []]],
    ["a players value that is an object", ["Alevín A", "", 6, {}]],
    ["a players value that is null", ["Alevín A", "", 6, null]],
    ["a players value that is a string", ["Alevín A", "", 6, "Juan"]],
    ["a player of 2 elements", ["Alevín A", "", 6, [["Juan", "7"]]]],
    ["a player of 4 elements", ["Alevín A", "", 6, [["Juan", "7", 1, 0]]]],
    ["a player that is an object", ["A", "", 6, [{ name: "Juan" }]]],
    ["a player that is null", ["Alevín A", "", 6, [null]]],
    ["a player that is a string", ["Alevín A", "", 6, ["Juan"]]],
    ["a number given as the integer 7", ["A", "", 6, [["Juan", 7, 1]]]],
    [
      "a player name that is a number",
      [
        "A",
        "",
        6,
        [
          ["Juan", "7", 1],
          [8, "8", 1],
        ],
      ],
    ],
    [
      "a good player and a bad one after it",
      [
        "A",
        "",
        6,
        [
          ["Ana", "1", 1],
          ["", "2", 1],
        ],
      ],
    ],
  ];

  it.each(shapes)("RF-121 E-085: %s is refused whole", (_label, value) => {
    expect(toSharedTeam(value)).toBeNull();
  });

  it("RF-121 E-085: a good team with one bad player in the middle is refused, not cut", () => {
    const players = [
      ["Ana", "1", 1],
      ["Bea", "07", 1],
      ["Eva", "3", 1],
    ];
    expect(toSharedTeam(["Alevín A", "", 6, players])).toBeNull();
  });
});

describe("toSharedTeam, spaces and blanks", () => {
  it.each([
    ["teamName", " Alevín A"],
    ["teamName", "Alevín A "],
    ["category", "2014 "],
    ["category", " 2014"],
    ["category", "   "],
    ["playerName", "Ana "],
    ["playerName", " Ana"],
    ["teamName", ""],
    ["teamName", "   "],
    ["playerName", ""],
    ["playerName", "  "],
  ])("RF-121 E-085: the %s %j is refused, not trimmed", (field, value) => {
    expect(toSharedTeam(withField(field as Field, value))).toBeNull();
  });

  it("RF-121 E-085: a double space inside a name is valid", () => {
    expect(toSharedTeam(withField("teamName", "Alevín  A"))?.name).toBe(
      "Alevín  A",
    );
  });

  // Q4: what trim() would remove at an end is refused like a plain space.
  const SPACES = [
    ["tab", "\t"],
    ["line feed", "\n"],
    ["non-breaking space", "\u00a0"],
    ["carriage return", "\r"],
    ["em space", "\u2003"],
    ["byte order mark", "\ufeff"],
  ] as const;
  it.each(
    TEXT_FIELDS.flatMap((field) =>
      SPACES.flatMap(([label, char]) => [
        [field, label, "at the start", `${char}Ana`],
        [field, label, "at the end", `Ana${char}`],
      ]),
    ),
  )(
    "RF-121 E-085 Q4: the %s with a %s %s is refused",
    (field, _l, _w, value) => {
      expect(toSharedTeam(withField(field as Field, value))).toBeNull();
    },
  );

  it.each(TEXT_FIELDS)(
    "RF-121 E-085 Q4: a %s of only a tab, a line feed or a non-breaking space is refused",
    (field) => {
      for (const blank of ["\t", "\n", "\u00a0", " \t "]) {
        expect(toSharedTeam(withField(field, blank))).toBeNull();
      }
    },
  );
});

describe("toSharedTeam, a null category and lone surrogates", () => {
  it.each([null, 5, ["2014"], {}, true, undefined])(
    "RF-121 E-085 Q5: the category %j is refused: an empty string is the only way to say none",
    (category) => {
      expect(toSharedTeam(withField("category", category))).toBeNull();
    },
  );

  it("RF-121 E-094 Q5: the empty string is the one valid way to say no category", () => {
    expect(toSharedTeam(withField("category", ""))?.category).toBeNull();
  });

  const SURROGATES = [
    ["a high surrogate alone", "\ud83d"],
    ["a low surrogate alone", "\ude00"],
    ["a reversed pair", "\ude00\ud83d"],
    ["a high surrogate before a letter", "a\ud83db"],
    ["a low surrogate at the end", "Ana\ude00"],
    ["a high surrogate at the end", "Ana\ud83d"],
  ] as const;
  it.each(
    TEXT_FIELDS.flatMap((field) =>
      SURROGATES.map(([label, value]) => [field, label, value]),
    ),
  )(
    "RF-121 E-085 F-003-04: the %s with %s is refused",
    (field, _label, value) => {
      expect(toSharedTeam(withField(field as Field, value))).toBeNull();
    },
  );

  it.each(TEXT_FIELDS)(
    "RF-121 E-085 F-003-04: a %s with a proper surrogate pair is valid",
    (field) => {
      const team = toSharedTeam(withField(field, "Ana 😀"));
      expect(readBack(team as SharedTeam, field)).toBe("Ana 😀");
    },
  );
});
