import { decodeTeamCode } from "@/domain/team-code-decode";
import type { SharedTeam } from "@/domain/team-code";
import {
  codeOf,
  teamPartOf,
  zlibCheck,
} from "../../tests/support/team-code-fixtures";
import {
  FROZEN_ACCENTS,
  FROZEN_CODES,
  FROZEN_EMPTY,
  FROZEN_SMALL,
} from "../../tests/support/team-code-v1-fixtures";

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

describe("decodeTeamCode, the version", () => {
  const rest = `${zlibCheck(GOOD_PART)}:${GOOD_PART}`;

  it.each([
    "0",
    "01",
    "1.0",
    "x",
    "",
    " 1",
    "1 ",
    "+1",
    "-1",
    "1e0",
    "0x1",
    "١",
    "02",
    "001",
    "010",
    "1a",
    "2a",
    "٢",
    "１",
    "NaN",
    "Infinity",
  ])("RF-121 E-084: the version %j is notATeam", (version) => {
    expect(decodeTeamCode(`PLANPER:${version}:${rest}`)).toEqual(NOT_A_TEAM);
  });

  it.each(["2", "3", "10", "99", "100", "12345678901234567890"])(
    "RF-122 E-086: the version %j is newerVersion",
    (version) => {
      expect(decodeTeamCode(`PLANPER:${version}:${rest}`)).toEqual(NEWER);
      expect(decodeTeamCode(`PLANPER:${version}:`)).toEqual(NEWER);
    },
  );

  it.each([
    "PLANPER:2",
    "PLANPER:3",
    "PLANPER:99",
    "PLANPER:12345678901234567890",
  ])(
    "RF-122 E-086 Q3: %s with no colon after the version is newerVersion",
    (text) => {
      expect(decodeTeamCode(text)).toEqual(NEWER);
    },
  );
});

describe("decodeTeamCode, the version is read first", () => {
  const garbage = "00000000:{not json";

  it("RF-122 E-086: version 2 with a wrong check value and invalid JSON is newerVersion; version 1 is notATeam", () => {
    expect(decodeTeamCode(`PLANPER:2:${garbage}`)).toEqual(NEWER);
    expect(decodeTeamCode(`PLANPER:1:${garbage}`)).toEqual(NOT_A_TEAM);
  });

  it("RF-122 E-086: a version 1 code with a fifth element in the team array is notATeam", () => {
    const part = '["Alevín A","2014",6,[],"future"]';
    expect(decodeTeamCode(codeOf(part))).toEqual(NOT_A_TEAM);
    expect(decodeTeamCode(`PLANPER:2:${zlibCheck(part)}:${part}`)).toEqual(
      NEWER,
    );
  });
});

describe("decodeTeamCode, the frozen version 1 codes", () => {
  it.each(FROZEN_CODES.map((f, i) => [i, f] as const))(
    "RF-122: frozen code %i decodes to the team written beside it",
    (_i, frozen) => {
      expect(decodeTeamCode(frozen.text)).toEqual({
        kind: "team",
        team: frozen.team,
      });
    },
  );

  it.each(FROZEN_CODES.map((f, i) => [i, f] as const))(
    "RF-122: the check value of frozen code %i is the CRC-32 of its team part, computed with zlib",
    (_i, frozen) => {
      expect(frozen.text.slice(0, 10)).toBe("PLANPER:1:");
      expect(frozen.text.slice(10, 18)).toBe(
        zlibCheck(teamPartOf(frozen.text)),
      );
    },
  );

  it("RF-122 E-067 E-094: the frozen texts are the ones of the plan: Juan and Luis, every accent, none", () => {
    expect(FROZEN_SMALL.text).toBe(ALEVIN_TEXT);
    expect(FROZEN_EMPTY.team.players).toEqual([]);
    expect(FROZEN_EMPTY.team.category).toBeNull();
    const accents = FROZEN_ACCENTS.text;
    for (const letter of "áéíóúüñÁÉÍÓÚÜÑ¿¡") expect(accents).toContain(letter);
  });
});

describe("decodeTeamCode, two readings", () => {
  it("RF-121: two decodes of a text give equal teams that are different objects", () => {
    const first = teamOf(ALEVIN_TEXT);
    const second = teamOf(ALEVIN_TEXT);
    expect(first).toEqual(second);
    expect(first).not.toBe(second);
    expect(first.players).not.toBe(second.players);
    expect(first.players[0]).not.toBe(second.players[0]);
  });

  it("RF-121: changing the first team does not change the second", () => {
    const first = teamOf(ALEVIN_TEXT);
    const second = teamOf(ALEVIN_TEXT);
    (first as { name: string }).name = "Otro";
    (first.players[0] as { name: string }).name = "Otro";
    expect(second.name).toBe("Alevín A");
    expect(second.players[0]?.name).toBe("Juan");
    expect(teamOf(ALEVIN_TEXT).name).toBe("Alevín A");
  });
});
