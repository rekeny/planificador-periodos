import { decodeTeamCode } from "@/domain/team-code-decode";
import { codeOf, teamPartOf } from "../../tests/support/team-code-fixtures";
import {
  FROZEN_ACCENTS,
  FROZEN_EMPTY,
  FROZEN_SMALL,
} from "../../tests/support/team-code-v1-fixtures";

// Codes that were damaged on the way, or are hostile, or hold data the forms would not save. Every
// one is refused whole as notATeam. Check values are literals or come from zlib (codeOf).
const NOT_A_TEAM = { kind: "notATeam" } as const;
const ALEVIN = FROZEN_SMALL.text;
const PART = teamPartOf(ALEVIN);
const CHECK = "b50e6dfe";
// A team part whose check value starts with a zero: «0174b678».
const ZERO_PART = '["Benjamín C","20",6,[]]';
const ZERO_CHECK = "0174b678";

describe("decodeTeamCode, damaged codes", () => {
  it("RF-121 E-084: the fixtures of this file are good codes", () => {
    expect(decodeTeamCode(ALEVIN).kind).toBe("team");
    expect(decodeTeamCode(`PLANPER:1:${ZERO_CHECK}:${ZERO_PART}`).kind).toBe(
      "team",
    );
  });

  it.each([
    ["7 digits", `PLANPER:1:${ZERO_CHECK.slice(1)}:${ZERO_PART}`],
    ["9 digits, the right value after a zero", `PLANPER:1:0${CHECK}:${PART}`],
    [
      "9 digits, the right value after another zero",
      `PLANPER:1:0${ZERO_CHECK}:${ZERO_PART}`,
    ],
    ["7 digits of the other team", `PLANPER:1:${CHECK.slice(1)}:${PART}`],
    ["letters that are not hex", `PLANPER:1:zzzzzzzz:${PART}`],
    ["a space inside", `PLANPER:1:b50e6df :${PART}`],
    ["a 0x prefix", `PLANPER:1:0xb50e6df:${PART}`],
    ["a wrong value", `PLANPER:1:b50e6dff:${PART}`],
    ["an empty value", `PLANPER:1::${PART}`],
    ["the whole field missing", `PLANPER:1:${PART}`],
    ["a second colon instead of the value", `PLANPER:1::::${PART}`],
  ])("RF-121 E-084: a check value of %s is notATeam", (_label, text) => {
    expect(decodeTeamCode(text)).toEqual(NOT_A_TEAM);
  });

  it.each([
    ["one digit of the format", ALEVIN.replace(",6,", ",8,")],
    ["a letter of a name", ALEVIN.replace("Juan", "Juam")],
    ["a number", ALEVIN.replace('"7"', '"8"')],
    ["the active value", ALEVIN.replace(",1]", ",0]")],
    ["a bracket", ALEVIN.slice(0, -1)],
    ["a quote", ALEVIN.replace('"Juan"', '"Juan')],
  ])(
    "RF-121 E-084: with %s of the JSON changed the code is notATeam",
    (_l, text) => {
      expect(decodeTeamCode(text)).toEqual(NOT_A_TEAM);
    },
  );

  it.each([
    ["the prefix in lower case", ALEVIN.replace("PLANPER", "planper")],
    [
      "the prefix in capitals and lower case",
      ALEVIN.replace("PLANPER", "Planper"),
    ],
    ["a space before the prefix", ` ${ALEVIN}`],
    ["a line feed before the prefix", `\n${ALEVIN}`],
    ["a space after the JSON", `${ALEVIN} `],
    ["a line feed after the JSON", `${ALEVIN}\n`],
    ["a carriage return and a line feed after the JSON", `${ALEVIN}\r\n`],
    ["two codes joined", `${ALEVIN}${ALEVIN}`],
    ["two codes with a line feed between", `${ALEVIN}\n${ALEVIN}`],
    ["the code twice with a colon between", `${ALEVIN}:${ALEVIN}`],
  ])("RF-121 E-084: %s is notATeam", (_label, text) => {
    expect(decodeTeamCode(text)).toEqual(NOT_A_TEAM);
  });

  it("RF-121 E-084: the team part read as Latin-1, with the original check value, is notATeam", () => {
    const mangled = Buffer.from(PART, "utf8").toString("latin1");
    expect(mangled).toContain("Ã");
    expect(decodeTeamCode(`PLANPER:1:${CHECK}:${mangled}`)).toEqual(NOT_A_TEAM);
    const accents = teamPartOf(FROZEN_ACCENTS.text);
    const mangledAccents = Buffer.from(accents, "utf8").toString("latin1");
    expect(
      decodeTeamCode(
        `PLANPER:1:${FROZEN_ACCENTS.text.slice(10, 18)}:${mangledAccents}`,
      ),
    ).toEqual(NOT_A_TEAM);
  });

  it.each([
    ["the plan's example", ALEVIN],
    ["a team with every accent", FROZEN_ACCENTS.text],
    ["a team with no players", FROZEN_EMPTY.text],
  ])(
    "RF-121 E-084: no part cut from the start of %s is a team, and nothing throws",
    (_label, text) => {
      const lengths = Array.from({ length: text.length }, (_, n) => n);
      const wrong = lengths.filter(
        (n) => decodeTeamCode(text.slice(0, n)).kind !== "notATeam",
      );
      expect(wrong).toEqual([]);
    },
  );
});

describe("decodeTeamCode, the check value is lower case", () => {
  it("RF-121 E-084 Q1: the check value in upper case is notATeam and in lower case a team", () => {
    expect(decodeTeamCode(`PLANPER:1:${CHECK}:${PART}`).kind).toBe("team");
    expect(decodeTeamCode(`PLANPER:1:${CHECK.toUpperCase()}:${PART}`)).toEqual(
      NOT_A_TEAM,
    );
  });

  it.each(["B50e6dfe", "b50E6dfe", "b50e6dfE", "b50e6dFe"])(
    "RF-121 E-084 Q1: the mixed case check value %s is notATeam",
    (check) => {
      expect(decodeTeamCode(`PLANPER:1:${check}:${PART}`)).toEqual(NOT_A_TEAM);
    },
  );

  it("RF-121 E-084 Q1: every frozen code with letters in its check value is notATeam in capitals", () => {
    for (const { text } of [FROZEN_ACCENTS, FROZEN_EMPTY]) {
      const check = text.slice(10, 18);
      expect(check).not.toBe(check.toUpperCase());
      const upper = `PLANPER:1:${check.toUpperCase()}:${teamPartOf(text)}`;
      expect(decodeTeamCode(upper)).toEqual(NOT_A_TEAM);
    }
  });
});

describe("decodeTeamCode, hostile JSON with a right check value", () => {
  it("RF-121 E-085: a __proto__ key is notATeam and Object.prototype is not changed", () => {
    expect(decodeTeamCode(codeOf('{"__proto__":{"x":1}}'))).toEqual(NOT_A_TEAM);
    expect(
      decodeTeamCode(codeOf('["A","",6,[],{"__proto__":{"x":1}}]')),
    ).toEqual(NOT_A_TEAM);
    expect(({} as Record<string, unknown>).x).toBeUndefined();
    expect(Object.prototype).not.toHaveProperty("x");
  });

  it("RF-121 E-085: 1,400 nested brackets are notATeam with no stack error", () => {
    const deep = "[".repeat(1400) + "]".repeat(1400);
    const text = codeOf(deep);
    expect(Buffer.byteLength(text)).toBeLessThanOrEqual(2953);
    expect(decodeTeamCode(text)).toEqual(NOT_A_TEAM);
    expect(decodeTeamCode(codeOf("[".repeat(1400)))).toEqual(NOT_A_TEAM);
  });

  it.each(["1e999", "-1e999", "1e400"])(
    "RF-121 E-085: %s as the format is notATeam",
    (number) => {
      expect(decodeTeamCode(codeOf(`["Alevín A","",${number},[]]`))).toEqual(
        NOT_A_TEAM,
      );
    },
  );

  it.each([
    ["a team name", '["\\ud83d","",6,[]]'],
    ["a team name that is a low surrogate", '["\\ude00","",6,[]]'],
    ["a reversed pair in a team name", '["\\ude00\\ud83d","",6,[]]'],
    ["a category", '["Alevín A","a\\ud83db",6,[]]'],
    ["a player name", '["Alevín A","",6,[["\\ud83d","7",1]]]'],
    [
      "a player name after a good player",
      '["A","",6,[["Ana","7",1],["B\\ude00","8",1]]]',
    ],
  ])(
    "RF-121 E-085 F-003-04: a lone surrogate escape in %s is notATeam",
    (_label, part) => {
      expect(decodeTeamCode(codeOf(part))).toEqual(NOT_A_TEAM);
    },
  );
});

describe("decodeTeamCode, data that are not valid", () => {
  const name41 = "á".repeat(41);
  it.each([
    ["a player numbered 07", ["Alevín A", "2014", 6, [["Juan", "07", 1]]]],
    ["a team name of 41 characters", [name41, "", 6, []]],
    ["a category of 41 characters", ["Alevín A", name41, 6, []]],
    ["a player name of 41 characters", ["Alevín A", "", 6, [[name41, "7", 1]]]],
    ["a blank team name", ["", "", 6, []]],
    ["a team name of spaces", ["   ", "", 6, []]],
    ["a blank player name", ["Alevín A", "", 6, [["", "7", 1]]]],
    ["a team name with a space at the end", ["Alevín A ", "", 6, []]],
    ["a team name with a space at the start", [" Alevín A", "", 6, []]],
    ["a category with a space at the end", ["Alevín A", "2014 ", 6, []]],
    ["a category of spaces", ["Alevín A", "   ", 6, []]],
    [
      "a player name with a space at the end",
      ["Alevín A", "", 6, [["Ana ", "7", 1]]],
    ],
    [
      "a player name with a tab at the end",
      ["Alevín A", "", 6, [["Ana\t", "7", 1]]],
    ],
    ["a category with a line feed at the end", ["Alevín A", "2014\n", 6, []]],
    ["a team name with a non-breaking space", ["\u00a0Alevín A", "", 6, []]],
    ["a format of 5", ["Alevín A", "", 5, []]],
    ["a format that is a string", ["Alevín A", "", "6", []]],
    [
      "a player with a fourth element",
      ["Alevín A", "", 6, [["Juan", "7", 1, 0]]],
    ],
    ["an active value of 2", ["Alevín A", "", 6, [["Juan", "7", 2]]]],
    [
      "an active value that is true",
      ["Alevín A", "", 6, [["Juan", "7", true]]],
    ],
    ["a players value that is not an array", ["Alevín A", "", 6, "Juan"]],
    ["a null category", ["Alevín A", null, 6, []]],
    ["a top level that is an object", { name: "Alevín A" }],
    ["a top level that is null", null],
    [
      "a bad player after good ones",
      [
        "A",
        "",
        6,
        [
          ["Ana", "1", 1],
          ["Bea", "100", 1],
        ],
      ],
    ],
  ])("RF-121 E-085: %s is notATeam, nothing fixed or cut", (_label, value) => {
    expect(decodeTeamCode(codeOf(JSON.stringify(value)))).toEqual(NOT_A_TEAM);
  });

  it("RF-121 E-085 Q5: a null category written by hand is notATeam, and the empty string is a team", () => {
    expect(decodeTeamCode(codeOf('["Alevín A",null,6,[]]'))).toEqual(
      NOT_A_TEAM,
    );
    expect(decodeTeamCode(codeOf('["Alevín A",5,6,[]]'))).toEqual(NOT_A_TEAM);
    expect(decodeTeamCode(codeOf('["Alevín A",["2014"],6,[]]'))).toEqual(
      NOT_A_TEAM,
    );
    expect(decodeTeamCode(codeOf('["Alevín A","",6,[]]')).kind).toBe("team");
  });
});
