// T002 S16: a migration that rebuilds a table, run by the app's own path (RF-145, RF-011,
// ADR-011 decision 3). `expo-sqlite` is the double of tests/data/expo-sqlite-double.ts on a real
// SQLite file, so Drizzle's expo driver, its migrator and `database.ts` run for real. The other
// foreign keys tests of the app are in database.foreign-keys.test.ts.
import { sql } from "drizzle-orm";
import type { AppDatabase } from "@/data/database-types";
import { REAL_BUNDLE, launchApp } from "../../tests/data/database-fixtures";
import type { Bundle } from "../../tests/data/database-fixtures";
import { sqliteDouble } from "../../tests/data/expo-sqlite-double";

jest.mock("expo-sqlite", () =>
  jest.requireActual("../../tests/data/expo-sqlite-double"),
);

beforeEach(() => sqliteDouble.reset());

// A rebuild of `players` as drizzle-kit writes it: with foreign keys on, DROP TABLE `players`
// deletes the call-up entries, the marks and the memberships through the cascades. Since T009
// `players` holds `id`, `name` and `number`, so the rebuild adds a column to those three.
const NEXT = REAL_BUNDLE.journal.entries.length;
const REBUILD_PLAYERS = [
  "PRAGMA foreign_keys=OFF;",
  "CREATE TABLE `__new_players` (\n\t`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,\n\t`name` text NOT NULL,\n\t`number` text NOT NULL,\n\t`nickname` text\n);",
  "INSERT INTO `__new_players`(`id`, `name`, `number`) SELECT `id`, `name`, `number` FROM `players`;",
  "DROP TABLE `players`;",
  "ALTER TABLE `__new_players` RENAME TO `players`;",
  "PRAGMA foreign_keys=ON;",
].join("\n--> statement-breakpoint\n");

const REBUILD_BUNDLE: Bundle = {
  journal: {
    ...REAL_BUNDLE.journal,
    entries: [
      ...REAL_BUNDLE.journal.entries,
      {
        idx: NEXT,
        version: "6",
        when:
          Math.max(...REAL_BUNDLE.journal.entries.map((e) => e.when)) + 1000,
        tag: `${String(NEXT).padStart(4, "0")}_rebuild_players`,
        breakpoints: true,
      },
    ],
  },
  migrations: {
    ...REAL_BUNDLE.migrations,
    [`m${String(NEXT).padStart(4, "0")}`]: REBUILD_PLAYERS,
  },
};

describe("the rebuild of a table through the app's own path", () => {
  // S16
  it("RF-145 RF-011: a rebuild of players keeps both call-up entries, the three marks, the two memberships and the two players, and foreign keys are on afterwards", async () => {
    const first = launchApp();
    await first.data.openAppDatabase();
    const db = first.data.getDatabase();
    db.run(
      sql`insert into teams (id, name, default_format) values (1, 'Alevín A', 6)`,
    );
    db.run(
      sql`insert into players (id, name, number) values (1, 'Ana', '7'), (2, 'Luis', '00')`,
    );
    db.run(
      sql`insert into memberships (team_id, player_id, is_active) values (1, 1, 1), (1, 2, 0)`,
    );
    db.run(
      sql`insert into matches (id, team_id, format, date) values (1, 1, 6, '2026-11-11')`,
    );
    db.run(
      sql`insert into call_up_entries (id, match_id, player_id, player_name, player_number) values (1, 1, 1, 'Ana', '7'), (2, 1, 2, 'Luis', '00')`,
    );
    db.run(
      sql`insert into marks (call_up_entry_id, column_kind, column_number, mark) values (1, 'period', 1, 'starter'), (1, 'period', 2, 'sub'), (2, 'period', 1, 'sub')`,
    );
    const read = (database: AppDatabase) => ({
      entries: database.all(sql`select * from call_up_entries order by id`),
      marks: database.all(
        sql`select * from marks order by call_up_entry_id, column_number`,
      ),
      players: database.all(
        sql`select id, name, number from players order by id`,
      ),
      memberships: database.all(
        sql`select * from memberships order by player_id`,
      ),
    });
    const before = read(db);

    const second = launchApp(REBUILD_BUNDLE);
    await second.data.openAppDatabase();
    const after = read(second.data.getDatabase());

    expect(sqliteDouble.appliedMigrations()).toBe(NEXT + 1);
    expect(after.entries).toHaveLength(2);
    expect(after.marks).toHaveLength(3);
    expect(after.players).toHaveLength(2);
    expect(after.memberships).toHaveLength(2);
    expect(after).toEqual(before);
    expect(second.data.getDatabase().all(sql`pragma foreign_keys`)).toEqual([
      { foreign_keys: 1 },
    ]);
  });
});
