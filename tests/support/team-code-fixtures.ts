// Fixtures of the team code tests (T004). This file holds no test calls. Every expected value is
// built here without `encodeTeamCode`, `crc32`, `utf8Bytes` or `utf8Length`: the text is put together
// by hand, the check value comes from zlib's CRC-32 and byte counts from `Buffer.byteLength`.
import { crc32 } from "node:zlib";
import type {
  SharedPlayer,
  SharedTeam,
  TeamCodeEncoding,
} from "@/domain/team-code";

/** Characters before the team part of a version 1 code: `PLANPER:1:` and 8 hex digits and a colon. */
export const CODE_HEAD_LENGTH = "PLANPER:1:".length + 8 + 1;

/** What one QR code holds (version 40, level M), written here so the fixtures do not import it. */
export const CAPACITY_BYTES = 2331;

/** The check value of a team part: zlib's CRC-32 of its UTF-8 bytes, as 8 lower-case hex digits. */
export function zlibCheck(teamPart: string): string {
  return crc32(Buffer.from(teamPart, "utf8")).toString(16).padStart(8, "0");
}

/** The whole text of a version 1 code for a given team part. */
export function codeOf(teamPart: string): string {
  return `PLANPER:1:${zlibCheck(teamPart)}:${teamPart}`;
}

/** The team part of a code text, taken after the third colon. */
export function teamPartOf(text: string): string {
  return text.slice(CODE_HEAD_LENGTH);
}

export function player(
  name: string,
  number: string,
  isActive = true,
): SharedPlayer {
  return { name, number, isActive };
}

/**
 * The text of a team, put together by hand. Only for names with no quote, backslash or control
 * character, which JSON would escape: every name of the capacity fixtures is of that kind.
 */
export function handBuiltText(team: SharedTeam): string {
  const players = team.players
    .map((p) => `["${p.name}","${p.number}",${p.isActive ? 1 : 0}]`)
    .join(",");
  return codeOf(
    `["${team.name}","${team.category ?? ""}",${team.defaultFormat},[${players}]]`,
  );
}

/** 40 accented letters (80 bytes in UTF-8), the D86 worst case for a name. */
export const ACCENTED_40 = "áéíóúüñÁÉÍÓÚÜÑ¿¡".repeat(3).slice(0, 40);

/**
 * The D86 team: the team name, the category and every player name are `name` (40 accented letters
 * unless told otherwise), every number has two digits and every player is active.
 */
export function worstTeam(playerCount: number, name = ACCENTED_40): SharedTeam {
  return {
    name,
    category: name,
    defaultFormat: 6,
    players: Array.from({ length: playerCount }, () => player(name, "12")),
  };
}

/**
 * A worst-case team of 20 players whose text is exactly `targetBytes` long: the category is made
 * of ASCII letters and its length is found from the hand-built text.
 */
export function teamOfBytes(targetBytes: number): SharedTeam {
  const base = { ...worstTeam(20), category: "" };
  const missing = targetBytes - Buffer.byteLength(handBuiltText(base));
  return { ...base, category: "a".repeat(missing) };
}

/** The ordinary D86 team: 20 players, names and category of 40 characters with 5 accents each. */
const ORDINARY_STEM = "Álvaro Núñez Pérez Gómez de la Cruz ";
function ordinaryName(index: number): string {
  return `${ORDINARY_STEM}${String.fromCharCode(97 + index)}`.padEnd(40, "z");
}
export const ORDINARY_D86_TEAM: SharedTeam = {
  name: ordinaryName(20),
  category: ordinaryName(21),
  defaultFormat: 6,
  // Numbers 1 to 20: nine of one digit and eleven of two.
  players: Array.from({ length: 20 }, (_, i) =>
    player(ordinaryName(i), String(i + 1)),
  ),
};

/** A usual team: 14 players with names of about 18 characters and one accent each. */
export const USUAL_TEAM: SharedTeam = {
  name: "Alevín A",
  category: "2014",
  defaultFormat: 6,
  players: [
    ["Sergio Pérez Gil", "4"],
    ["Martín Lopez Ruiz", "5"],
    ["Adrián Soto Vega", "6"],
    ["Hugo Núñez Calvo", "7"],
    ["Iván Romero Mora", "8"],
    ["Álex Castillo Rey", "9"],
    ["Pablo Giménez Cano", "10"],
    ["Daniel Ortiz Lara", "11"],
    ["Rubén Molina Pozo", "12"],
    ["Marcos Iglesias Sanz", "13"],
    ["Lucas Hernández Gil", "14"],
    ["Diego Cabrera Ríos", "15"],
    ["Nicolás Prieto Luna", "16"],
    ["Mario Santos Nieto", "17"],
  ].map(([name, number]) => player(name as string, number as string)),
};

/** Freezes the value and everything inside it, so any write to it throws in strict mode. */
export function deepFreeze<T>(value: T): T {
  if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const inner of Object.values(value)) deepFreeze(inner);
  }
  return value;
}

/** The text of an encoding that must be a code. */
export function textOf(encoding: TeamCodeEncoding): string {
  if (encoding.kind !== "code") throw new Error("expected a code");
  return encoding.text;
}

/** «Alevín A», «2014», 6 periods, Juan «7» active and Luis «00» deactivated (E-067). */
export const ALEVIN: SharedTeam = {
  name: "Alevín A",
  category: "2014",
  defaultFormat: 6,
  players: [player("Juan", "7"), player("Luis", "00", false)],
};
