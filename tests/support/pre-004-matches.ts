// The saved matches of the fixture of `pre-004-rows.ts`, with their call-ups and marks (T005,
// RF-145, RF-146). This file holds no test calls and imports nothing from `src/`. The IDs of the
// players are those of `pre-004-rows.ts`; match 4 belongs to the team that is deleted (team 3).
import type { MarkRow } from "./pre-004-rows";

// A call-up: player ID, the name and number the match kept (RF-019), the marks of the periods
// (S starter, s sub, . nothing) and, if the match went to overtime, those of the overtimes.
export type CallUp = readonly [
  player: number,
  name: string,
  number: string,
  periods: string,
  overtimes?: string,
];
export interface MatchSpec {
  id: number;
  teamId: number;
  format: number;
  date: string;
  time: string | null;
  names: readonly [home: string | null, away: string | null];
  notes: string | null;
  score: readonly [number, number] | null;
  overtimes: number;
  callUp: CallUp[];
}

export const MATCHES: MatchSpec[] = [
  {
    id: 1,
    teamId: 1,
    format: 6,
    date: "2026-10-17",
    time: "10:30",
    names: ["Alevín A", "CB Rivales"],
    notes: "Pista exterior",
    score: [48, 41],
    overtimes: 0,
    callUp: [
      [1, "Juan", "7", "SSsS.s"],
      [2, "Luis Ñoño", "10", "S.sSS."],
      [3, "Ana Garcia", "11", "sSS.sS"],
      [4, "Álvaro Pérez", "0", ".sS.SS"],
      [6, "Íñigo Úbeda", "12", "SsS.s."],
      [7, "Sofía Muñoz", "9", "..sSsS"],
    ],
  },
  {
    id: 2,
    teamId: 1,
    format: 6,
    date: "2026-11-07",
    time: null,
    names: ["Alevín A", "Ñandú BC"],
    notes: null,
    score: null,
    overtimes: 0,
    callUp: [
      [1, "Juan", "7", "SS..sS"],
      [2, "Luis Ñoño", "10", "sSSs.."],
      [4, "Álvaro Pérez", "0", "S.sSsS"],
      [5, "María José", "3", ".s.s.s"],
      [7, "Sofía Muñoz", "9", "s.SS.s"],
    ],
  },
  {
    id: 3,
    teamId: 1,
    format: 6,
    date: "2026-11-21",
    time: "18:00",
    names: ["Alevín A", "Águilas"],
    notes: "Dos prórrogas",
    score: [60, 58],
    overtimes: 2,
    callUp: [
      [1, "Juan", "7", "SSsS.s", "Ss"],
      [2, "Luis Ñoño", "10", "S.sSS.", "sS"],
      [3, "Ana García", "00", "sSS.sS", ".S"],
      [4, "Álvaro Pérez", "0", ".sS.SS", "S."],
      [6, "Íñigo Úbeda", "12", "SsS.s.", "sS"],
      [7, "Sofía Muñoz", "9", "..sSsS", "Ss"],
    ],
  },
  {
    id: 4,
    teamId: 3,
    format: 6,
    date: "2026-10-24",
    time: "09:00",
    names: ["Cadete C", "Rivales"],
    notes: null,
    score: [30, 52],
    overtimes: 0,
    callUp: [
      [15, "Marcos", "1", "SSSsss"],
      [16, "Elena", "2", "sssSSS"],
      [17, "Hugo", "3", "S.S.S."],
    ],
  },
  {
    id: 5,
    teamId: 2,
    format: 8,
    date: "2026-11-14",
    time: "09:00",
    names: [null, null],
    notes: null,
    score: null,
    overtimes: 0,
    callUp: [
      [8, "Juanito", "7", "SSsS.sSs"],
      [9, "Cristina Núñez", "4", "S.sSS.sS"],
      [10, "Óscar", "8", "sSS.sSS."],
      [12, "Éric", "6", ".sS.SSs."],
      [13, "Nuria", "00", "SsS.s.Ss"],
      [11, "Lucía Ibáñez", "11", "..sSsS.."],
    ],
  },
  {
    id: 6,
    teamId: 2,
    format: 4,
    date: "2026-12-05",
    time: "12:15",
    names: ["Infantil B", "Real Cantera"],
    notes: "Amistoso",
    score: [0, 0],
    overtimes: 1,
    callUp: [
      [8, "Juan", "7", "SSsS", "S"],
      [9, "Cristina Núñez", "4", "S.sS", "s"],
      [10, "Óscar", "8", "sSS.", "S"],
      [14, "Pau", "0", ".sSs", "."],
      [12, "Éric", "6", "SsS.", "s"],
    ],
  },
  {
    id: 7,
    teamId: 5,
    format: 6,
    date: "2026-12-12",
    time: "11:00",
    names: ["Alevín A (2)", "Colegio Sur"],
    notes: null,
    score: [33, 35],
    overtimes: 0,
    callUp: [
      [20, "Pablo Gómez", "5", "SSsS.s"],
      [21, "Irene Sáez", "6", "S.sSS."],
      [22, "Martín Vidal", "7", "sSS.sS"],
      [23, "Lola Vázquez", "8", ".sS.SS"],
      [24, "Dani Ruiz", "9", "SsS.s."],
    ],
  },
];

export function marksOf(
  entryId: number,
  kind: MarkRow["column_kind"],
  text: string,
): MarkRow[] {
  return [...text].flatMap((char, i) =>
    char === "."
      ? []
      : [
          {
            call_up_entry_id: entryId,
            column_kind: kind,
            column_number: i + 1,
            mark: char === "S" ? ("starter" as const) : ("sub" as const),
          },
        ],
  );
}
