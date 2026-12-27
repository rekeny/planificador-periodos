// T009 (S3, S4): `players` after migration 0003 drops `team_id` and `is_active`, on a new database
// and on one upgraded from the first schema (RF-145, E-122). What the rebuild must keep is read
// through PRAGMA, never from the text of the SQL: the table keeps autoincrementing, the foreign
// keys of `call_up_entries` and `memberships` still point at a table called `players`, and no
// `__new_players` is left behind.
import { sql } from "drizzle-orm";
import type { AppDatabase } from "@/data/database-types";
import { sqliteDouble } from "../../tests/data/expo-sqlite-double";
import { upgradeOnTestDatabase } from "../../tests/data/memberships-upgrade";
import {
  FOREIGN_KEY_FAILED,
  addMatch,
  addTeam,
  failureOf,
  openDatabase,
} from "../../tests/data/schema-fixtures";

jest.mock("expo-sqlite", () =>
  jest.requireActual("../../tests/data/expo-sqlite-double"),
);

beforeEach(() => sqliteDouble.reset());

const rows = <T>(db: AppDatabase, query: string): T[] =>
  db.all<T>(sql.raw(query));

interface TableInfo {
  name: string;
  type: string;
  not_null: number;
  dflt_value: string | null;
  pk: number;
}

/** Every table and index of the app as PRAGMA describes it, not as its SQL text is written. */
function shapeOf(db: AppDatabase) {
  const tables = rows<{ name: string }>(
    db,
    "select name from sqlite_master where type = 'table' and name not like 'sqlite_%' and name not like '%drizzle%' order by name",
  ).map((table) => table.name);
  return tables.map((name) => ({
    name,
    columns: rows<TableInfo>(
      db,
      `select name, lower(type) as type, "notnull" as not_null, dflt_value, pk from pragma_table_info('${name}') order by cid`,
    ),
    foreignKeys: rows(
      db,
      `select "from" as col, "table" as parent, "to" as target, on_update, on_delete from pragma_foreign_key_list('${name}') order by "from"`,
    ),
    indexes: rows<{ name: string; unique: number; origin: string }>(
      db,
      `select name, "unique", origin from pragma_index_list('${name}') where origin = 'c' order by name`,
    ).map((index) => ({
      ...index,
      columns: rows(
        db,
        `select name from pragma_index_info('${index.name}') order by seqno`,
      ),
    })),
  }));
}

describe("players after the contraction, on a new database", () => {
  // S3
  it("RF-145: players has exactly the columns id, name and number, with no team and no state", () => {
    const db = openDatabase();
    expect(
      rows<TableInfo>(
        db,
        "select name, lower(type) as type, \"notnull\" as not_null, dflt_value, pk from pragma_table_info('players') order by cid",
      ),
    ).toEqual([
      { name: "id", type: "integer", not_null: 1, dflt_value: null, pk: 1 },
      { name: "name", type: "text", not_null: 1, dflt_value: null, pk: 0 },
      { name: "number", type: "text", not_null: 1, dflt_value: null, pk: 0 },
    ]);
    expect(
      rows(db, "select * from pragma_foreign_key_list('players')"),
    ).toEqual([]);
  });

  // S3
  it("RF-145: players still autoincrements, so the ID of a deleted player is not given again", () => {
    const db = openDatabase();
    db.run(sql`insert into players (name, number) values ('Ana', '1')`);
    db.run(sql`insert into players (name, number) values ('Luis', '2')`);
    expect(
      rows(db, "select seq from sqlite_sequence where name = 'players'"),
    ).toEqual([{ seq: 2 }]);
    db.run(sql`delete from players where id = 2`);
    db.run(sql`insert into players (name, number) values ('Eva', '3')`);
    expect(rows(db, "select id from players order by id")).toEqual([
      { id: 1 },
      { id: 3 },
    ]);
  });

  // S3
  it("RF-145: the foreign keys of call_up_entries and memberships point at a table named players, and refuse a missing player", () => {
    const db = openDatabase();
    for (const child of ["call_up_entries", "memberships"]) {
      expect(
        rows(
          db,
          `select "from" as col, "table" as parent, on_delete from pragma_foreign_key_list('${child}') where "from" = 'player_id'`,
        ),
      ).toEqual([
        { col: "player_id", parent: "players", on_delete: "CASCADE" },
      ]);
    }
    const team = addTeam(db);
    const match = addMatch(db, team);
    expect(
      failureOf(() =>
        db.run(
          sql`insert into call_up_entries (match_id, player_id, player_name, player_number) values (${match}, 99, 'X', '1')`,
        ),
      ),
    ).toMatch(FOREIGN_KEY_FAILED);
    expect(
      failureOf(() =>
        db.run(
          sql`insert into memberships (team_id, player_id, is_active) values (${team}, 99, 1)`,
        ),
      ),
    ).toMatch(FOREIGN_KEY_FAILED);
    expect(
      rows(
        db,
        "select name from sqlite_master where instr(name, '__new_players') > 0 or instr(coalesce(sql, ''), '__new_players') > 0",
      ),
    ).toEqual([]);
  });
});

describe("a new install and an upgraded database", () => {
  // S4
  it("RF-145 E-122: have the same tables, columns, keys, foreign keys with their actions and indexes, and no __new_players is left", () => {
    const fresh = shapeOf(openDatabase());
    const { db } = upgradeOnTestDatabase();
    const upgraded = shapeOf(db);

    expect(upgraded).toEqual(fresh);
    expect(fresh.map((table) => table.name)).toEqual([
      "call_up_entries",
      "marks",
      "matches",
      "memberships",
      "players",
      "teams",
    ]);
    expect(
      rows(
        db,
        "select name from sqlite_master where instr(name, '__new_players') > 0 or instr(coalesce(sql, ''), '__new_players') > 0",
      ),
    ).toEqual([]);
    expect(rows(db, "pragma foreign_key_check")).toEqual([]);
  });
});
