import {
  TEAM_CODE_PREFIX,
  TEAM_CODE_VERSION,
  encodeTeamCode,
  type SharedTeam,
} from "@/domain/team-code";
import {
  ALEVIN,
  CAPACITY_BYTES,
  handBuiltText,
  player,
  teamOfBytes,
  ORDINARY_D86_TEAM,
  USUAL_TEAM,
  deepFreeze,
  teamPartOf,
  textOf,
  worstTeam,
} from "../../tests/support/team-code-fixtures";

// Every expected text is written by hand or built in tests/support/team-code-fixtures.ts: check
// values come from zlib's CRC-32 and byte counts from Buffer.byteLength, never from the code under
// test (crc32, utf8Length).
const codeText = (team: SharedTeam): string => textOf(encodeTeamCode(team));

describe("encodeTeamCode, happy path", () => {
  it("RF-114: the prefix is PLANPER: and the version is 1", () => {
    expect(TEAM_CODE_PREFIX).toBe("PLANPER:");
    expect(TEAM_CODE_VERSION).toBe(1);
  });

  it("RF-114 E-067: «Alevín A», «2014», 6, Juan «7» active and Luis «00» deactivated are exactly the text of the plan", () => {
    expect(encodeTeamCode(ALEVIN)).toEqual({
      kind: "code",
      text: 'PLANPER:1:b50e6dfe:["Alevín A","2014",6,[["Juan","7",1],["Luis","00",0]]]',
    });
  });

  it("RF-114 E-067 E-073: Juan 7 active is 1, Ana 7 and Luis 00 deactivated are 0", () => {
    const team: SharedTeam = {
      ...ALEVIN,
      players: [
        player("Juan", "7"),
        player("Ana", "7", false),
        player("Luis", "00", false),
      ],
    };
    expect(encodeTeamCode(team)).toEqual({
      kind: "code",
      text: 'PLANPER:1:bebb03ae:["Alevín A","2014",6,[["Juan","7",1],["Ana","7",0],["Luis","00",0]]]',
    });
  });

  it("RF-114 E-067 E-073: the players keep the order given (12, 3, 7 stays 12, 3, 7)", () => {
    const team: SharedTeam = {
      ...ALEVIN,
      players: [player("Juan", "12"), player("Ana", "3"), player("Luis", "7")],
    };
    expect(encodeTeamCode(team)).toEqual({
      kind: "code",
      text: 'PLANPER:1:377a29e9:["Alevín A","2014",6,[["Juan","12",1],["Ana","3",1],["Luis","7",1]]]',
    });
  });

  it.each([
    [4 as const, 'PLANPER:1:cba4bb66:["Benjamín C","",4,[]]'],
    [6 as const, 'PLANPER:1:b164e806:["Benjamín C","",6,[]]'],
    [8 as const, 'PLANPER:1:0e545667:["Benjamín C","",8,[]]'],
  ])(
    'RF-114 E-094: «Benjamín C» with no players and a null category is a code with `""` and format %i',
    (defaultFormat, text) => {
      const team: SharedTeam = {
        name: "Benjamín C",
        category: null,
        defaultFormat,
        players: [],
      };
      expect(encodeTeamCode(team)).toEqual({ kind: "code", text });
    },
  );

  it("RF-114 E-094: an empty category is written like a null one", () => {
    const empty: SharedTeam = {
      name: "Benjamín C",
      category: "",
      defaultFormat: 6,
      players: [],
    };
    expect(encodeTeamCode(empty)).toEqual({
      kind: "code",
      text: 'PLANPER:1:b164e806:["Benjamín C","",6,[]]',
    });
  });

  it("RF-114 E-070: nothing else travels: extra fields at run time give the same text", () => {
    const withExtras = {
      ...ALEVIN,
      id: 7,
      matches: [{ id: 1, opponent: "Cadete B" }],
      createdAt: "2026-12-18T10:00:00.000Z",
      players: [
        { ...ALEVIN.players[0], id: 41, teamId: 7 },
        { ...ALEVIN.players[1], id: 42, teamId: 7 },
      ],
    } as unknown as SharedTeam;
    const text = codeText(withExtras);
    expect(text).toBe(codeText(ALEVIN));
    expect(text).not.toContain("Cadete B");
    expect(text).not.toContain("createdAt");
    const parsed = JSON.parse(teamPartOf(text));
    expect(parsed).toHaveLength(4);
    for (const entry of parsed[3]) expect(entry).toHaveLength(3);
  });
});

describe("encodeTeamCode, boundaries", () => {
  it("RF-116 E-092: the D86 absolute worst team is a code of exactly 2,030 bytes", () => {
    const encoding = encodeTeamCode(worstTeam(20));
    expect(encoding.kind).toBe("code");
    const text = codeText(worstTeam(20));
    expect(Buffer.byteLength(text)).toBe(2030);
    expect(text).toBe(handBuiltText(worstTeam(20)));
  });

  it("RF-116 E-093: 23 such players are a code of 2,306 bytes", () => {
    const text = codeText(worstTeam(23));
    expect(Buffer.byteLength(text)).toBe(2306);
    expect(text).toBe(handBuiltText(worstTeam(23)));
  });

  it("RF-116 E-093: 24 such players (2,398 bytes) are tooLarge", () => {
    expect(Buffer.byteLength(handBuiltText(worstTeam(24)))).toBe(2398);
    expect(encodeTeamCode(worstTeam(24))).toEqual({ kind: "tooLarge" });
  });

  it("RF-116 E-093: a text of exactly 2,331 bytes is a code and one of 2,332 is tooLarge", () => {
    expect(CAPACITY_BYTES).toBe(2331);
    expect(Buffer.byteLength(handBuiltText(teamOfBytes(2331)))).toBe(2331);
    const text = codeText(teamOfBytes(2331));
    expect(Buffer.byteLength(text)).toBe(2331);
    expect(Buffer.byteLength(handBuiltText(teamOfBytes(2332)))).toBe(2332);
    expect(encodeTeamCode(teamOfBytes(2332))).toEqual({ kind: "tooLarge" });
  });
});

describe("encodeTeamCode, outside the rules", () => {
  it("RF-114 RF-125 E-074: two active players with number 7 are both encoded as they are", () => {
    const team: SharedTeam = {
      ...ALEVIN,
      players: [player("Juan", "7"), player("Ana", "7")],
    };
    expect(encodeTeamCode(team)).toEqual({
      kind: "code",
      text: 'PLANPER:1:6e6d2e46:["Alevín A","2014",6,[["Juan","7",1],["Ana","7",1]]]',
    });
  });
});

describe("encodeTeamCode, mistakes", () => {
  it("RF-114: a deep-frozen team goes in, nothing throws and the team is unchanged", () => {
    const frozen = deepFreeze({
      ...ALEVIN,
      players: ALEVIN.players.map((p) => ({ ...p })),
    });
    expect(() => encodeTeamCode(frozen)).not.toThrow();
    expect(encodeTeamCode(frozen)).toEqual(encodeTeamCode(ALEVIN));
    expect(frozen).toEqual(ALEVIN);
    expect(Object.isFrozen(frozen)).toBe(true);
  });

  it("RF-114 RF-116: a team that does not fit also leaves its frozen argument alone", () => {
    const frozen = deepFreeze(worstTeam(24));
    expect(encodeTeamCode(frozen)).toEqual({ kind: "tooLarge" });
    expect(frozen).toEqual(worstTeam(24));
  });

  it("RF-116: the ordinary D86 team (20 players, 5 accents per name, numbers 1 to 20) is a code of the 1,251 bytes measured", () => {
    const expected = handBuiltText(ORDINARY_D86_TEAM);
    expect(Buffer.byteLength(expected)).toBe(1251);
    const text = codeText(ORDINARY_D86_TEAM);
    expect(Buffer.byteLength(text)).toBe(1251);
    expect(text).toBe(expected);
  });

  it("RF-116: the usual team (14 players) is a code of the 461 bytes measured", () => {
    const expected = handBuiltText(USUAL_TEAM);
    expect(Buffer.byteLength(expected)).toBe(461);
    const text = codeText(USUAL_TEAM);
    expect(Buffer.byteLength(text)).toBe(461);
    expect(text).toBe(expected);
  });
});
