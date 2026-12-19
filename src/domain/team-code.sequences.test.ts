import { array, assert, constantFrom, property, record } from "fast-check";
import { encodeTeamCode, type SharedTeam } from "@/domain/team-code";
import {
  ACCENTED_40,
  ALEVIN,
  handBuiltText,
  player,
  teamPartOf,
  textOf,
  worstTeam,
  zlibCheck,
} from "../../tests/support/team-code-fixtures";

// Every expected text is written by hand or built in tests/support/team-code-fixtures.ts: check
// values come from zlib's CRC-32 and byte counts from Buffer.byteLength, never from the code under
// test (crc32, utf8Length).
const codeText = (team: SharedTeam): string => textOf(encodeTeamCode(team));

describe("encodeTeamCode, sequences", () => {
  it("RF-114 E-072: the same team encoded twice gives the same text", () => {
    expect(encodeTeamCode(ALEVIN)).toEqual(encodeTeamCode(ALEVIN));
    expect(codeText(ALEVIN)).toBe(codeText({ ...ALEVIN }));
  });

  it("RF-114 E-072: after adding Bea, 12 the text and its check value change", () => {
    const before = codeText(ALEVIN);
    const after = codeText({
      ...ALEVIN,
      players: [...ALEVIN.players, player("Bea", "12")],
    });
    expect(after).toBe(
      'PLANPER:1:e6afa7a4:["Alevín A","2014",6,[["Juan","7",1],["Luis","00",0],["Bea","12",1]]]',
    );
    expect(after).not.toBe(before);
    expect(after.slice(10, 18)).not.toBe(before.slice(10, 18));
  });

  it("RF-114 E-072: the same players in another order give another text", () => {
    const reversed = codeText({
      ...ALEVIN,
      players: [...ALEVIN.players].reverse(),
    });
    expect(reversed).toBe(
      'PLANPER:1:3f7591dd:["Alevín A","2014",6,[["Luis","00",0],["Juan","7",1]]]',
    );
    expect(reversed).not.toBe(codeText(ALEVIN));
  });
});

describe("encodeTeamCode properties", () => {
  const names = [
    "Ana",
    "Alevín A",
    "Ñandú Ibáñez ¿¡",
    ACCENTED_40,
    'a"b\\c/d:e,f[g]',
    '"'.repeat(40),
    "€".repeat(40),
    "😀".repeat(20),
    "PLANPER:1:abcd1234:x",
    "\ud83d",
    "tab\tlinea\n",
  ];
  const numbers = ["0", "1", "7", "12", "99", "00", "07"];
  const sharedPlayer = record({
    name: constantFrom(...names),
    number: constantFrom(...numbers),
    isActive: constantFrom(true, false),
  });
  const sharedTeam = record({
    name: constantFrom(...names),
    category: constantFrom<string | null>(null, "", "2014", ACCENTED_40),
    defaultFormat: constantFrom(4 as const, 6 as const, 8 as const),
    players: array(sharedPlayer, { maxLength: 24 }),
  });

  // The oracle: the plan's format, put together in the test with JSON.stringify and zlib's CRC-32.
  function reference(team: SharedTeam): string {
    const part = JSON.stringify([
      team.name,
      team.category ?? "",
      team.defaultFormat,
      team.players.map((p) => [p.name, p.number, p.isActive ? 1 : 0]),
    ]);
    return `PLANPER:1:${zlibCheck(part)}:${part}`;
  }

  it("RF-114 RF-116: the kind is code exactly when the text is 2,331 bytes or fewer, and a code is well formed", () => {
    assert(
      property(sharedTeam, (team) => {
        const expected = reference(team);
        const encoding = encodeTeamCode(team);
        expect(encoding.kind).toBe(
          Buffer.byteLength(expected) <= 2331 ? "code" : "tooLarge",
        );
        if (encoding.kind === "code") {
          expect(encoding.text).toBe(expected);
          expect(encoding.text.startsWith("PLANPER:1:")).toBe(true);
          expect(encoding.text).not.toMatch(/[\n\r]/);
          expect(encoding.text.slice(10, 18)).toBe(
            zlibCheck(teamPartOf(encoding.text)),
          );
        }
      }),
    );
  });

  it.each(Array.from({ length: 25 }, (_, count) => count))(
    "RF-114 RF-116: %i players with the longest names are a code when the text is 2,331 bytes or fewer and tooLarge otherwise",
    (count) => {
      const expected = handBuiltText(worstTeam(count));
      const encoding = encodeTeamCode(worstTeam(count));
      expect(encoding.kind).toBe(
        Buffer.byteLength(expected) <= 2331 ? "code" : "tooLarge",
      );
      if (encoding.kind === "code") expect(encoding.text).toBe(expected);
    },
  );
});
