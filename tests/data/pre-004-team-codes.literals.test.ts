/// <reference types="node" />
// T005 (RF-146, RF-116, RF-017): what the frozen codes of `tests/support/pre-004-team-codes.ts`
// say, read against the rows of the fixture and not against the code that wrote them. Each literal
// has the shape of version 1, its check value is the CRC-32 of its payload computed here with
// `node:zlib`, and its payload is the team the seeded rows describe, in the order of the player IDs.
import { crc32 } from "node:zlib";
import { comparePlayers } from "@/domain/player-order";
import { fitsInOneQrCode } from "@/domain/qr-capacity";
import { decodeTeamCode } from "@/domain/team-code-decode";
import { pre004Rows } from "../support/pre-004-database";
import type { Pre004Rows } from "../support/pre-004-database";
import { PRE_004_TEAM_CODES } from "../support/pre-004-team-codes";

const rows = pre004Rows();
type Players = [string, string, number][];
type Payload = [string, string, number, Players];

const shape = /^PLANPER:1:([0-9a-f]{8}):([\s\S]*)$/;

/** The check value and the payload of a literal, with no help from the code under test. */
function partsOf(id: number): { check: string; payload: string } {
  const match = shape.exec(PRE_004_TEAM_CODES[id] ?? "");
  if (match === null) throw new Error(`team ${id}: not the shape of a code`);
  return { check: match[1] as string, payload: match[2] as string };
}

const payloadOf = (id: number): Payload => JSON.parse(partsOf(id).payload);
const teamNamed = (name: string) =>
  rows.teams.find((t) => t.name === name) as Pre004Rows["teams"][number];
const playersOf = (id: number) => rows.players.filter((p) => p.team_id === id);

/** The payload the rows of a team describe: players in ID order, the state as 1 or 0. */
function expectedPayload(id: number): Payload {
  const team = rows.teams.find(
    (t) => t.id === id,
  ) as Pre004Rows["teams"][number];
  return [
    team.name,
    team.category ?? "",
    team.default_format,
    playersOf(id).map((p) => [p.name, p.number, p.is_active]),
  ];
}

const TEAM_IDS = rows.teams.map((t) => [t.name, t.id] as const);

describe("the frozen codes are tied to the rows of the fixture", () => {
  it("RF-146: there is a code for every team of the fixture and for no other", () => {
    expect(Object.keys(PRE_004_TEAM_CODES).map(Number)).toEqual(
      rows.teams.map((t) => t.id),
    );
  });

  // S11
  it.each(TEAM_IDS)(
    "RF-146: the code of %s has a check value that is the CRC-32 of its payload and a payload that is the team the rows describe",
    (_name, id) => {
      const { check, payload } = partsOf(id);

      expect(
        crc32(Buffer.from(payload, "utf8")).toString(16).padStart(8, "0"),
      ).toBe(check);
      expect(payloadOf(id)).toEqual(expectedPayload(id));
    },
  );

  it.each(TEAM_IDS.filter(([name]) => name !== "Espacios"))(
    "RF-146: the code of %s decodes, with today's decodeTeamCode, to its team",
    (_name, id) => {
      const [name, category, format, players] = expectedPayload(id);

      expect(decodeTeamCode(PRE_004_TEAM_CODES[id] ?? "")).toEqual({
        kind: "team",
        team: {
          name,
          category: category === "" ? null : category,
          defaultFormat: format,
          players: players.map(([n, num, active]) => ({
            name: n,
            number: num,
            isActive: active === 1,
          })),
        },
      });
    },
  );

  it("RF-146: the code of «Espacios», whose player name has spaces at its ends, is not one another phone reads, as it is today", () => {
    expect(
      decodeTeamCode(PRE_004_TEAM_CODES[teamNamed("Espacios").id] ?? ""),
    ).toEqual({ kind: "notATeam" });
  });
});

describe("the frozen codes at the edges", () => {
  // S7
  it("RF-146 RF-116: the biggest team is the worst case of D86, and its code fits one QR code with little to spare", () => {
    const team = rows.teams.find((t) => t.name.length === 40);
    const id = team?.id as number;
    const code = PRE_004_TEAM_CODES[id] as string;

    expect(playersOf(id)).toHaveLength(20);
    expect([team?.name.length, team?.category?.length]).toEqual([40, 40]);
    expect(playersOf(id).every((p) => p.name.length === 40)).toBe(true);
    expect(fitsInOneQrCode(code)).toBe(true);
    expect(Buffer.byteLength(code, "utf8")).toBeGreaterThan(1900);
  });

  it("RF-146: a team with no players has the code with an empty list, and a team with one player has theirs", () => {
    expect(payloadOf(teamNamed("Vacío").id)[3]).toEqual([]);
    expect(payloadOf(teamNamed("Solo uno").id)[3]).toEqual([
      ["Único Jugador", "1", 1],
    ]);
  });

  // S8
  it("RF-146: the players of a code are in the order of their IDs, not in the order of their numbers", () => {
    const created = playersOf(teamNamed("Sin partidos").id);
    const listed = payloadOf(teamNamed("Sin partidos").id)[3].map((p) => p[1]);

    expect(listed).toEqual(["9", "2", "14", "00"]);
    expect(listed).toEqual(created.map((p) => p.number));
    expect([...created].sort(comparePlayers).map((p) => p.number)).not.toEqual(
      listed,
    );
  });

  it("RF-146: a team that was added a player later keeps ascending IDs with a gap, and the late player is last", () => {
    const ids = playersOf(teamNamed("Alevín A").id).map((p) => p.id);
    const listed = payloadOf(teamNamed("Alevín A").id)[3].map((p) => p[0]);

    expect(ids).toEqual([...ids].sort((a, b) => a - b));
    expect(
      Math.max(...ids.slice(1).map((id, i) => id - (ids[i] as number))),
    ).toBeGreaterThan(1);
    expect(listed.at(-1)).toBe("Bea");
  });

  // S9
  it("RF-017 RF-146: two active players with the same number, and two with the same name and number, are in their codes", () => {
    const players = payloadOf(teamNamed("Repetidos").id)[3];

    expect(players.filter((p) => p[1] === "7" && p[2] === 1)).toHaveLength(2);
    expect(players.filter((p) => p[0] === "Rosa" && p[1] === "3")).toHaveLength(
      2,
    );
  });

  // S10
  it("RF-146: text with quotes, a backslash, an emoji, a line feed and SQL, a null category and the numbers «00» and «0» are carried as written", () => {
    const odd = teamNamed("Raros 'q' \"d\" \\ 🏀");
    const names = payloadOf(odd.id)[3].map((p) => p[0]);

    expect(names).toEqual(
      expect.arrayContaining([
        'Jaime "El Rápido"',
        "O'Neil",
        "Ana\\Luz",
        "Emoji 🏀 Pau",
        "Línea\nnueva",
        "x'); DROP TABLE players;--",
      ]),
    );
    expect(PRE_004_TEAM_CODES[odd.id]).not.toContain("\n");
    expect(odd.category).toBeNull();
    expect(payloadOf(odd.id)[1]).toBe("");
    expect(payloadOf(teamNamed("Espacios").id)[3][0]?.[0]).toBe(" Luis ");
    const numbers = payloadOf(teamNamed("Alevín A").id)[3].map((p) => p[1]);
    expect(numbers).toEqual(expect.arrayContaining(["00", "0"]));
  });
});
