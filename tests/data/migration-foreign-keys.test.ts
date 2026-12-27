// T002: why the migrations run with foreign keys off (RF-145, ADR-011 decision 3), proven on a toy
// schema. A table is rebuilt with `DROP TABLE`, and with foreign keys on SQLite first deletes every
// row of the table, which runs the `ON DELETE CASCADE` of its children: the rows of the child tables
// are lost. A `PRAGMA foreign_keys` inside a migration does nothing, because the migrator runs the
// migrations inside one transaction and SQLite ignores that pragma in a transaction. So the test
// database and the app set it outside. The first two proofs are facts of SQLite and of the migrator,
// true before any production code changes; what changes in this task is that the helpers (and the
// app) run the migrations with foreign keys off. See tests/data/toy-migrations.ts.
import { sql } from "drizzle-orm";
import {
  createTestDatabase,
  migrateTestDatabase,
  migrateWithForeignKeysOn,
} from "../support/test-database";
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
import { FOREIGN_KEY_FAILED, failureOf } from "./schema-fixtures";
import type { Db } from "./schema-fixtures";

afterEach(leaveProject);

type Migrate = (db: Db) => void;

/** A toy database at 0000, seeded; then the pending `extra` migrations are run by `migrate`. */
function rebuild(migrate: Migrate, extra: string, seed: (db: Db) => void) {
  const root = toyProject([TOY_BASE]);
  enterProject(root);
  const db = createTestDatabase();
  seed(db);
  const before = readToy(db);
  setToyMigrations(root, [TOY_BASE, extra]);
  migrate(db);
  return { db, before, after: readToy(db) };
}

describe("a table rebuild with foreign keys on", () => {
  // S9: the danger, shown before the real migration exists.
  it("RF-145: with foreign keys on, rebuilding the parent loses its five children and copies the two parents", () => {
    const { before, after } = rebuild(
      migrateWithForeignKeysOn,
      rebuildParent(),
      seedToy,
    );
    expect(before.child).toHaveLength(5);
    expect(after.parent).toEqual(before.parent);
    expect(after.child).toEqual([]);
    expect(after.grandchild).toEqual([]);
  });

  // S10
  it("RF-145: with the migrations run by migrateTestDatabase the five children are all there, same IDs and values, and foreign keys are on afterwards", () => {
    const { db, before, after } = rebuild(
      migrateTestDatabase,
      rebuildParent(),
      seedToy,
    );
    expect(after.parent).toEqual(before.parent);
    expect(after.child).toEqual(before.child);
    expect(after.child).toHaveLength(5);
    expect(db.all(sql`pragma foreign_key_check`)).toEqual([]);
    expect(foreignKeysState(db)).toBe(1);
  });
});

describe("rebuilds of other shapes", () => {
  // S11
  it.each([
    ["migrateWithForeignKeysOn", migrateWithForeignKeysOn],
    ["migrateTestDatabase", migrateTestDatabase],
  ] as const)(
    "RF-145: a parent with no rows, or whose child has no rows, rebuilds with no error and nothing lost (%s)",
    (_name, migrate) => {
      const empty = rebuild(migrate, rebuildParent(), () => {});
      expect(empty.after).toEqual({ parent: [], child: [], grandchild: [] });
      const noChildren = rebuild(migrate, rebuildParent(), (db) =>
        db.run(sql`insert into parent (id, name) values (1, 'A'), (2, 'B')`),
      );
      expect(noChildren.after.parent).toEqual(noChildren.before.parent);
      expect(noChildren.after.parent).toHaveLength(2);
    },
  );

  // S11
  it("RF-145: a grandchild is lost too with foreign keys on, and every row is kept with them off", () => {
    const on = rebuild(migrateWithForeignKeysOn, rebuildParent(), seedToy);
    expect(on.before.grandchild).toHaveLength(4);
    expect(on.after.grandchild).toEqual([]);
    const off = rebuild(migrateTestDatabase, rebuildParent(), seedToy);
    expect(off.after.grandchild).toEqual(off.before.grandchild);
    expect(off.after.child).toEqual(off.before.child);
  });
});

describe("the PRAGMA lines inside a migration", () => {
  // S12
  it("RF-145: without any PRAGMA line the same rebuild loses the children with foreign keys on and keeps them with the helper", () => {
    const bare = rebuildParent({ off: false, on: false });
    expect(
      rebuild(migrateWithForeignKeysOn, bare, seedToy).after.child,
    ).toEqual([]);
    const kept = rebuild(migrateTestDatabase, bare, seedToy);
    expect(kept.after.child).toEqual(kept.before.child);
  });

  // S12
  it("RF-145: a PRAGMA foreign_keys=ON line inside the migration does not turn them on while the rebuild runs", () => {
    const { before, after } = rebuild(
      migrateTestDatabase,
      rebuildParent({ off: false, on: true }),
      seedToy,
    );
    expect(after.child).toEqual(before.child);
  });

  // S12
  it("RF-145: a PRAGMA foreign_keys=OFF line inside the migration does not protect the children when foreign keys are on outside", () => {
    const { after } = rebuild(
      migrateWithForeignKeysOn,
      rebuildParent({ off: true, on: false }),
      seedToy,
    );
    expect(after.child).toEqual([]);
  });

  // S12
  it.each([
    ["on", "off", 1],
    ["off", "on", 0],
  ] as const)(
    "RF-145: with foreign keys %s, PRAGMA foreign_keys = %s inside a transaction changes nothing",
    (outside, inside, reading) => {
      enterProject(toyProject([TOY_BASE]));
      const db = createTestDatabase();
      db.run(sql.raw(`pragma foreign_keys = ${outside}`));
      db.run(sql`begin`);
      db.run(sql.raw(`pragma foreign_keys = ${inside}`));
      expect(foreignKeysState(db)).toBe(reading);
      db.run(sql`rollback`);
    },
  );
});

describe("odd data and the state afterwards", () => {
  // S13
  it("RF-145: accents, an emoji, quotes and text that looks like SQL are copied as they were, and the IDs 0 and the largest safe integer survive", () => {
    const names = [
      "Alevín Ñandú ⚽ 'x'",
      '"; DROP TABLE parent; --\nline',
    ] as const;
    const biggest = Number.MAX_SAFE_INTEGER;
    const { before, after } = rebuild(
      migrateTestDatabase,
      rebuildParent(),
      (db) => {
        db.run(sql`insert into parent (id, name) values (1, ${names[0]})`);
        db.run(sql`insert into parent (id, name) values (2, ${names[1]})`);
        db.run(sql`insert into child (id, parent_id, label) values
          (0, 1, ${names[1]}), (${biggest}, 2, ${names[0]})`);
      },
    );
    expect(after.parent).toEqual([
      { id: 1, name: names[0] },
      { id: 2, name: names[1] },
    ]);
    expect(after.child).toEqual(before.child);
    expect(after.child.map((row) => row.id)).toEqual([0, biggest]);
  });

  // S14
  it("RF-145: after the helper has run the rebuild, foreign keys are on again: a parent deletes its children and a stray child is rejected", () => {
    const { db } = rebuild(migrateTestDatabase, rebuildParent(), seedToy);
    expect(foreignKeysState(db)).toBe(1);
    expect(
      failureOf(() =>
        db.run(sql`insert into child (parent_id, label) values (99, 'x')`),
      ),
    ).toMatch(FOREIGN_KEY_FAILED);
    db.run(sql`delete from parent where id = 1`);
    expect(readToy(db).child.map((row) => row.id)).toEqual([4, 5]);
  });
});

describe("a rebuild that is interrupted", () => {
  // S17
  it.each([1, 0])(
    "RF-145: the rebuild and a failing migration after it are one transaction: nothing of the rebuild stays, the journal keeps 0000 and foreign keys are as found (found %s)",
    (found) => {
      const root = toyProject([TOY_BASE]);
      enterProject(root);
      const db = createTestDatabase();
      seedToy(db);
      db.run(sql.raw(`pragma foreign_keys = ${found ? "on" : "off"}`));
      const before = readToy(db);
      setToyMigrations(root, [TOY_BASE, rebuildParent(), BROKEN]);

      expect(() => migrateTestDatabase(db)).toThrow();

      expect(readToy(db)).toEqual(before);
      expect(appliedToyMigrations(db)).toBe(1);
      const columns = db
        .all<{ name: string }>(sql`pragma table_info(parent)`)
        .map((column) => column.name);
      expect(columns).toEqual(["id", "name"]);
      const tables = db
        .all<{ name: string }>(
          sql`select name from sqlite_master where type = 'table' and name in ('__new_parent', 'later')`,
        )
        .map((table) => table.name);
      expect(tables).toEqual([]);
      expect(foreignKeysState(db)).toBe(found);
    },
  );
});
