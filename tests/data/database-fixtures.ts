// Helpers of the start-up tests (T029). This file holds no test calls. The modules under test do
// not exist until the Implementer writes them, so they are loaded at run time with
// `jest.requireActual` (a missing file then fails the test with "Cannot find module" instead of
// breaking `tsc`). Expected API:
//   "@/data/database"        openAppDatabase(): Promise<void>   opens the file and migrates, once
//                            getDatabase(): AppDatabase          throws a clear error until opened
//   "@/state/database-ready" initializeDatabase(): Promise<void> what the root layout calls
// A test that uses them registers the `expo-sqlite` double first:
//   jest.mock("expo-sqlite", () => jest.requireActual("<path>/tests/data/expo-sqlite-double"));
import bundle from "@/data/migrations/bundle";
import type { Db } from "./schema-fixtures";

export const DATABASE_MODULE = "@/data/database";
export const READY_MODULE = "@/state/database-ready";
export const BUNDLE_MODULE = "@/data/migrations/bundle";

export type DataModule = {
  openAppDatabase: () => Promise<void>;
  getDatabase: () => Db;
};
export type ReadyModule = { initializeDatabase: () => Promise<void> };
export type Bundle = {
  journal: typeof bundle.journal;
  migrations: Record<string, string>;
};

/** The bundle that ships with the app: every migration there is. */
export const REAL_BUNDLE: Bundle = bundle;

/** How many migrations the real bundle has: what `appliedMigrations()` reads after a first launch. */
export const REAL_MIGRATION_COUNT = bundle.journal.entries.length;

/** A migration that creates a table: what a launch that has one migration more applies. */
const EXTRA_NOTES_SQL =
  "CREATE TABLE `extra_notes` (`id` integer PRIMARY KEY NOT NULL);";

/** A migration that writes a table and then fails: nothing of it may stay. */
const BROKEN_SQL =
  "CREATE TABLE `half_made` (`id` integer PRIMARY KEY NOT NULL);\n--> statement-breakpoint\nTHIS IS NOT SQL;";

function withExtraMigration(base: Bundle, name: string, text: string): Bundle {
  const idx = base.journal.entries.length;
  const lastTime = Math.max(...base.journal.entries.map((item) => item.when));
  return {
    journal: {
      ...base.journal,
      entries: [
        ...base.journal.entries,
        {
          idx,
          version: "6",
          when: lastTime + 1000,
          tag: `${String(idx).padStart(4, "0")}_${name}`,
          breakpoints: true,
        },
      ],
    },
    migrations: {
      ...base.migrations,
      [`m${String(idx).padStart(4, "0")}`]: text,
    },
  };
}

/**
 * The two bundles that add a migration to `base`: one that works and one that fails halfway. The
 * extra migration always takes the next free index, so it comes after the last migration of the
 * base and never replaces one, whatever their number.
 */
export function bundlesAfter(base: Bundle): {
  withOneMore: Bundle;
  thatFails: Bundle;
} {
  return {
    withOneMore: withExtraMigration(base, "extra_notes", EXTRA_NOTES_SQL),
    thatFails: withExtraMigration(base, "broken", BROKEN_SQL),
  };
}

const AFTER_REAL = bundlesAfter(REAL_BUNDLE);

/** The real bundle plus one more migration: an `extra_notes` table. */
export const BUNDLE_WITH_ONE_MORE: Bundle = AFTER_REAL.withOneMore;

/** The real bundle plus a migration that writes a table and then fails. */
export const BUNDLE_THAT_FAILS: Bundle = AFTER_REAL.thatFails;

/**
 * `base` cut to its first migration (entry 0 and `m0000`): the app as it was before spec 004
 * (RF-145). A launch with it creates the five tables of specs 001-003, and a later launch with the
 * real bundle upgrades the file.
 */
export function firstSchemaOf(base: Bundle): Bundle {
  const first = base.journal.entries.slice(0, 1);
  return {
    journal: { ...base.journal, entries: first },
    migrations: Object.fromEntries(
      Object.entries(base.migrations).filter(([key]) => key === "m0000"),
    ),
  };
}

/** The real bundle cut to its first migration. */
export const BUNDLE_AT_FIRST_SCHEMA: Bundle = firstSchemaOf(REAL_BUNDLE);

export type Launch = { data: DataModule; ready: ReadyModule };

/**
 * One launch of the app: fresh copies of `database.ts` and `database-ready.ts` (nothing opened
 * yet), as after killing the app. The files the `expo-sqlite` double wrote stay, like the file
 * on the device. `withBundle` replaces the migration bundle for this launch only.
 */
export function launchApp(withBundle: Bundle = REAL_BUNDLE): Launch {
  jest.dontMock(BUNDLE_MODULE);
  if (withBundle !== REAL_BUNDLE) {
    jest.doMock(BUNDLE_MODULE, () => ({
      __esModule: true,
      default: withBundle,
    }));
  }
  let launch: Launch | undefined;
  jest.isolateModules(() => {
    launch = {
      data: jest.requireActual<DataModule>(DATABASE_MODULE),
      ready: jest.requireActual<ReadyModule>(READY_MODULE),
    };
  });
  jest.dontMock(BUNDLE_MODULE);
  if (!launch) throw new Error("the launch did not load");
  return launch;
}
