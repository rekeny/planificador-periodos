/// <reference types="node" />
// T028: the shared database type and the in-memory test database (RF-016, RF-017, RF-025). The
// layer rules are checked on the source text: only tests/support/test-database.ts loads
// better-sqlite3 (SEC-T024-2), and src/data/database-types.ts, which src/state/ imports, loads no
// native package.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { sql } from "drizzle-orm";
import { teams } from "@/data/schema";
import {
  addTeam,
  counts,
  failureOf,
  migrateAgain,
  openDatabase,
  FOREIGN_KEY_FAILED,
} from "./schema-fixtures";
import {
  BROKEN,
  TOY_BASE,
  appliedToyMigrations,
  enterProject,
  foreignKeysState,
  leaveProject,
  readToy,
  rebuildParent,
  seedToy,
  setToyMigrations,
  toyProject,
} from "./toy-migrations";

const ROOT = join(__dirname, "..", "..");

function sourceFiles(dir: string): string[] {
  return readdirSync(join(ROOT, dir), { recursive: true })
    .map(String)
    .filter((name) => /\.tsx?$/.test(name))
    .map((name) => join(dir, name));
}

const importsOf = (file: string): string[] =>
  [
    ...readFileSync(join(ROOT, file), "utf8").matchAll(
      /(?:from\s+|import\s*\(\s*|require\(\s*|import\s+)["']([^"']+)["']/g,
    ),
  ].map((match) => match[1] ?? "");

describe("test database", () => {
  it("RF-016 RF-017 RF-025: it opens a migrated database with foreign keys on", () => {
    const db = openDatabase();
    expect(db.all(sql`pragma foreign_keys`)).toEqual([{ foreign_keys: 1 }]);
    expect(counts(db)).toEqual({
      teams: 0,
      players: 0,
      matches: 0,
      call_up_entries: 0,
      marks: 0,
    });
  });

  it("RF-016 RF-017 RF-025: two databases opened in a row share no rows", () => {
    const first = openDatabase();
    const second = openDatabase();
    addTeam(first);
    expect(first.select().from(teams).all()).toHaveLength(1);
    expect(second.select().from(teams).all()).toHaveLength(0);
  });

  it("RF-016 RF-025: the database it gives enforces foreign keys, so a stray insert fails", () => {
    const db = openDatabase();
    db.run(
      sql`insert into teams (id, name, default_format) values (1, 'A', 6)`,
    );
    db.run(
      sql`insert into teams (id, name, default_format) values (2, 'B', 6)`,
    );
    db.run(sql`insert into players (id, name, number) values (1, 'Ana', '7')`);
    // A valid membership is accepted first, so the two refusals below are not typos.
    db.run(
      sql`insert into memberships (team_id, player_id, is_active) values (1, 1, 1)`,
    );
    expect(
      failureOf(() =>
        db.run(
          sql`insert into memberships (team_id, player_id, is_active) values (99, 1, 1)`,
        ),
      ),
    ).toMatch(FOREIGN_KEY_FAILED);
    expect(
      failureOf(() =>
        db.run(
          sql`insert into memberships (team_id, player_id, is_active) values (2, 99, 1)`,
        ),
      ),
    ).toMatch(FOREIGN_KEY_FAILED);
    expect(
      db.all(sql`select team_id, player_id from memberships order by team_id`),
    ).toEqual([{ team_id: 1, player_id: 1 }]);
  });
});

describe("test database, foreign keys while it migrates (T002)", () => {
  afterEach(leaveProject);

  /** A toy database at 0000 whose foreign keys are `found`, and a rebuild waiting to run. */
  function pending(found: "on" | "off", extra: string[]) {
    const root = toyProject([TOY_BASE]);
    enterProject(root);
    const db = openDatabase();
    seedToy(db);
    db.run(sql.raw(`pragma foreign_keys = ${found}`));
    setToyMigrations(root, [TOY_BASE, ...extra]);
    return db;
  }

  // S7 and S8: the helper puts back the state it found. These two hold on today's helper too (it
  // never changes the pragma); they guard the restore once it turns foreign keys off.
  it.each([
    ["on", 1],
    ["off", 0],
  ] as const)(
    "RF-145: migrateTestDatabase runs a pending rebuild and leaves foreign keys %s when it found them %s",
    (found, reading) => {
      const db = pending(found, [rebuildParent()]);
      migrateAgain(db);
      expect(appliedToyMigrations(db)).toBe(2);
      expect(foreignKeysState(db)).toBe(reading);
    },
  );

  // The Test designer's addition (a throw also restores the state; not in the plan).
  it.each([
    ["on", 1],
    ["off", 0],
  ] as const)(
    "RF-145: migrateTestDatabase leaves foreign keys %s when it found them %s and a migration throws",
    (found, reading) => {
      const db = pending(found, [rebuildParent(), BROKEN]);
      expect(() => migrateAgain(db)).toThrow();
      expect(appliedToyMigrations(db)).toBe(1);
      expect(foreignKeysState(db)).toBe(reading);
    },
  );

  // S15: the second call does nothing and keeps the state it found.
  it.each([
    ["on", 1],
    ["off", 0],
  ] as const)(
    "RF-145: migrateTestDatabase on an already migrated database does nothing and keeps foreign keys %s",
    (found, reading) => {
      const db = pending(found, [rebuildParent()]);
      migrateAgain(db);
      const rows = readToy(db);
      migrateAgain(db);
      expect(readToy(db)).toEqual(rows);
      expect(appliedToyMigrations(db)).toBe(2);
      expect(foreignKeysState(db)).toBe(reading);
    },
  );
});

describe("migrateWithForeignKeysOn is for one negative control only", () => {
  const exportsOf = (name: string): string[] =>
    [...sourceFiles("src"), ...sourceFiles("tests")].filter((file) =>
      new RegExp(`export\\s+(async\\s+)?(function|const)\\s+${name}\\b`).test(
        readFileSync(join(ROOT, file), "utf8"),
      ),
    );
  const importersOf = (name: string): string[] =>
    [...sourceFiles("src"), ...sourceFiles("tests")].filter((file) =>
      new RegExp(`import\\s*(type\\s*)?\\{[^}]*\\b${name}\\b[^}]*\\}`).test(
        readFileSync(join(ROOT, file), "utf8"),
      ),
    );

  // S22 (T010 added its negative control to the importers).
  it("RF-145: migrateWithForeignKeysOn is exported only from tests/support/test-database.ts and imported only by the toy-schema test and the negative control of the upgrade", () => {
    expect(exportsOf("migrateWithForeignKeysOn")).toEqual([
      "tests/support/test-database.ts",
    ]);
    expect(importersOf("migrateWithForeignKeysOn")).toEqual([
      "tests/data/migration-foreign-keys.test.ts",
      "tests/data/migration-memberships.failures.test.ts",
    ]);
  });
});

describe("database layers", () => {
  it("RF-016 RF-017 RF-025: src/data/database-types.ts exists and imports only drizzle-orm subpaths and the schema", () => {
    const file = "src/data/database-types.ts";
    expect(existsSync(join(ROOT, file))).toBe(true);
    const allowed = /^(\.\/schema|@\/data\/schema|drizzle-orm\/sqlite-core)$/;
    expect(importsOf(file).filter((name) => !allowed.test(name))).toEqual([]);
  });

  it("RF-016 RF-017 RF-025: src/data/database-types.ts exports the AppDatabase type", () => {
    const text = readFileSync(join(ROOT, "src/data/database-types.ts"), "utf8");
    expect(text).toMatch(/export\s+type\s+AppDatabase\b/);
    expect(text).toMatch(/BaseSQLiteDatabase\s*<\s*["']sync["']/);
  });

  it("RF-016 RF-017 RF-025: no file under src/ imports better-sqlite3 or drizzle-orm/better-sqlite3", () => {
    const offenders = sourceFiles("src").filter((file) =>
      importsOf(file).some((name) => name.includes("better-sqlite3")),
    );
    expect(offenders).toEqual([]);
  });

  it("RF-016 RF-017 RF-025: tests/support/test-database.ts is the only file of tests/support that imports better-sqlite3", () => {
    const helper = "tests/support/test-database.ts";
    expect(existsSync(join(ROOT, helper))).toBe(true);
    const importers = sourceFiles("tests/support").filter((file) =>
      importsOf(file).some((name) => name.includes("better-sqlite3")),
    );
    expect(importers).toEqual([helper]);
  });

  it("RF-016 RF-017 RF-025: the test database helper uses only the better-sqlite3 subpaths of drizzle-orm, never its root", () => {
    const names = importsOf("tests/support/test-database.ts");
    expect(names).toEqual(expect.arrayContaining(["better-sqlite3"]));
    expect(names.filter((name) => name === "drizzle-orm")).toEqual([]);
    expect(names).toContain("drizzle-orm/better-sqlite3");
    expect(names).toContain("drizzle-orm/better-sqlite3/migrator");
  });
});
