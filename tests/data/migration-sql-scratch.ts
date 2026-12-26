/// <reference types="node" />
// Scratch databases for the tests of the schema reader (T003, RF-011, RF-082). This file holds no
// test calls. `PLAN_SQL` is the SQL of the first migration, written out here once, so the
// controls break a copy of it that never changes when later migrations rebuild the real tables:
// a database made from the plan with a column, a cascade or an index less is what a schema test
// must be able to tell from the real one. Everything lives in memory.
import Database from "better-sqlite3";
import { schemaFrom, type Schema, type SchemaRow } from "./migration-sql";

const PLAN_STATEMENTS = [
  [
    "CREATE TABLE `call_up_entries` (",
    "\t`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,",
    "\t`match_id` integer NOT NULL,",
    "\t`player_id` integer NOT NULL,",
    "\t`player_name` text NOT NULL,",
    "\t`player_number` text NOT NULL,",
    "\tFOREIGN KEY (`match_id`) REFERENCES `matches`(`id`) ON UPDATE no action ON DELETE cascade,",
    "\tFOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE cascade",
    ");",
  ].join("\n"),
  "CREATE UNIQUE INDEX `call_up_entries_match_id_player_id_unique` ON `call_up_entries` (`match_id`,`player_id`);",
  [
    "CREATE TABLE `marks` (",
    "\t`call_up_entry_id` integer NOT NULL,",
    "\t`column_kind` text NOT NULL,",
    "\t`column_number` integer NOT NULL,",
    "\t`mark` text NOT NULL,",
    "\tPRIMARY KEY(`call_up_entry_id`, `column_kind`, `column_number`),",
    "\tFOREIGN KEY (`call_up_entry_id`) REFERENCES `call_up_entries`(`id`) ON UPDATE no action ON DELETE cascade,",
    '\tCONSTRAINT "marks_column_kind_check" CHECK("marks"."column_kind" in (\'period\', \'overtime\')),',
    '\tCONSTRAINT "marks_mark_check" CHECK("marks"."mark" in (\'starter\', \'sub\'))',
    ");",
  ].join("\n"),
  [
    "CREATE TABLE `matches` (",
    "\t`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,",
    "\t`team_id` integer NOT NULL,",
    "\t`format` integer NOT NULL,",
    "\t`date` text NOT NULL,",
    "\t`time` text,",
    "\t`home_name` text,",
    "\t`away_name` text,",
    "\t`notes` text,",
    "\t`home_score` integer,",
    "\t`away_score` integer,",
    "\t`overtime_count` integer DEFAULT 0 NOT NULL,",
    "\tFOREIGN KEY (`team_id`) REFERENCES `teams`(`id`) ON UPDATE no action ON DELETE cascade,",
    '\tCONSTRAINT "matches_format_check" CHECK("matches"."format" in (4, 6, 8)),',
    '\tCONSTRAINT "matches_scores_check" CHECK(("matches"."home_score" is null) = ("matches"."away_score" is null))',
    ");",
  ].join("\n"),
  "CREATE INDEX `matches_team_id_idx` ON `matches` (`team_id`);",
  "CREATE INDEX `matches_date_time_idx` ON `matches` (`date`,`time`);",
  [
    "CREATE TABLE `players` (",
    "\t`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,",
    "\t`team_id` integer NOT NULL,",
    "\t`name` text NOT NULL,",
    "\t`number` text NOT NULL,",
    "\t`is_active` integer DEFAULT true NOT NULL,",
    "\tFOREIGN KEY (`team_id`) REFERENCES `teams`(`id`) ON UPDATE no action ON DELETE cascade",
    ");",
  ].join("\n"),
  [
    "CREATE TABLE `teams` (",
    "\t`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,",
    "\t`name` text NOT NULL,",
    "\t`category` text,",
    "\t`default_format` integer NOT NULL,",
    '\tCONSTRAINT "teams_default_format_check" CHECK("teams"."default_format" in (4, 6, 8))',
    ");",
  ].join("\n"),
];

export const PLAN_SQL = PLAN_STATEMENTS.join("\n");

/** `text` without the first `part`; the part must be there, so a control never edits nothing. */
export function without(text: string, part: string): string {
  if (!text.includes(part)) throw new Error(`not in the SQL: ${part}`);
  return text.replace(part, "");
}

/** `text` with the first `from` replaced by `to`; `from` must be there. */
export function replacing(text: string, from: string, to: string): string {
  if (!text.includes(from)) throw new Error(`not in the SQL: ${from}`);
  return text.replace(from, to);
}

/** The schema read from `sqlite_master` of a new in-memory database that ran `statements`. */
export function scratchSchema(statements: string): Schema {
  const database = new Database(":memory:");
  database.pragma("foreign_keys = OFF");
  try {
    database.exec(statements);
    const rows = database
      .prepare("select type, name, sql from sqlite_master order by rowid")
      .all() as SchemaRow[];
    return schemaFrom(rows);
  } finally {
    database.close();
  }
}
