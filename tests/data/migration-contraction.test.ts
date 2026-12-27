/// <reference types="node" />
// T009 (S18, RF-145, RF-146): migration 0003, the contraction, as the guards of T004 see it. It is a
// generated migration: its snapshot differs from 0002's, it carries no marker, only 0002 is a data
// migration, and the frozen list has its line. Drizzle-kit's own snapshot is the oracle for what it
// changed: only `players`, which keeps exactly `id`, `name` and `number`. The SQL of the migration
// is not pinned here: the upgrade tests of T006 decide whether it keeps every row.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { FROZEN_MIGRATIONS } from "./frozen-migrations";
import {
  MARKER,
  REAL_MIGRATIONS,
  readJournal,
  required,
  sha256,
  snapshotName,
} from "./migration-folders";
import type { MigrationSnapshot } from "./migration-folders";
import { frozenProblems, inspectMigrations } from "./migration-guards";

const entries = readJournal(REAL_MIGRATIONS).entries;

function snapshotOf(idx: number): MigrationSnapshot {
  return JSON.parse(
    readFileSync(join(REAL_MIGRATIONS, "meta", snapshotName(idx)), "utf8"),
  ) as MigrationSnapshot;
}

describe("migration 0003, the contraction of players", () => {
  it("RF-145: the journal has four migrations, and the fourth is 0003", () => {
    expect(entries).toHaveLength(4);
    expect(required(entries[3]).tag).toMatch(/^0003_/);
  });

  it("RF-145: 0003 is a generated migration: no marker, not a data migration, no problem for the guards, and only 0002 is a data migration", () => {
    const tag = required(entries[3]).tag;
    const text = readFileSync(join(REAL_MIGRATIONS, `${tag}.sql`), "utf8");
    const { dataTags, problems } = inspectMigrations(REAL_MIGRATIONS);

    expect(text).not.toContain(MARKER);
    expect(dataTags).toEqual([required(entries[2]).tag]);
    expect(dataTags).not.toContain(tag);
    expect(problems).toEqual([]);
  });

  it("RF-145: its snapshot differs from 0002's in players only, which keeps exactly id, name and number", () => {
    const before = snapshotOf(2).tables;
    const after = snapshotOf(3).tables;

    expect(Object.keys(after).sort()).toEqual(Object.keys(before).sort());
    expect(Object.keys(required(after.players).columns).sort()).toEqual([
      "id",
      "name",
      "number",
    ]);
    expect(Object.keys(required(before.players).columns)).toEqual(
      expect.arrayContaining(["team_id", "is_active"]),
    );
    for (const table of Object.keys(before).filter((t) => t !== "players")) {
      expect(after[table]).toEqual(before[table]);
    }
  });

  it("RF-145: the frozen list has the line of 0003, with its journal time and the SHA-256 of its file, and the four lines hold", () => {
    const { tag, when } = required(entries[3]);
    const line = FROZEN_MIGRATIONS[3];

    expect(FROZEN_MIGRATIONS).toHaveLength(4);
    expect(line).toEqual({
      tag,
      when,
      sha256: sha256(readFileSync(join(REAL_MIGRATIONS, `${tag}.sql`))),
    });
    expect(frozenProblems(REAL_MIGRATIONS, FROZEN_MIGRATIONS)).toEqual([]);
  });
});
