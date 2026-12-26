// The rows of a database as the app of specs 001-003 leaves it (T005, RF-145, RF-146, E-122):
// the data `seedPre004` writes at the first schema. This file holds no test calls and imports
// nothing from `src/`. Every row has the columns of migration 0000, by the names SQLite gives
// them. IDs go up in the order written, as AUTOINCREMENT gives them; a team is deleted after it
// was written, so its rows leave gaps in every ID (team 3, players 15-18, match 4).
//
// The teams, in ID order: 1 «Alevín A», 2 «Infantil B» (each with a Juan 7), 3 deleted, 4 empty,
// 5 an imported copy of 1, 6 players created out of number order, 7 odd text, 8 repeated numbers
// and names, 9 the worst case of spec 003 (D86), 10 one player, 11 a name with spaces at its ends.

import { MATCHES, marksOf } from "./pre-004-matches";

export interface TeamRow {
  id: number;
  name: string;
  category: string | null;
  default_format: number;
}
export interface PlayerRow {
  id: number;
  team_id: number;
  name: string;
  number: string;
  is_active: 0 | 1;
}
export interface MatchRow {
  id: number;
  team_id: number;
  format: number;
  date: string;
  time: string | null;
  home_name: string | null;
  away_name: string | null;
  notes: string | null;
  home_score: number | null;
  away_score: number | null;
  overtime_count: number;
}
export interface EntryRow {
  id: number;
  match_id: number;
  player_id: number;
  player_name: string;
  player_number: string;
}
export interface MarkRow {
  call_up_entry_id: number;
  column_kind: "period" | "overtime";
  column_number: number;
  mark: "starter" | "sub";
}
export interface Pre004Rows {
  teams: TeamRow[];
  players: PlayerRow[];
  matches: MatchRow[];
  callUpEntries: EntryRow[];
  marks: MarkRow[];
}

/** The team that is written and then deleted, and the rows that went with it. */
export const DELETED_TEAM_ID = 3;

type Active = 0 | 1;
type Listed = readonly [
  teamId: number,
  name: string,
  number: string,
  active: Active,
];
type Short = readonly [name: string, number: string, active?: Active];
const team = (teamId: number, ...list: Short[]): Listed[] =>
  list.map(([name, number, active = 1]) => [teamId, name, number, active]);

/** 40 UTF-16 units of accented letters (2 bytes each in UTF-8), a different text for each `seed`. */
function accented(seed: number): string {
  const letters = "ÁÉÍÓÚÑáéíóúñüÜ";
  return Array.from({ length: 40 }, (_, k) => letters[(seed + k) % 14]).join(
    "",
  );
}

// In the order of the IDs: 1-7, 8-14, 15-18 (deleted), 19 (a player added later to team 1), 20-25...
const PLAYERS: Listed[] = [
  ...team(
    1,
    ["Juan", "7"],
    ["Luis Ñoño", "10"],
    ["Ana García", "00"],
    ["Álvaro Pérez", "0"],
    ["María José", "3", 0],
    ["Íñigo Úbeda", "12"],
    ["Sofía Muñoz", "9"],
  ),
  ...team(
    2,
    ["Juan", "7"],
    ["Cristina Núñez", "4"],
    ["Óscar", "8"],
    ["Lucía Ibáñez", "11", 0],
    ["Éric", "6"],
    ["Nuria", "00"],
    ["Pau", "0"],
  ),
  ...team(
    DELETED_TEAM_ID,
    ["Marcos", "1"],
    ["Elena", "2"],
    ["Hugo", "3"],
    ["Nora", "4"],
  ),
  ...team(1, ["Bea", "5", 0]),
  ...team(
    5,
    ["Pablo Gómez", "5"],
    ["Irene Sáez", "6"],
    ["Martín Vidal", "7", 0],
    ["Lola Vázquez", "8"],
    ["Dani Ruiz", "9"],
    ["Carmen Ortiz", "10", 0],
  ),
  ...team(6, ["Ramón", "9"], ["Sara", "2"], ["Tomás", "14"], ["Uxía", "00"]),
  ...team(
    7,
    ['Jaime "El Rápido"', "1"],
    ["O'Neil", "2"],
    ["Ana\\Luz", "3"],
    ["Emoji 🏀 Pau", "4"],
    ["Línea\nnueva", "5"],
    ["x'); DROP TABLE players;--", "6"],
    ["Zoë Ångström", "8", 0],
  ),
  ...team(8, ["Pepe", "7"], ["Paco", "7"], ["Rosa", "3"], ["Rosa", "3"]),
  ...Array.from({ length: 20 }, (_, i) =>
    team(9, [accented(i), String(i + 1)]),
  ).flat(),
  ...team(10, ["Único Jugador", "1"]),
  ...team(11, [" Luis ", "7"], ["Marta", "8"]),
];

const TEAMS: TeamRow[] = [
  { id: 1, name: "Alevín A", category: "Alevín", default_format: 6 },
  { id: 2, name: "Infantil B", category: "Infantil", default_format: 8 },
  { id: 3, name: "Cadete C", category: "Cadete", default_format: 6 },
  { id: 4, name: "Vacío", category: null, default_format: 4 },
  { id: 5, name: "Alevín A (2)", category: "Alevín", default_format: 6 },
  { id: 6, name: "Sin partidos", category: "Premini", default_format: 4 },
  { id: 7, name: "Raros 'q' \"d\" \\ 🏀", category: null, default_format: 6 },
  { id: 8, name: "Repetidos", category: "Benjamín", default_format: 6 },
  { id: 9, name: accented(3), category: accented(5), default_format: 8 },
  { id: 10, name: "Solo uno", category: "Prebenjamín", default_format: 4 },
  { id: 11, name: "Espacios", category: "Mini", default_format: 6 },
];

function writtenRows(): Pre004Rows {
  const matches: MatchRow[] = MATCHES.map((m) => ({
    id: m.id,
    team_id: m.teamId,
    format: m.format,
    date: m.date,
    time: m.time,
    home_name: m.names[0],
    away_name: m.names[1],
    notes: m.notes,
    home_score: m.score?.[0] ?? null,
    away_score: m.score?.[1] ?? null,
    overtime_count: m.overtimes,
  }));
  const calls = MATCHES.flatMap((m) =>
    m.callUp.map((c) => ({ match: m.id, call: c })),
  );
  return {
    teams: TEAMS.map((t) => ({ ...t })),
    players: PLAYERS.map(([team_id, name, number, is_active], i) => ({
      id: i + 1,
      team_id,
      name,
      number,
      is_active,
    })),
    matches,
    callUpEntries: calls.map(({ match, call }, i) => ({
      id: i + 1,
      match_id: match,
      player_id: call[0],
      player_name: call[1],
      player_number: call[2],
    })),
    marks: calls.flatMap(({ call }, i) => [
      ...marksOf(i + 1, "period", call[3]),
      ...marksOf(i + 1, "overtime", call[4] ?? ""),
    ]),
  };
}

/** What `seedPre004` writes, and what stays after the deleted team went (the rows it returns). */
export function buildPre004(): { written: Pre004Rows; kept: Pre004Rows } {
  const written = writtenRows();
  const gone = (teamId: number) => teamId === DELETED_TEAM_ID;
  const keptMatches = written.matches.filter((m) => !gone(m.team_id));
  const keptEntries = written.callUpEntries.filter((e) =>
    keptMatches.some((m) => m.id === e.match_id),
  );
  return {
    written,
    kept: {
      teams: written.teams.filter((t) => !gone(t.id)),
      players: written.players.filter((p) => !gone(p.team_id)),
      matches: keptMatches,
      callUpEntries: keptEntries,
      marks: written.marks.filter((k) =>
        keptEntries.some((e) => e.id === k.call_up_entry_id),
      ),
    },
  };
}
