// T009: the codes `qrModules` draws are read back with jsQR, an independent decoder, and must give
// exactly the text that went in, accents included (RF-114 E-067, RF-116 E-092). The expected bytes
// always come from `Buffer.from(text, "utf8")`, never from `qrModules`. A library that keeps only
// the low byte of each character (the default of qrcode-generator 1.x) reads «Ñúñez» as other
// letters: the accent tests are the ones that find it. `@/ui/qr-matrix` does not exist yet.
import { qrModules } from "@/ui/qr-matrix";
import {
  readModules,
  sideOfVersion,
  smallestVersionAtM,
} from "../../tests/support/qr-reading";
import {
  ORDINARY_D86_TEAM,
  USUAL_TEAM,
  handBuiltText,
  player,
  teamOfBytes,
  worstTeam,
} from "../../tests/support/team-code-fixtures";

/** Drawing and reading a version 40 code takes about a third of a second; a loaded machine, seconds. */
const SLOW = 60_000;

/** Draws `text`, reads it back and checks the bytes, the string and the size. Returns the version. */
function expectReadsBack(text: string): { version: number; side: number } {
  const modules = qrModules(text);
  expect(modules).not.toBeNull();
  const read = modules === null ? null : readModules(modules);
  expect(read).not.toBeNull();
  if (modules === null || read === null) throw new Error("unreachable");
  const bytes = Buffer.from(text, "utf8");
  expect(read.bytes).toEqual([...bytes]);
  expect(read.text).toBe(text);
  expect(read.version).toBe(smallestVersionAtM(bytes.length));
  expect(modules).toHaveLength(sideOfVersion(read.version));
  return { version: read.version, side: modules.length };
}

describe("round trip: the capacity fixtures", () => {
  it("RF-114 E-067: the usual team (14 players) is read back byte for byte, in version 17 (85 modules)", () => {
    const text = handBuiltText(USUAL_TEAM);
    expect(Buffer.byteLength(text)).toBe(461);
    expect(expectReadsBack(text)).toEqual({ version: 17, side: 85 });
  });

  it("RF-116 E-092: the ordinary D86 team (20 players, accents in every name) is read back exactly, in version 29 (133 modules)", () => {
    const text = handBuiltText(ORDINARY_D86_TEAM);
    expect(Buffer.byteLength(text)).toBe(1251);
    expect(expectReadsBack(text)).toEqual({ version: 29, side: 133 });
  });

  it(
    "RF-116 E-092: the D86 absolute worst (2,030 bytes) is read back exactly, in version 38 (169 modules)",
    () => {
      const text = handBuiltText(worstTeam(20));
      expect(Buffer.byteLength(text)).toBe(2030);
      expect(expectReadsBack(text)).toEqual({ version: 38, side: 169 });
    },
    SLOW,
  );

  it(
    "RF-116 E-093: the largest team that fits, of 2,331 bytes, is read back exactly in version 40 (177 modules)",
    () => {
      const text = handBuiltText(teamOfBytes(2331));
      expect(Buffer.byteLength(text)).toBe(2331);
      expect(expectReadsBack(text)).toEqual({ version: 40, side: 177 });
    },
    SLOW,
  );

  it(
    "RF-116 E-092: 23 players like the absolute worst (2,306 bytes) are read back exactly",
    () => {
      const text = handBuiltText(worstTeam(23));
      expect(Buffer.byteLength(text)).toBe(2306);
      expectReadsBack(text);
    },
    SLOW,
  );

  it("RF-114: a team with no players and no category is read back", () => {
    const text = handBuiltText({
      name: "A",
      category: null,
      defaultFormat: 4,
      players: [],
    });
    expectReadsBack(text);
  });
});

describe("round trip: accents and other characters", () => {
  it("RF-114 E-067: «Ñúñez» is the bytes c3 91 c3 ba c3 b1 65 7a, not the low byte of each letter", () => {
    const modules = qrModules("Ñúñez");
    const read = modules === null ? null : readModules(modules);
    expect(read?.bytes).toEqual([
      0xc3, 0x91, 0xc3, 0xba, 0xc3, 0xb1, 0x65, 0x7a,
    ]);
    expect(read?.text).toBe("Ñúñez");
  });

  it("RF-114 E-067: a team with every Spanish accent, ñ, ü, ¿, ¡ and the capitals is read back letter for letter", () => {
    const names = [
      "Ñúñez Peña",
      "Ángel Éder Ibáñez",
      "Óscar Úbeda Güell",
      "¿Qué? ¡Sí!",
      "áéíóúüñ ÁÉÍÓÚÜÑ",
      "Ünal Ñoño",
    ];
    const text = handBuiltText({
      name: "Alevín «Ñandú» ¿B?",
      category: "Benjamín ¡2015!",
      defaultFormat: 8,
      players: names.map((name, i) => player(name, String(i + 7))),
    });
    expect(text).toContain("Ñúñez Peña");
    expectReadsBack(text);
  });

  it.each([
    ["the euro sign", "Café €uro 5€"],
    ["an emoji", "Equipo 🏀 A"],
    ["an emoji and the euro sign among accents", "Ñoño 😀 €50 ¿Sí? 🏀🏀"],
    ["characters of one, two, three and four bytes in a team", "aé€😀"],
  ])(
    "RF-114 E-067: %s is read back letter for letter in a whole team",
    (_, name) => {
      const text = handBuiltText({
        name,
        category: name,
        defaultFormat: 6,
        players: [player(name, "1"), player(`${name} 2`, "2", false)],
      });
      expectReadsBack(text);
    },
  );

  it.each([
    ["every accent of Spanish", "áéíóúüñÁÉÍÓÚÜÑ¿¡"],
    ["a character of three bytes", "€"],
    ["a character of four bytes", "🏀"],
    ["the Latin-1 range, where one byte is enough", "ÿÀ¡£"],
    ["a character above 255 whose low byte is a letter", "ŝ"],
    ["a name of 40 accented letters", "Ñ".repeat(40)],
  ])("RF-114: the bare text of %s is read back", (_, text) => {
    expectReadsBack(text);
  });
});

describe("round trip: odd characters", () => {
  it.each([
    ["a backslash", "a\\b"],
    ["a double quote", 'Equipo "A"'],
    ["a line feed", "uno\ndos"],
    ["a tab and a carriage return", "uno\tdos\r\ntres"],
    ["the prefix of a code", "PLANPER:1:"],
    ["a whole code", 'PLANPER:1:cbf43926:["Alevín","2014",6,[["Juan","7",1]]]'],
    ["an emoji", "🏀"],
    ["the euro sign", "€"],
    ["JSON escapes written out", String.raw`["a\"b","c\\d","\u00f1"]`],
  ])("RF-114: a text with %s is read back exactly", (_, text) => {
    expectReadsBack(text);
  });

  it("RF-114: two codes of the same text give equal matrices", () => {
    const text = handBuiltText(USUAL_TEAM);
    expect(qrModules(text)).toEqual(qrModules(text));
  });
});
