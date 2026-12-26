/// <reference types="node" />
// T011: all or nothing (RF-126, E-090). Failures are real SQLite triggers and check constraints, so
// nothing is mocked. The last block reads the source of the repository as text.
import { sql } from "drizzle-orm";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { AppDatabase } from "@/data/database-types";
import {
  createTeamWithPlayers,
  type ImportedTeamValues,
} from "@/data/team-import-repository";
import type { Format } from "@/domain/format";
import type { SharedPlayer } from "@/domain/team-code";
import { counts, failureOf } from "../../tests/data/schema-fixtures";
import {
  openWithTwoTeams,
  rowsOfTeam,
} from "../../tests/data/team-delete-fixtures";

/** Twelve players; the one at `boomAt` (from 0) is the one the trigger refuses. */
function values(boomAt?: number): ImportedTeamValues {
  return {
    name: "Alevín A",
    category: "2014",
    defaultFormat: 6,
    players: Array.from({ length: 12 }, (_, i) => ({
      name: i === boomAt ? "boom" : `Jugador ${i}`,
      number: String(i + 1),
      isActive: i % 2 === 0,
    })),
  };
}

function refuseBoom(db: AppDatabase): void {
  db.run(
    sql`create trigger refuse_boom before insert on players when new.name = 'boom' begin select raise(abort, 'disk full'); end`,
  );
}

/** Two teams already on the device, and everything they hold. */
function device() {
  const { db, first, second } = openWithTwoTeams();
  const rows = () => ({
    counts: counts(db),
    first: rowsOfTeam(db, first.teamId),
    second: rowsOfTeam(db, second.teamId),
  });
  return { db, rows, before: rows(), lastTeamId: second.teamId };
}

/** `begin` throws if an earlier call left its transaction open. */
function expectNoOpenTransaction(db: AppDatabase): void {
  expect(
    failureOf(() => {
      db.run(sql`begin`);
      db.run(sql`rollback`);
    }),
  ).toBe("");
}

describe("team import repository, all or nothing", () => {
  it.each([
    ["first", 0],
    ["11th", 10],
    ["last", 11],
  ])(
    "RF-126 E-090: a failure on the %s player leaves no team and no player, and the next import works",
    (_place, boomAt) => {
      const { db, rows, before, lastTeamId } = device();
      refuseBoom(db);
      expect(
        failureOf(() => createTeamWithPlayers(db, values(boomAt))),
      ).toMatch(/disk full/);
      expect(rows()).toEqual(before);
      expectNoOpenTransaction(db);

      const team = createTeamWithPlayers(db, values());
      expect(team.id).toBeGreaterThan(lastTeamId);
      expect(counts(db)).toMatchObject({
        teams: before.counts.teams + 1,
        players: before.counts.players + 12,
      });
    },
  );

  it("RF-126 E-090: nothing is left even when no row can be deleted, so it is a rollback and not a clean-up", () => {
    const { db, rows, before } = device();
    refuseBoom(db);
    db.run(
      sql`create trigger keep_teams before delete on teams begin select raise(abort, 'no delete'); end`,
    );
    db.run(
      sql`create trigger keep_players before delete on players begin select raise(abort, 'no delete'); end`,
    );
    expect(failureOf(() => createTeamWithPlayers(db, values(10)))).toMatch(
      /disk full/,
    );
    expect(rows()).toEqual(before);
  });

  it.each([5, 0, 12])(
    "RF-126: the default format %i throws from the check constraint and leaves nothing",
    (format) => {
      const { db, rows, before } = device();
      const wrong = { ...values(), defaultFormat: format as Format };
      expect(failureOf(() => createTeamWithPlayers(db, wrong))).toMatch(
        /CHECK constraint failed: teams_default_format_check/,
      );
      expect(rows()).toEqual(before);
      expectNoOpenTransaction(db);
    },
  );

  it("RF-126: a failing insert of the team reaches the caller and leaves nothing", () => {
    const { db, rows, before } = device();
    db.run(
      sql`create trigger refuse_teams before insert on teams begin select raise(abort, 'disk full'); end`,
    );
    expect(() => createTeamWithPlayers(db, values())).toThrow();
    expect(failureOf(() => createTeamWithPlayers(db, values()))).toMatch(
      /disk full/,
    );
    expect(rows()).toEqual(before);
    expectNoOpenTransaction(db);
  });

  it("RF-126: the values and the players given are not changed", () => {
    const { db } = device();
    const list: readonly SharedPlayer[] = Object.freeze(
      values().players.map((p) => Object.freeze({ ...p })),
    );
    const given = Object.freeze({ ...values(), players: list });
    const copy = structuredClone(given);
    createTeamWithPlayers(db, given);
    expect(given).toEqual(copy);
    expect(given.players).toBe(list);
  });
});

const read = (): string =>
  readFileSync(join(__dirname, "team-import-repository.ts"), "utf8").replace(
    /\/\*[\s\S]*?\*\/|\/\/.*$/gm,
    "",
  );

/** Each `import … from` and `export … from`: its clause and the module it names. */
function importsOf(source: string): { clause: string; from: string }[] {
  return [
    ...source.matchAll(
      /\b(?:import|export)\s+([^;"']*?)\s*\bfrom\s+["']([^"']+)["']/g,
    ),
  ].map((match) => ({ clause: match[1] ?? "", from: match[2] ?? "" }));
}

const isTypeOnly = (clause: string): boolean =>
  /^type\b/.test(clause) ||
  /^\{(\s*type\s+[\w\s]+,)*(\s*type\s+[\w\s]+)?,?\s*\}$/.test(clause);

describe("team import repository, its source", () => {
  it("RF-126: writes only with Drizzle and parameters, never with text built by hand", () => {
    const source = read();
    expect(source).not.toMatch(/\.raw\b|\$client|\bexecSync\b|\.prepare\(/);
    expect(source).not.toMatch(/["'`]\s*\+|\+\s*["'`]/);
    expect(source).not.toMatch(/(?<!\bsql)`[^`]*\$\{/);
  });

  it("RF-126: logs nothing, takes only types from the domain and nothing from the layers above", () => {
    const source = read();
    expect(source).not.toMatch(/\bconsole\b/);
    expect(source).not.toMatch(/\brequire\s*\(|\bimport\s*\(/);
    const imports = importsOf(source);
    expect(imports.length).toBeGreaterThan(0);
    for (const { clause, from } of imports) {
      expect(from).toMatch(/^(drizzle-orm(\/|$)|\.\/|@\/data\/|@\/domain\/)/);
      if (from.startsWith("@/domain/")) expect(isTypeOnly(clause)).toBe(true);
    }
  });
});
