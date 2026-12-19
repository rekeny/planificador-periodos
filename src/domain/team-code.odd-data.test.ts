import { encodeTeamCode, type SharedTeam } from "@/domain/team-code";
import {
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

const AWKWARD_NAMES = [
  'comillas "dobles"',
  "barra \\ invertida",
  "barra / normal",
  "con\ttabulador",
  "con\nsalto de línea",
  "dos: puntos",
  "una, coma",
  "[corchetes]",
  "PLANPER:1:abcd1234:x",
  "emoji 😀",
  "cinco €",
  "Ñandú Ibáñez ¿¡",
];

describe("encodeTeamCode, odd data", () => {
  it("RF-114: names with quotes, backslashes, control characters, colons and brackets are JSON-escaped and parse back", () => {
    const team: SharedTeam = {
      name: AWKWARD_NAMES[0] as string,
      category: AWKWARD_NAMES[8] as string,
      defaultFormat: 8,
      players: AWKWARD_NAMES.map((name, i) =>
        player(name, String(i), i % 2 === 0),
      ),
    };
    const text = codeText(team);
    expect(text.startsWith("PLANPER:1:")).toBe(true);
    expect(text).not.toMatch(/[\n\r\t]/);
    const part = teamPartOf(text);
    expect(JSON.parse(part)).toEqual([
      team.name,
      team.category,
      8,
      AWKWARD_NAMES.map((name, i) => [name, String(i), i % 2 === 0 ? 1 : 0]),
    ]);
    expect(text.slice(10, 18)).toBe(zlibCheck(part));
  });

  it.each([
    ["\ud83d", "\\ud83d", 56],
    ["\ude00", "\\ude00", 56],
  ])(
    "RF-114: a name holding the lone surrogate %j is written as a %s escape of 6 ASCII bytes and the text is well-formed",
    (name, escape, bytes) => {
      const part = `["Alevín A","",6,[["${escape}","1",1]]]`;
      const text = codeText({
        name: "Alevín A",
        category: null,
        defaultFormat: 6,
        players: [player(name, "1")],
      });
      expect(text).toBe(`PLANPER:1:${zlibCheck(part)}:${part}`);
      expect(text).not.toMatch(/[\ud800-\udfff]/u);
      expect(Buffer.byteLength(text)).toBe(bytes);
      expect(
        new TextDecoder("utf-8", { fatal: true }).decode(Buffer.from(text)),
      ).toBe(text);
      expect(JSON.parse(teamPartOf(text))[3][0][0]).toBe(name);
    },
  );

  it("RF-116 E-093: 20 players with names of 40 «€» (120 bytes each) are tooLarge", () => {
    expect(Buffer.byteLength("€".repeat(40))).toBe(120);
    expect(encodeTeamCode(worstTeam(20, "€".repeat(40)))).toEqual({
      kind: "tooLarge",
    });
  });

  it("RF-116 E-093: 20 players with names of 20 emoji (40 UTF-16 units, 80 bytes) are a code of 2,030 bytes", () => {
    const emoji = "😀".repeat(20);
    expect(emoji).toHaveLength(40);
    expect(Buffer.byteLength(emoji)).toBe(80);
    const text = codeText(worstTeam(20, emoji));
    expect(Buffer.byteLength(text)).toBe(2030);
    expect(text).toBe(handBuiltText(worstTeam(20, emoji)));
  });

  it("RF-114: a check value below 0x10000000 keeps its leading zeros (8 digits)", () => {
    const team: SharedTeam = {
      ...ALEVIN,
      players: [player("Juan", "7"), player("Luis 1150", "00", false)],
    };
    const part = '["Alevín A","2014",6,[["Juan","7",1],["Luis 1150","00",0]]]';
    expect(zlibCheck(part)).toBe("000ae737");
    expect(encodeTeamCode(team)).toEqual({
      kind: "code",
      text: `PLANPER:1:000ae737:${part}`,
    });
  });

  it("RF-114 RF-117: the text never starts with planificadorperiodos: and always with PLANPER:1:, also for a team named like the import link", () => {
    const team: SharedTeam = {
      name: "planificadorperiodos://teams/import",
      category: null,
      defaultFormat: 6,
      players: [],
    };
    const text = codeText(team);
    expect(text).toBe(
      'PLANPER:1:936ca44b:["planificadorperiodos://teams/import","",6,[]]',
    );
    expect(text.startsWith("planificadorperiodos:")).toBe(false);
    expect(text.startsWith("PLANPER:1:")).toBe(true);
    expect(codeText(ALEVIN).startsWith("planificadorperiodos:")).toBe(false);
  });
});
