// Real-shaped data of a database as it was before spec 004 (T005, RF-145, RF-146, E-122). This file
// holds no test calls. It writes with parameterised raw SQL on a database at the first schema
// (migration 0000 only) and never uses the schema objects or a repository, so it still compiles
// after `players` loses `team_id` and `is_active` (T009). The rows themselves are in
// `pre-004-rows.ts`.
import { sql } from "drizzle-orm";
import type { AppDatabase } from "@/data/database-types";
import { buildPre004 } from "./pre-004-rows";
import type {
  EntryRow,
  MarkRow,
  MatchRow,
  PlayerRow,
  Pre004Rows,
  TeamRow,
} from "./pre-004-rows";

export type { Pre004Rows } from "./pre-004-rows";

/** The rows that stay once the deleted team is gone, without a database (to name tests). */
export function pre004Rows(): Pre004Rows {
  return buildPre004().kept;
}

function insertAll(db: AppDatabase, rows: Pre004Rows): void {
  for (const r of rows.teams) {
    db.run(
      sql`insert into teams (id, name, category, default_format) values (${r.id}, ${r.name}, ${r.category}, ${r.default_format})`,
    );
  }
  for (const r of rows.players) {
    db.run(
      sql`insert into players (id, team_id, name, number, is_active) values (${r.id}, ${r.team_id}, ${r.name}, ${r.number}, ${r.is_active})`,
    );
  }
  for (const r of rows.matches) {
    db.run(
      sql`insert into matches (id, team_id, format, date, time, home_name, away_name, notes, home_score, away_score, overtime_count)
        values (${r.id}, ${r.team_id}, ${r.format}, ${r.date}, ${r.time}, ${r.home_name}, ${r.away_name}, ${r.notes}, ${r.home_score}, ${r.away_score}, ${r.overtime_count})`,
    );
  }
  for (const r of rows.callUpEntries) {
    db.run(
      sql`insert into call_up_entries (id, match_id, player_id, player_name, player_number) values (${r.id}, ${r.match_id}, ${r.player_id}, ${r.player_name}, ${r.player_number})`,
    );
  }
  for (const r of rows.marks) {
    db.run(
      sql`insert into marks (call_up_entry_id, column_kind, column_number, mark) values (${r.call_up_entry_id}, ${r.column_kind}, ${r.column_number}, ${r.mark})`,
    );
  }
}

// The rows a team's deletion removes, children first, so it does not depend on foreign keys.
function deleteTeamRows(
  db: AppDatabase,
  written: Pre004Rows,
  kept: Pre004Rows,
) {
  const left = <T>(all: T[], stay: T[]) => all.filter((r) => !stay.includes(r));
  for (const r of left(written.marks, kept.marks)) {
    db.run(
      sql`delete from marks where call_up_entry_id = ${r.call_up_entry_id} and column_kind = ${r.column_kind} and column_number = ${r.column_number}`,
    );
  }
  for (const r of left(written.callUpEntries, kept.callUpEntries)) {
    db.run(sql`delete from call_up_entries where id = ${r.id}`);
  }
  for (const r of left(written.matches, kept.matches)) {
    db.run(sql`delete from matches where id = ${r.id}`);
  }
  for (const r of left(written.players, kept.players)) {
    db.run(sql`delete from players where id = ${r.id}`);
  }
  for (const r of left(written.teams, kept.teams)) {
    db.run(sql`delete from teams where id = ${r.id}`);
  }
}

/**
 * Writes the data of a coach's phone before spec 004 on a database at the first schema: eleven
 * teams, one of them deleted afterwards (so the IDs have gaps), about 60 players, saved matches
 * with their call-ups and marks. Returns every row that is in the database afterwards, as written.
 */
export function seedPre004(db: AppDatabase): Pre004Rows {
  const { written, kept } = buildPre004();
  insertAll(db, written);
  deleteTeamRows(db, written, kept);
  return kept;
}

/** What an upgrade keeps unchanged: `players` by `id`, `name` and `number`, and the other tables whole. */
export type KeptRows = Omit<Pre004Rows, "players"> & {
  players: { id: number; name: string; number: string }[];
};

/** The part of `rows` that must be the same after every upgrade (RF-145). */
export function keptOf(rows: Pre004Rows): KeptRows {
  return {
    ...rows,
    players: rows.players.map(({ id, name, number }) => ({ id, name, number })),
  };
}

/** The same part read from a database of any schema, since `players` keeps those three columns. */
export function readKept(db: AppDatabase): KeptRows {
  return {
    teams: db.all<TeamRow>(sql`select * from teams order by id`),
    players: db.all<KeptRows["players"][number]>(
      sql`select id, name, number from players order by id`,
    ),
    matches: db.all<MatchRow>(sql`select * from matches order by id`),
    callUpEntries: db.all<EntryRow>(
      sql`select * from call_up_entries order by id`,
    ),
    marks: db.all<MarkRow>(sql`select * from marks order by rowid`),
  };
}

/** Every row of the five tables at the first schema, in the order `seedPre004` returns them. */
export function readPre004(db: AppDatabase): Pre004Rows {
  return {
    ...readKept(db),
    players: db.all<PlayerRow>(sql`select * from players order by id`),
  };
}
