import { decodeTeamCode } from "@/domain/team-code-decode";
import type { SharedTeam } from "@/domain/team-code";
import { codeOf, teamPartOf } from "../../tests/support/team-code-fixtures";

// Texts are written by hand; check values are literals or come from zlib's CRC-32 (codeOf), never
// from the code under test. The decoder is a reader: it never fixes a value and never throws.
const NOT_A_TEAM = { kind: "notATeam" } as const;
const NEWER = { kind: "newerVersion" } as const;
const ALEVIN_TEXT =
  'PLANPER:1:b50e6dfe:["Alevín A","2014",6,[["Juan","7",1],["Luis","00",0]]]';
const GOOD_PART = teamPartOf(ALEVIN_TEXT);

function teamOf(text: string): SharedTeam {
  const reading = decodeTeamCode(text);
  if (reading.kind !== "team")
    throw new Error(`expected a team: ${reading.kind}`);
  return reading.team;
}

/** A valid version 1 code of exactly `bytes` bytes: ASCII names, so each character is one byte. */
function validCodeOfBytes(bytes: number): string {
  const make = (names: string[]): string =>
    codeOf(JSON.stringify(["Equipo", "", 6, names.map((n) => [n, "12", 1])]));
  const start = Math.floor((bytes - 70) / 51);
  const lengths = Array.from({ length: 40 }, (_, i) => i + 1);
  const pairs = lengths.flatMap((a) => lengths.map((b) => [a, b] as const));
  for (let full = start; full >= start - 3; full -= 1) {
    const names = Array.from({ length: full }, () => "a".repeat(40));
    const found = pairs
      .map(([a, b]) => make([...names, "b".repeat(a), "c".repeat(b)]))
      .find((text) => Buffer.byteLength(text) === bytes);
    if (found) return found;
  }
  throw new Error(`no fixture of ${bytes} bytes`);
}

describe("decodeTeamCode, a team", () => {
  it("RF-114 RF-121 E-067: the code of the plan's example is a team with its players in order", () => {
    expect(decodeTeamCode(ALEVIN_TEXT)).toEqual({
      kind: "team",
      team: {
        name: "Alevín A",
        category: "2014",
        defaultFormat: 6,
        players: [
          { name: "Juan", number: "7", isActive: true },
          { name: "Luis", number: "00", isActive: false },
        ],
      },
    });
  });

  it("RF-114 E-094: a team with no players and no category is a team with players [] and category null", () => {
    expect(decodeTeamCode('PLANPER:1:b164e806:["Benjamín C","",6,[]]')).toEqual(
      {
        kind: "team",
        team: {
          name: "Benjamín C",
          category: null,
          defaultFormat: 6,
          players: [],
        },
      },
    );
  });

  it("RF-121 RF-125 E-074: repeated numbers, repeated names and 200 players are a team", () => {
    const players = Array.from({ length: 200 }, () => ["Ana", "7", 1]);
    const text = codeOf(JSON.stringify(["Alevín A", "", 6, players]));
    expect(Buffer.byteLength(text)).toBeLessThanOrEqual(2953);
    expect(teamOf(text).players).toHaveLength(200);
    expect(teamOf(text).players[199]).toEqual({
      name: "Ana",
      number: "7",
      isActive: true,
    });
  });

  it.each([" (0)", " (1)", " (2)", " (10)"])(
    "RF-121 Q2: a team, a category and a player ending in %j come back unchanged",
    (ending) => {
      const name = `Alevín A${ending}`;
      const text = codeOf(
        JSON.stringify([name, `2014${ending}`, 6, [[`Juan${ending}`, "7", 1]]]),
      );
      expect(teamOf(text)).toEqual({
        name,
        category: `2014${ending}`,
        defaultFormat: 6,
        players: [{ name: `Juan${ending}`, number: "7", isActive: true }],
      });
    },
  );

  it("RF-121 E-085: a name with a proper surrogate pair, written as an escape, is a team", () => {
    const text = codeOf('["\\ud83d\\ude00","",6,[]]');
    expect(teamOf(text).name).toBe("😀");
  });
});

describe("decodeTeamCode, not a team", () => {
  it.each([
    ["a web address", "https://www.example.com/planificador?team=1"],
    ["the app's own scheme", "planificadorperiodos://teams/import"],
    ["an empty text", ""],
    ["a word", "hola"],
    ["the prefix without the colon", "PLANPER"],
    ["the prefix alone", "PLANPER:"],
    ["the prefix and a colon", "PLANPER::"],
    ["a version alone", "PLANPER:1"],
    ["a version and a colon", "PLANPER:1:"],
    ["a version and a check", "PLANPER:1:b50e6dfe"],
    ["the prefix of a team name", `Equipo ${ALEVIN_TEXT}`],
    ["a JSON array", GOOD_PART],
  ])("RF-121 E-084: %s is notATeam", (_label, text) => {
    expect(decodeTeamCode(text)).toEqual(NOT_A_TEAM);
  });

  it.each([
    ["a good check and team", ALEVIN_TEXT.replace("PLANPER:1", "PLANPER:2")],
    ["a wrong check value", `PLANPER:2:00000000:${GOOD_PART}`],
    ["invalid JSON", "PLANPER:2:b50e6dfe:[[[nothing"],
    ["nothing after the colon", "PLANPER:2:"],
    ["a short rest", "PLANPER:2:x"],
    ["a version 99", "PLANPER:99:x"],
  ])(
    "RF-122 E-086: version 2 or 99 with %s is newerVersion",
    (_label, text) => {
      expect(decodeTeamCode(text)).toEqual(NEWER);
    },
  );
});

describe("decodeTeamCode, size", () => {
  it("RF-121 E-084: a valid code of exactly 2,953 bytes is a team and one of 2,954 is notATeam", () => {
    const edge = validCodeOfBytes(2953);
    expect(Buffer.byteLength(edge)).toBe(2953);
    expect(teamOf(edge).name).toBe("Equipo");
    const over = validCodeOfBytes(2954);
    expect(Buffer.byteLength(over)).toBe(2954);
    expect(decodeTeamCode(over)).toEqual(NOT_A_TEAM);
  });

  it("RF-122 E-084 E-086: the length is checked first: version 2 of 2,954 bytes is notATeam and of 2,953 is newerVersion", () => {
    expect(decodeTeamCode(`PLANPER:2:${"x".repeat(2944)}`)).toEqual(NOT_A_TEAM);
    expect(decodeTeamCode(`PLANPER:2:${"x".repeat(2943)}`)).toEqual(NEWER);
  });

  it("RF-121 E-084: the limit counts bytes, not characters", () => {
    const accented = (n: number): string => `PLANPER:2:${"á".repeat(n)}`;
    expect(Buffer.byteLength(accented(1500))).toBe(3010);
    expect(accented(1500)).toHaveLength(1510);
    expect(decodeTeamCode(accented(1500))).toEqual(NOT_A_TEAM);
    expect(decodeTeamCode(accented(1472))).toEqual(NOT_A_TEAM);
    expect(decodeTeamCode(`${accented(1471)}x`)).toEqual(NEWER);
    expect(decodeTeamCode("á".repeat(1500))).toEqual(NOT_A_TEAM);
  });
});
