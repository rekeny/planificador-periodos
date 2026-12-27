// Writing a random old database and counting its kinds (T010, RF-145): the companions of
// `pre-004-arbitraries.ts`. This file holds no test calls. Like it, it writes with parameterised raw
// SQL on a database at the first schema and imports nothing from `@/data/schema` or a repository.
import { sql } from "drizzle-orm";
import type { AppDatabase } from "@/data/database-types";
import type { Pre004World } from "./pre-004-arbitraries";

/**
 * Writes `world.written` on a database at the first schema and then deletes the teams that were
 * deleted, with what they held, children first, so the IDs keep their gaps and the sequence of each
 * table keeps its largest ID. Nothing here depends on foreign keys.
 */
export function seedWorld(
  db: AppDatabase,
  { written, kept }: Pre004World,
): void {
  const { teams, players, matches, callUpEntries, marks } = written;
  for (const r of teams) {
    db.run(
      sql`insert into teams (id, name, category, default_format) values (${r.id}, ${r.name}, ${r.category}, ${r.default_format})`,
    );
  }
  for (const r of players) {
    db.run(
      sql`insert into players (id, team_id, name, number, is_active) values (${r.id}, ${r.team_id}, ${r.name}, ${r.number}, ${r.is_active})`,
    );
  }
  for (const r of matches) {
    db.run(
      sql`insert into matches (id, team_id, format, date, time, home_name, away_name, notes, home_score, away_score, overtime_count)
        values (${r.id}, ${r.team_id}, ${r.format}, ${r.date}, ${r.time}, ${r.home_name}, ${r.away_name}, ${r.notes}, ${r.home_score}, ${r.away_score}, ${r.overtime_count})`,
    );
  }
  for (const r of callUpEntries) {
    db.run(
      sql`insert into call_up_entries (id, match_id, player_id, player_name, player_number) values (${r.id}, ${r.match_id}, ${r.player_id}, ${r.player_name}, ${r.player_number})`,
    );
  }
  for (const r of marks) {
    db.run(
      sql`insert into marks (call_up_entry_id, column_kind, column_number, mark) values (${r.call_up_entry_id}, ${r.column_kind}, ${r.column_number}, ${r.mark})`,
    );
  }
  const left = <T>(all: T[], stay: T[]) => all.filter((r) => !stay.includes(r));
  for (const r of left(marks, kept.marks)) {
    db.run(
      sql`delete from marks where call_up_entry_id = ${r.call_up_entry_id} and column_kind = ${r.column_kind} and column_number = ${r.column_number}`,
    );
  }
  for (const r of left(callUpEntries, kept.callUpEntries)) {
    db.run(sql`delete from call_up_entries where id = ${r.id}`);
  }
  for (const r of left(matches, kept.matches)) {
    db.run(sql`delete from matches where id = ${r.id}`);
  }
  for (const r of left(players, kept.players)) {
    db.run(sql`delete from players where id = ${r.id}`);
  }
  for (const r of left(teams, kept.teams)) {
    db.run(sql`delete from teams where id = ${r.id}`);
  }
}

const hasGap = (ids: number[]): boolean => ids.some((id, i) => id !== i + 1);

/** The kinds of database a sample holds (S2): each is true when the database has that case. */
export function kindsOf({ kept }: Pre004World): Record<string, boolean> {
  const { teams, players, matches, callUpEntries, marks } = kept;
  const emoji = /\p{Extended_Pictographic}/u;
  return {
    emptyDatabase: teams.length === 0,
    teamWithoutPlayers: teams.some(
      (t) => !players.some((p) => p.team_id === t.id),
    ),
    deactivatedPlayer: players.some((p) => p.is_active === 0),
    gapInTheIds: [teams, players, matches, callUpEntries].some((rows) =>
      hasGap(rows.map((r) => r.id)),
    ),
    snapshotDiffers: callUpEntries.some((c) => {
      const p = players.find((x) => x.id === c.player_id);
      return (
        p !== undefined &&
        (p.name !== c.player_name || p.number !== c.player_number)
      );
    }),
    overtime:
      marks.some((k) => k.column_kind === "overtime") ||
      matches.some((m) => m.overtime_count > 0),
    twoOfOneNameAndNumberInTwoTeams: players.some((p) =>
      players.some(
        (q) =>
          q.id !== p.id &&
          q.team_id !== p.team_id &&
          q.name === p.name &&
          q.number === p.number,
      ),
    ),
    doubleZero: players.some((p) => p.number === "00"),
    emoji: players.some((p) => emoji.test(p.name)),
  };
}
