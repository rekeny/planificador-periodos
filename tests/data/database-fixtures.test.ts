/// <reference types="node" />
// T003 (RF-145, RF-011, RF-082): the two bundles that add a migration to the real ones, and the
// counts of applied migrations that follow the journal. The extra migration takes the next free
// index of the base it is added to, so it comes after the last real migration and never replaces
// one, whatever their number. A scratch base of three entries stands for the real bundle of
// later tasks. The helpers are from tests/data/database-fixtures.ts and the scratch journal is
// made with the helpers of tests/scripts/bundle-migrations-fixtures.ts.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import {
  entry,
  REAL_MIGRATIONS,
  type JournalEntry,
} from "../scripts/bundle-migrations-fixtures";
import {
  BUNDLE_THAT_FAILS,
  BUNDLE_WITH_ONE_MORE,
  REAL_BUNDLE,
  REAL_MIGRATION_COUNT,
  bundlesAfter,
  type Bundle,
} from "./database-fixtures";

const ROOT = join(__dirname, "..", "..");

/** A base bundle of `count` migrations, `m0000`... with a statement each, and tags `000N_step`. */
function scratchBase(count: number): Bundle {
  const entries: JournalEntry[] = Array.from({ length: count }, (_, idx) =>
    entry(idx, `${String(idx).padStart(4, "0")}_step`),
  );
  return {
    journal: { version: "7", dialect: "sqlite", entries },
    migrations: Object.fromEntries(
      entries.map((item) => [
        `m${String(item.idx).padStart(4, "0")}`,
        `SELECT ${item.idx};`,
      ]),
    ),
  };
}

describe("bundles that add a migration, on a scratch journal of three entries (S8)", () => {
  const base = scratchBase(3);
  const { withOneMore, thatFails } = bundlesAfter(base);

  it("RF-145: the extra migration is idx 3, key m0003, a tag that starts 0003_ and a time above the last", () => {
    const extra = withOneMore.journal.entries[3];

    expect(withOneMore.journal.entries).toHaveLength(4);
    expect(extra?.idx).toBe(3);
    expect(extra?.tag).toBe("0003_extra_notes");
    expect(extra?.when).toBeGreaterThan(base.journal.entries[2]?.when ?? NaN);
    expect(extra?.breakpoints).toBe(true);
    expect(Object.keys(withOneMore.migrations).sort()).toEqual([
      "m0000",
      "m0001",
      "m0002",
      "m0003",
    ]);
    expect(withOneMore.migrations.m0003).toContain("extra_notes");
  });

  it("RF-145: the failing bundle is idx 3 too, with a tag that starts 0003_ and a statement that is not SQL after a table", () => {
    const extra = thatFails.journal.entries[3];

    expect(thatFails.journal.entries).toHaveLength(4);
    expect(extra?.idx).toBe(3);
    expect(extra?.tag).toBe("0003_broken");
    expect(extra?.when).toBeGreaterThan(base.journal.entries[2]?.when ?? NaN);
    expect(thatFails.migrations.m0003).toMatch(/CREATE TABLE .*half_made/);
    expect(thatFails.migrations.m0003).toContain("THIS IS NOT SQL");
  });

  it("RF-145: the first three entries and their SQL are those of the base, and the base is not changed", () => {
    for (const bundle of [withOneMore, thatFails]) {
      expect(bundle.journal.entries.slice(0, 3)).toEqual(base.journal.entries);
      for (const key of ["m0000", "m0001", "m0002"]) {
        expect(bundle.migrations[key]).toBe(base.migrations[key]);
      }
    }
    expect(base.journal.entries).toHaveLength(3);
    expect(Object.keys(base.migrations)).toEqual(["m0000", "m0001", "m0002"]);
  });
});

describe("bundles that add a migration, whatever the length of the journal (S9)", () => {
  it.each([1, 3, 12])(
    "RF-145: on a journal of %i entries the result has one entry and one key more, and every base key keeps its SQL",
    (count) => {
      const base = scratchBase(count);
      const key = `m${String(count).padStart(4, "0")}`;

      for (const bundle of Object.values(bundlesAfter(base))) {
        expect(bundle.journal.entries).toHaveLength(count + 1);
        expect(Object.keys(bundle.migrations)).toHaveLength(count + 1);
        expect(Object.keys(bundle.migrations)).toContain(key);
        expect(bundle.journal.entries[count]?.idx).toBe(count);
        expect(bundle.journal.entries[count]?.tag).toMatch(
          new RegExp(`^${String(count).padStart(4, "0")}_`),
        );
        for (const [name, text] of Object.entries(base.migrations)) {
          expect(bundle.migrations[name]).toBe(text);
        }
      }
    },
  );
});

describe("bundles that add a migration to the real ones", () => {
  it("RF-145: the real bundle has as many migrations as .sql files, and the count is what the tests expect after a first launch", () => {
    const files = readdirSync(REAL_MIGRATIONS).filter((name) =>
      name.endsWith(".sql"),
    );

    expect(REAL_MIGRATION_COUNT).toBeGreaterThan(0);
    expect(REAL_MIGRATION_COUNT).toBe(files.length);
    expect(REAL_BUNDLE.journal.entries).toHaveLength(REAL_MIGRATION_COUNT);
  });

  it.each([
    ["BUNDLE_WITH_ONE_MORE", BUNDLE_WITH_ONE_MORE, "extra_notes"],
    ["BUNDLE_THAT_FAILS", BUNDLE_THAT_FAILS, "broken"],
  ])(
    "RF-145: %s adds one migration after the last real one and replaces none",
    (_name, bundle, tagEnd) => {
      const last = bundle.journal.entries[REAL_MIGRATION_COUNT];
      const padded = String(REAL_MIGRATION_COUNT).padStart(4, "0");

      expect(bundle.journal.entries).toHaveLength(REAL_MIGRATION_COUNT + 1);
      expect(bundle.journal.entries.slice(0, REAL_MIGRATION_COUNT)).toEqual(
        REAL_BUNDLE.journal.entries,
      );
      expect(last?.idx).toBe(REAL_MIGRATION_COUNT);
      expect(last?.tag).toBe(`${padded}_${tagEnd}`);
      expect(last?.when).toBeGreaterThan(
        Math.max(...REAL_BUNDLE.journal.entries.map((item) => item.when)),
      );
      expect(Object.keys(bundle.migrations)).toHaveLength(
        REAL_MIGRATION_COUNT + 1,
      );
      for (const [name, text] of Object.entries(REAL_BUNDLE.migrations)) {
        expect(bundle.migrations[name]).toBe(text);
      }
      expect(bundle.migrations[`m${padded}`]).toBeDefined();
    },
  );
});

describe("counts of applied migrations follow the journal (S11)", () => {
  // The file and the number of `appliedMigrations()` it must hold at least (nothing is removed).
  const FILES: [string, number][] = [
    ["src/data/database.test.ts", 3],
    ["src/data/database.devtools.test.ts", 1],
    ["src/state/database-ready.test.ts", 3],
  ];
  const ANY = /appliedMigrations\(\)/g;
  const FOLLOWS_JOURNAL =
    /appliedMigrations\(\)\)\s*\.toBe\(\s*REAL_MIGRATION_COUNT(?:\s*\+\s*1)?,?\s*\)/g;

  it.each(FILES)(
    "RF-011 RF-082: in %s no appliedMigrations() is compared with a literal; each is the journal's length, or that plus one",
    (file, atLeast) => {
      const text = readFileSync(join(ROOT, file), "utf8");
      const all = text.match(ANY) ?? [];
      const followed = text.match(FOLLOWS_JOURNAL) ?? [];

      expect(all.length).toBeGreaterThanOrEqual(atLeast);
      expect(followed).toHaveLength(all.length);
      expect(text).not.toMatch(/appliedMigrations\(\)\)\s*\.\w+\(\s*\d/);
    },
  );

  it("RF-011 RF-082: the test of a bundle that has one more expects the journal's length plus one", () => {
    const text = readFileSync(join(ROOT, "src/data/database.test.ts"), "utf8");

    expect(text).toMatch(
      /appliedMigrations\(\)\)\s*\.toBe\(\s*REAL_MIGRATION_COUNT\s*\+\s*1,?\s*\)/,
    );
  });
});
