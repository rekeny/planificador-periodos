import { assert, nat, property, tuple } from "fast-check";
import { decodeTeamCode } from "@/domain/team-code-decode";
import { encodeTeamCode } from "@/domain/team-code";
import { zlibCheck } from "../../tests/support/team-code-fixtures";
import {
  anyText,
  changeOneCharacter,
  changeOneHexDigit,
  expectedReading,
  referenceCode,
  validTeam,
} from "../../tests/support/team-code-arbitraries";

// The generator of valid teams is in tests/support/team-code-arbitraries.ts. The check values the
// properties expect come from zlib there (zlibCheck), never from the code under test.

describe("team code properties", () => {
  it("RF-114 RF-121: decode(encode(team)) is the same team whenever the team fits", () => {
    let runs = 0;
    let fitted = 0;
    assert(
      property(validTeam, (team) => {
        runs += 1;
        const encoding = encodeTeamCode(team);
        if (encoding.kind !== "code") return;
        fitted += 1;
        expect(decodeTeamCode(encoding.text)).toEqual({
          kind: "team",
          team: expectedReading(team),
        });
      }),
    );
    // Not vacuous: at least 30 % of the runs, whatever their number (1,000 in Jest, 100 in Stryker),
    // are teams that fit in one QR code and so were checked.
    expect(runs).toBeGreaterThan(0);
    expect(fitted).toBeGreaterThanOrEqual(runs * 0.3);
  });

  it("RF-114 RF-121: the text built here with the plan's format decodes to the same team", () => {
    assert(
      property(validTeam, (team) => {
        const text = referenceCode(team);
        if (Buffer.byteLength(text) > 2953) return;
        expect(decodeTeamCode(text)).toEqual({
          kind: "team",
          team: expectedReading(team),
        });
      }),
    );
  });

  it("RF-121: for any text, and for texts that start like a code, it never throws and is a team only for a right check", () => {
    assert(
      property(anyText, (text) => {
        const reading = decodeTeamCode(text);
        if (reading.kind !== "team") return;
        expect(text.startsWith("PLANPER:1:")).toBe(true);
        expect(text[18]).toBe(":");
        expect(text.slice(10, 18)).toBe(zlibCheck(text.slice(19)));
      }),
    );
  });

  it("RF-121 RF-122: a text that starts with a version above 1 is newerVersion or notATeam, never a team", () => {
    assert(
      property(anyText, (text) => {
        const reading = decodeTeamCode(
          text.replace("PLANPER:1:", "PLANPER:2:"),
        );
        expect(reading.kind).not.toBe("team");
      }),
    );
  });

  it("RF-121 E-084 E-085: one character of the team part changed to another of the same UTF-8 length is notATeam", () => {
    assert(
      property(validTeam, nat(), nat(), (team, position, pick) => {
        const text = referenceCode(team);
        if (Buffer.byteLength(text) > 2953) return;
        const part = text.slice(19);
        const changed = `${text.slice(0, 19)}${changeOneCharacter(part, position, pick)}`;
        expect(changed).not.toBe(text);
        expect(decodeTeamCode(changed)).toEqual({ kind: "notATeam" });
      }),
    );
  });

  it("RF-121 E-084: one hex digit of the check value changed is notATeam", () => {
    assert(
      property(validTeam, nat(), nat(), (team, position, pick) => {
        const text = referenceCode(team);
        if (Buffer.byteLength(text) > 2953) return;
        const check = changeOneHexDigit(text.slice(10, 18), position, pick);
        const changed = `PLANPER:1:${check}:${text.slice(19)}`;
        expect(changed).not.toBe(text);
        expect(decodeTeamCode(changed)).toEqual({ kind: "notATeam" });
      }),
    );
  });

  it("RF-121 E-084: any strict prefix of the code of a valid team is notATeam", () => {
    assert(
      property(validTeam, nat(), (team, cut) => {
        const text = referenceCode(team);
        const prefix = text.slice(0, cut % text.length);
        expect(decodeTeamCode(prefix)).toEqual({ kind: "notATeam" });
      }),
    );
  });

  it("RF-121: two codes joined in one text are notATeam", () => {
    assert(
      property(tuple(validTeam, validTeam), ([a, b]) => {
        const joined = `${referenceCode(a)}${referenceCode(b)}`;
        expect(decodeTeamCode(joined)).toEqual({ kind: "notATeam" });
      }),
    );
  });
});
