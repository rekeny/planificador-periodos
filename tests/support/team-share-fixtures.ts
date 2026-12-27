// Helpers of the share-a-team state tests (T007). This file holds no test calls. Nothing is mocked:
// the store runs on the real in-memory database, the failures are renamed tables, and the text a
// test gets back is read with the real `decodeTeamCode`. The only doubles are spies that let the
// real functions through, to count the calls (repository writes, console).
import { readdirSync } from "node:fs";
import { sql } from "drizzle-orm";
import type { AppDatabase } from "@/data/database-types";
import { createPlayer, setPlayerActive } from "@/data/player-repository";
import { createTeam } from "@/data/team-repository";
import type { SharedTeam } from "@/domain/team-code";
import { decodeTeamCode } from "@/domain/team-code-decode";
import { createSquadStore } from "@/state/squad-store";
import type { TeamShareView } from "@/state/team-share";
import { createTestDatabase } from "./test-database";

/** Saves a team and its players straight through the repositories, as given, in this order. */
export function saveSharedTeam(db: AppDatabase, team: SharedTeam): number {
  const saved = createTeam(db, {
    name: team.name,
    category: team.category === "" ? null : team.category,
    defaultFormat: team.defaultFormat,
  });
  for (const p of team.players) {
    const record = createPlayer(db, {
      teamId: saved.id,
      name: p.name,
      number: p.number,
    });
    if (!p.isActive) setPlayerActive(db, saved.id, record.id, false);
  }
  return saved.id;
}

/** A new database with the team saved in it, and a store on it that has opened nothing. */
export function squadWithTeam(team: SharedTeam): {
  db: AppDatabase;
  store: ReturnType<typeof createSquadStore>;
  teamId: number;
} {
  const db = createTestDatabase();
  const teamId = saveSharedTeam(db, team);
  return { db, store: createSquadStore(db), teamId };
}

/** The text of a view that must be a code. */
export function shownText(view: TeamShareView): string {
  if (view.kind !== "code")
    throw new Error(`expected a code, got ${view.kind}`);
  return view.text;
}

/** The team a view's text carries, read back with the real decoder. */
export function readBack(view: TeamShareView): SharedTeam {
  const reading = decodeTeamCode(shownText(view));
  if (reading.kind !== "team") throw new Error(`not a team: ${reading.kind}`);
  return reading.team;
}

/** Every row of every table, by table name, in row order: the whole saved state of the device. */
export function dumpOf(db: AppDatabase): Record<string, unknown[]> {
  const tables = db.all<{ name: string }>(
    sql.raw(
      "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name",
    ),
  );
  const dump: Record<string, unknown[]> = {};
  for (const { name } of tables) {
    dump[name] = db.all(sql.raw(`SELECT * FROM "${name}" ORDER BY rowid`));
  }
  return dump;
}

/** Undoes `breakReads` of squad-fixtures: the device recovers. */
export function mendReads(db: AppDatabase, table: "teams" | "players"): void {
  db.run(sql.raw(`ALTER TABLE broken_${table} RENAME TO ${table}`));
}

// Reads start with one of these; every other exported function of a repository writes.
const READS = /^(list|get|load|count)/;

export interface WriteSpies {
  /** The repository functions watched, as "file:function". */
  readonly watched: readonly string[];
  /** The calls so far, as "file:function". */
  calls(): string[];
}

/**
 * Spies on every function that writes, in every repository file of `src/data/` (the list is read
 * from the folder, so a repository added later is watched too). The real function still runs.
 */
export function spyOnRepositoryWrites(): WriteSpies {
  const spies = new Map<string, jest.SpyInstance>();
  const files = readdirSync("src/data").filter((f) =>
    f.endsWith("-repository.ts"),
  );
  for (const file of files) {
    const repository = jest.requireActual<
      Record<string, (...args: never[]) => unknown>
    >(`@/data/${file.replace(/\.ts$/, "")}`);
    for (const [name, value] of Object.entries(repository)) {
      if (typeof value === "function" && !READS.test(name)) {
        spies.set(`${file}:${name}`, jest.spyOn(repository, name));
      }
    }
  }
  return {
    watched: [...spies.keys()],
    calls: () =>
      [...spies].flatMap(([key, spy]) => spy.mock.calls.map(() => key)),
  };
}

/** Spies on every console method, so a test can see that nothing was logged. */
export function spyOnConsole(): () => number {
  const spies = (["log", "info", "warn", "error", "debug"] as const).map(
    (method) => jest.spyOn(console, method).mockImplementation(() => undefined),
  );
  return () => spies.reduce((sum, spy) => sum + spy.mock.calls.length, 0);
}
