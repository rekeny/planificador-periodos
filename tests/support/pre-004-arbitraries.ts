// Random databases as they were before spec 004 (T010, RF-145, RF-146, E-122): the generator of the
// property tests of the upgrade. This file holds no test calls. Like `pre-004-database.ts`, it
// writes with parameterised raw SQL on a database at the first schema (migration 0000 only) and
// imports nothing from `@/data/schema` or a repository, so it still compiles after `players` loses
// `team_id` and `is_active`.
//
// A world is `written` (every row, IDs going up in the order written, as AUTOINCREMENT gives them)
// and `kept` (what is left once the teams marked as deleted are gone, with their players, matches,
// call-ups and marks). The gaps in the IDs and the largest ID of a deleted team come from there.
import {
  array,
  constant,
  constantFrom,
  integer,
  boolean,
  oneof,
  option,
  record,
  string,
  tuple,
  type Arbitrary,
} from "fast-check";
import type {
  EntryRow,
  MarkRow,
  MatchRow,
  PlayerRow,
  Pre004Rows,
  TeamRow,
} from "./pre-004-rows";

export interface Pre004World {
  written: Pre004Rows;
  kept: Pre004Rows;
}

export interface RawWorld {
  teams: {
    name: string;
    category: string | null;
    format: 4 | 6 | 8;
    deleted: boolean;
  }[];
  players: { team: number; name: string; number: string; active: 0 | 1 }[];
  matches: {
    team: number;
    format: 4 | 6 | 8;
    date: string;
    time: string | null;
    homeName: string | null;
    awayName: string | null;
    notes: string | null;
    scores: readonly [number, number] | null;
    overtimes: number;
  }[];
  entries: {
    match: number;
    player: number;
    name: string | null;
    number: string | null;
  }[];
  marks: {
    entry: number;
    overtime: boolean;
    column: number;
    starter: boolean;
  }[];
}

/** The text the forms and the import accept, with the odd cases that made trouble in specs 001-003. */
const NAMES = [
  "Juan",
  "Rosa",
  "Ana",
  "O'Neil",
  'Jaime "El Rápido"',
  "Ana\\Luz",
  "Emoji 🏀 Pau",
  "Línea\nnueva",
  "x'); DROP TABLE players;--",
  " Luis ",
  "Zoë Ångström",
  "🏀".repeat(20),
  "Á".repeat(40),
];
const UNITS = [..."abcxyz áéñÜ0123456789'\"\\;%_\n"].concat("🏀", "ñ");
const textOf = (unit: Arbitrary<string>, max: number): Arbitrary<string> =>
  string({ unit, minLength: 1, maxLength: max });
export const text40: Arbitrary<string> = oneof(
  { weight: 3, arbitrary: constantFrom(...NAMES) },
  { weight: 1, arbitrary: textOf(constantFrom(...UNITS), 40) },
);
export const shortNumber: Arbitrary<string> = oneof(
  { weight: 3, arbitrary: constantFrom("0", "00", "7", "10", "99") },
  { weight: 1, arbitrary: textOf(constantFrom(..."0123456789a-"), 3) },
);

const format = constantFrom<4 | 6 | 8>(4, 6, 8);
const rare = oneof(
  { weight: 3, arbitrary: constant(false) },
  { weight: 1, arbitrary: constant(true) },
);
const index = integer({ min: 0, max: 1000 });

/**
 * The raw data of a random old database: 0 to 4 teams that stay, 0 to 2 that are deleted, 0 to 30
 * players. Names, categories and numbers come from `text` and `number`.
 */
export function rawWorldOf(
  text: Arbitrary<string>,
  number: Arbitrary<string>,
): Arbitrary<RawWorld> {
  const team = record({
    name: text,
    category: option(text),
    format,
    deleted: rare,
  });
  const player = record({
    team: index,
    name: text,
    number,
    active: constantFrom<0 | 1>(1, 1, 0),
  });
  const match = record({
    team: index,
    format,
    date: constantFrom("2026-11-11", "2026-12-01", "2027-01-31"),
    time: option(constantFrom("10:30", "18:00")),
    homeName: option(text),
    awayName: option(text),
    notes: option(text),
    scores: option(
      tuple(integer({ min: 0, max: 150 }), integer({ min: 0, max: 150 })),
    ),
    overtimes: constantFrom(0, 0, 0, 1, 2),
  });
  const entry = record({
    match: index,
    player: index,
    name: option(text),
    number: option(number),
  });
  const mark = record({
    entry: index,
    overtime: boolean(),
    column: index,
    starter: boolean(),
  });
  return record({
    teams: array(team, { maxLength: 6 }).filter(
      (teams) => teams.filter((t) => !t.deleted).length <= 4,
    ),
    players: array(player, { maxLength: 30 }),
    matches: array(match, { maxLength: 8 }),
    entries: array(entry, { maxLength: 30 }),
    marks: array(mark, { maxLength: 60 }),
  }) as Arbitrary<RawWorld>;
}

export const rawWorld: Arbitrary<RawWorld> = rawWorldOf(text40, shortNumber);

/** Turns the raw data into the rows written and the rows kept; the references point to rows that exist. */
export function worldOf(raw: RawWorld): Pre004World {
  const teamIds = raw.teams.map((_, i) => i + 1);
  const pick = <T>(list: readonly T[], at: number): T | undefined =>
    list[at % list.length];
  const teams: TeamRow[] = raw.teams.map((t, i) => ({
    id: i + 1,
    name: t.name,
    category: t.category,
    default_format: t.format,
  }));
  const players: PlayerRow[] = raw.players.flatMap((p, i) => {
    const team_id = pick(teamIds, p.team);
    return team_id === undefined
      ? []
      : [
          {
            id: i + 1,
            team_id,
            name: p.name,
            number: p.number,
            is_active: p.active,
          },
        ];
  });
  const matches: MatchRow[] = raw.matches.flatMap((m, i) => {
    const team_id = pick(teamIds, m.team);
    return team_id === undefined
      ? []
      : [
          {
            id: i + 1,
            team_id,
            format: m.format,
            date: m.date,
            time: m.time,
            home_name: m.homeName,
            away_name: m.awayName,
            notes: m.notes,
            home_score: m.scores?.[0] ?? null,
            away_score: m.scores?.[1] ?? null,
            overtime_count: m.overtimes,
          },
        ];
  });
  const callUpEntries: EntryRow[] = [];
  for (const e of raw.entries) {
    const match = pick(matches, e.match);
    const own = players.filter((p) => p.team_id === match?.team_id);
    const player = pick(own, e.player);
    if (!match || !player) continue;
    if (
      callUpEntries.some(
        (c) => c.match_id === match.id && c.player_id === player.id,
      )
    )
      continue;
    callUpEntries.push({
      id: callUpEntries.length + 1,
      match_id: match.id,
      player_id: player.id,
      player_name: e.name ?? player.name,
      player_number: e.number ?? player.number,
    });
  }
  const marks: MarkRow[] = [];
  for (const k of raw.marks) {
    const entry = pick(callUpEntries, k.entry);
    const match = matches.find((m) => m.id === entry?.match_id);
    if (!entry || !match) continue;
    const overtime = k.overtime && match.overtime_count > 0;
    const column_kind = overtime ? "overtime" : "period";
    const column_number =
      1 + (k.column % (overtime ? match.overtime_count : match.format));
    if (
      marks.some(
        (x) =>
          x.call_up_entry_id === entry.id &&
          x.column_kind === column_kind &&
          x.column_number === column_number,
      )
    )
      continue;
    marks.push({
      call_up_entry_id: entry.id,
      column_kind,
      column_number,
      mark: k.starter ? "starter" : "sub",
    });
  }
  const written: Pre004Rows = { teams, players, matches, callUpEntries, marks };
  const stays = new Set(teamIds.filter((_, i) => !raw.teams[i]?.deleted));
  const keptMatches = matches.filter((m) => stays.has(m.team_id));
  const keptEntryIds = new Set(
    callUpEntries
      .filter((c) => keptMatches.some((m) => m.id === c.match_id))
      .map((c) => c.id),
  );
  const kept: Pre004Rows = {
    teams: teams.filter((t) => stays.has(t.id)),
    players: players.filter((p) => stays.has(p.team_id)),
    matches: keptMatches,
    callUpEntries: callUpEntries.filter((c) => keptEntryIds.has(c.id)),
    marks: marks.filter((k) => keptEntryIds.has(k.call_up_entry_id)),
  };
  return { written, kept };
}

/** A random old database: the rows written and the rows that are left. */
export const pre004World: Arbitrary<Pre004World> = rawWorld.map(worldOf);
