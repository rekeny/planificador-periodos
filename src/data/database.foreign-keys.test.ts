// T002: the app opens its database, migrates it with foreign keys off and turns them on afterwards
// (RF-011 RF-082 RF-145, ADR-011 decision 3). `expo-sqlite` is the double of
// tests/data/expo-sqlite-double.ts on a real SQLite file. The double has no hook to make one
// statement fail, so this file wraps its `openDatabaseSync` (`mockPlan`): it can fail a chosen
// statement and counts `closeSync`. The order of the statements is checked by
// tests/data/pragma-order.ts; the replaced test of that order is in database.test.ts.
import { sql } from "drizzle-orm";
import type { AppDatabase } from "@/data/database-types";
import {
  BUNDLE_THAT_FAILS,
  REAL_BUNDLE,
  launchApp,
} from "../../tests/data/database-fixtures";
import { sqliteDouble } from "../../tests/data/expo-sqlite-double";
import { pragmaOrderProblems } from "../../tests/data/pragma-order";

const mockPlan: { failOn: RegExp | null; closes: number } = {
  failOn: null,
  closes: 0,
};

jest.mock("expo-sqlite", () => {
  const actual = jest.requireActual("../../tests/data/expo-sqlite-double");
  const check = (source: string): void => {
    if (mockPlan.failOn?.test(source)) {
      throw new Error(`planned failure: ${source}`);
    }
  };
  return {
    ...actual,
    openDatabaseSync: (...args: unknown[]) => {
      const client = actual.openDatabaseSync(...args);
      return {
        ...client,
        execSync: (source: string) => {
          check(source);
          return client.execSync(source);
        },
        prepareSync: (source: string) => {
          check(source);
          return client.prepareSync(source);
        },
        runSync: (source: string, ...rest: unknown[]) => {
          check(source);
          return client.runSync(source, ...rest);
        },
        closeSync: () => {
          mockPlan.closes += 1;
          return client.closeSync();
        },
      };
    },
  };
});

beforeEach(() => {
  sqliteDouble.reset();
  mockPlan.failOn = null;
  mockPlan.closes = 0;
});

const readForeignKeys = (db: AppDatabase): unknown =>
  db.all(sql`pragma foreign_keys`);

describe("the order checker refuses what today's database.ts does", () => {
  const MIGRATION = [
    'CREATE TABLE IF NOT EXISTS "__drizzle_migrations" (id SERIAL PRIMARY KEY)',
    "SELECT id, hash, created_at FROM __drizzle_migrations",
    "BEGIN",
    "CREATE TABLE `teams` (`id` integer)",
    'INSERT INTO "__drizzle_migrations" ("hash") VALUES (?)',
    "COMMIT",
  ];
  const WAL = "PRAGMA journal_mode = WAL";
  const OFF = "PRAGMA foreign_keys = OFF";
  const ON = "PRAGMA foreign_keys = ON";
  const right = [WAL, OFF, ...MIGRATION, ON];
  const [journalTable, select, begin, create, insert, commit] = MIGRATION as [
    string,
    string,
    string,
    string,
    string,
    string,
  ];

  // S4: the right list, and the right list with the lines drizzle-kit writes in a rebuild.
  it.each([
    ["the right list", right],
    [
      "the right list, with the PRAGMA lines of a rebuild inside the transaction",
      [
        WAL,
        OFF,
        journalTable,
        select,
        begin,
        "PRAGMA foreign_keys=OFF;",
        create,
        insert,
        "PRAGMA foreign_keys=ON;",
        commit,
        ON,
      ],
    ],
    [
      "the pragmas in lower case and with no spaces",
      [
        "pragma journal_mode=wal",
        "pragma foreign_keys=off",
        ...MIGRATION,
        "pragma foreign_keys=on",
      ],
    ],
  ])("RF-011 RF-082 RF-145: it accepts %s", (_name, statements) => {
    expect(pragmaOrderProblems(statements)).toEqual([]);
  });

  // S4: every wrong order, one by one. The first is what database.ts does today.
  it.each([
    [
      "ON before BEGIN, and no OFF (today's database.ts)",
      [ON, WAL, ...MIGRATION],
    ],
    ["ON before the first CREATE", [WAL, OFF, ON, ...MIGRATION]],
    [
      "OFF after BEGIN",
      [WAL, journalTable, select, begin, OFF, create, insert, commit, ON],
    ],
    ["no OFF at all", [WAL, ...MIGRATION, ON]],
    ["no ON after COMMIT", [WAL, OFF, ...MIGRATION]],
    [
      "an ON only inside the transaction",
      [WAL, OFF, journalTable, select, begin, create, ON, insert, commit],
    ],
    [
      "a foreign keys statement after the last ON",
      [WAL, OFF, ...MIGRATION, ON, OFF],
    ],
    ["WAL after the first CREATE", [OFF, ...MIGRATION, WAL, ON]],
    ["no WAL", [OFF, ...MIGRATION, ON]],
    ["no migrator transaction", [WAL, OFF, ON]],
  ])("RF-011 RF-082 RF-145: it refuses %s", (_name, statements) => {
    expect(pragmaOrderProblems(statements)).not.toEqual([]);
  });
});

describe("a failure while opening", () => {
  // S18: today's behaviour, kept.
  it("RF-011 RF-082 RF-145: a throw at the open rejects with that error, gives no database, and the next launch opens with foreign keys on", async () => {
    sqliteDouble.failNextOpen(new Error("disk full"));
    const failed = launchApp();
    await expect(failed.data.openAppDatabase()).rejects.toThrow("disk full");
    expect(() => failed.data.getDatabase()).toThrow(/database/i);

    const next = launchApp();
    await next.data.openAppDatabase();
    expect(sqliteDouble.openCalls()).toHaveLength(2);
    expect(readForeignKeys(next.data.getDatabase())).toEqual([
      { foreign_keys: 1 },
    ]);
  });

  // S19. T009 (rule 4): the app writes its pragma as `PRAGMA foreign_keys = ON`, with spaces, and
  // drizzle-kit writes the one inside the rebuild of `players` (migration 0003) as `foreign_keys=ON`,
  // which the old pattern also matched: the failure would have been the migration's, not the app's.
  it.each([
    ["PRAGMA journal_mode", /pragma\s+journal_mode/i, REAL_BUNDLE],
    [
      "PRAGMA foreign_keys = OFF",
      /pragma\s+foreign_keys\s*=\s*off/i,
      REAL_BUNDLE,
    ],
    ["the migration", null, BUNDLE_THAT_FAILS],
    [
      "the last PRAGMA foreign_keys = ON",
      /pragma foreign_keys = on/i,
      REAL_BUNDLE,
    ],
  ])(
    "RF-011 RF-082 RF-145: a throw at %s closes the connection once, rejects, gives no database, and the next launch opens with foreign keys on",
    async (_name, failOn, bundle) => {
      mockPlan.failOn = failOn;
      const failed = launchApp(bundle);
      await expect(failed.data.openAppDatabase()).rejects.toThrow();
      expect(mockPlan.closes).toBe(1);
      expect(() => failed.data.getDatabase()).toThrow(/database/i);

      mockPlan.failOn = null;
      const next = launchApp();
      await next.data.openAppDatabase();
      expect(sqliteDouble.openCalls()).toHaveLength(2);
      expect(mockPlan.closes).toBe(1);
      expect(readForeignKeys(next.data.getDatabase())).toEqual([
        { foreign_keys: 1 },
      ]);
    },
  );

  // S20
  it("RF-145: when only the last PRAGMA foreign_keys = ON throws, the migrations had committed: the file has every table and the next launch migrates nothing", async () => {
    mockPlan.failOn = /pragma foreign_keys = on/i;
    const failed = launchApp();
    await expect(failed.data.openAppDatabase()).rejects.toThrow(
      "planned failure",
    );
    expect(sqliteDouble.tablesOnDisk()).toHaveLength(6);
    expect(sqliteDouble.appliedMigrations()).toBe(
      REAL_BUNDLE.journal.entries.length,
    );

    mockPlan.failOn = null;
    const before = sqliteDouble.statements().length;
    const next = launchApp();
    await next.data.openAppDatabase();
    const later = sqliteDouble.statements().slice(before).join("\n");
    expect(later).not.toMatch(/create table `?teams/i);
    expect(later).not.toMatch(/insert into "__drizzle_migrations"/i);
    expect(sqliteDouble.appliedMigrations()).toBe(
      REAL_BUNDLE.journal.entries.length,
    );
    expect(readForeignKeys(next.data.getDatabase())).toEqual([
      { foreign_keys: 1 },
    ]);
  });
});
