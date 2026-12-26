/// <reference types="node" />
// The two checks of ADR-011 decision 2 (T004, RF-145), as functions of a migrations folder that
// return their problems, one message each (an empty list is a pass). The tests run them on the real
// folder and, as negative controls, on scratch copies. This file holds no test calls.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import type { FrozenMigration } from "./frozen-migrations";
import {
  BREAKPOINT,
  MARKER,
  readJournal,
  sha256,
  snapshotName,
} from "./migration-folders";

/** Frozen migrations: every listed file and journal entry as listed, and no entry that is not listed. */
export function frozenProblems(
  folder: string,
  frozen: readonly FrozenMigration[],
): string[] {
  const { entries } = readJournal(folder);
  const problems: string[] = [];
  for (const line of frozen) {
    const found = entries.find((item) => item.tag === line.tag);
    const path = join(folder, `${line.tag}.sql`);
    if (!found) problems.push(`${line.tag}: its journal entry is gone`);
    else if (found.when !== line.when) {
      problems.push(
        `${line.tag}: journal time is ${found.when}, frozen at ${line.when}`,
      );
    }
    if (!existsSync(path)) problems.push(`${line.tag}: its .sql file is gone`);
    else if (sha256(readFileSync(path)) !== line.sha256) {
      problems.push(`${line.tag}: its .sql file changed (SHA-256)`);
    }
  }
  for (const item of entries) {
    if (!frozen.some((line) => line.tag === item.tag)) {
      problems.push(`${item.tag}: in the journal, not in the frozen list`);
    }
  }
  return problems;
}

/** Splits a chunk into its statements: comments dropped, `;` inside quotes kept, empty ones skipped. */
export function statementsOf(chunk: string): string[] {
  const statements: string[] = [];
  let current = "";
  let at = 0;
  while (at < chunk.length) {
    const two = chunk.slice(at, at + 2);
    const char = chunk[at];
    if (two === "--") {
      const end = chunk.indexOf("\n", at);
      at = end === -1 ? chunk.length : end;
    } else if (two === "/*") {
      const end = chunk.indexOf("*/", at + 2);
      at = end === -1 ? chunk.length : end + 2;
      current += " ";
    } else if (char === "'" || char === '"' || char === "`") {
      let end = at + 1;
      while (end < chunk.length && chunk[end] !== char) end += 1;
      current += chunk.slice(at, end + 1);
      at = end + 1;
    } else if (char === ";") {
      statements.push(current.trim());
      current = "";
      at += 1;
    } else {
      current += char;
      at += 1;
    }
  }
  statements.push(current.trim());
  return statements.filter((text) => text !== "");
}

// `INSERT OR …` and `UPDATE OR …` are refused: a REPLACE can delete the rows it conflicts with.
const ALLOWED_START = /^(INSERT\s+INTO\b|UPDATE\b(?!\s+OR\b))/i;

function statementProblems(tag: string, text: string): string[] {
  const problems: string[] = [];
  for (const chunk of text.split(BREAKPOINT)) {
    const statements = statementsOf(chunk);
    if (statements.length > 1) {
      problems.push(
        `${tag}: ${statements.length} statements in one chunk, with no ${BREAKPOINT} between them`,
      );
    }
    for (const statement of statements) {
      if (!ALLOWED_START.test(statement)) {
        problems.push(
          `${tag}: a statement starts with "${statement.slice(0, 30)}", not INSERT INTO or UPDATE`,
        );
      }
    }
  }
  return problems;
}

function markerProblems(tag: string, text: string): string[] {
  const lines = text.split("\n").map((line) => line.trimEnd());
  const placed =
    lines[0]?.startsWith("-- Custom SQL migration file") === true &&
    lines[1] === MARKER;
  return placed
    ? []
    : [`${tag}: the marker is not the first line after drizzle-kit's header`];
}

/** The tables of a snapshot, or a problem that names the file when it cannot be read. */
function tablesOf(folder: string, idx: number, problems: string[]): unknown {
  const name = `meta/${snapshotName(idx)}`;
  const path = join(folder, name);
  if (!existsSync(path)) {
    problems.push(`${name}: the snapshot file is missing`);
    return undefined;
  }
  try {
    const parsed = JSON.parse(readFileSync(path, "utf8")) as {
      tables?: unknown;
    };
    if (parsed.tables === undefined) {
      problems.push(`${name}: the snapshot has no tables`);
    }
    return parsed.tables;
  } catch {
    problems.push(`${name}: the snapshot is not valid JSON`);
    return undefined;
  }
}

/**
 * Data migrations: those whose snapshot has the same `tables` as the one before it (the first one
 * never is), and what is wrong with each migration of the folder.
 */
export function inspectMigrations(folder: string): {
  dataTags: string[];
  problems: string[];
} {
  const { entries } = readJournal(folder);
  const problems: string[] = [];
  const dataTags: string[] = [];
  const tables = entries.map((item) => tablesOf(folder, item.idx, problems));
  entries.forEach((item, position) => {
    const path = join(folder, `${item.tag}.sql`);
    if (!existsSync(path)) {
      problems.push(`${item.tag}: its .sql file is gone`);
      return;
    }
    const unreadable =
      tables[position] === undefined ||
      (position > 0 && tables[position - 1] === undefined);
    // The unreadable snapshot is already a problem; the migration cannot be classed without it.
    if (unreadable) return;
    const text = readFileSync(path, "utf8");
    const isData =
      position > 0 && isDeepStrictEqual(tables[position], tables[position - 1]);
    if (!isData) {
      if (text.includes(MARKER)) {
        problems.push(
          `${item.tag}: carries the data-migration marker but its snapshot changed`,
        );
      }
      return;
    }
    dataTags.push(item.tag);
    problems.push(
      ...markerProblems(item.tag, text),
      ...statementProblems(item.tag, text),
    );
  });
  return { dataTags, problems };
}
