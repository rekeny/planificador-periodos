// T006 (RF-131, RF-145, E-122): the upgrade that adds `memberships` and fills it from every player.
// The data of before spec 004 (`seedPre004` of T005) is upgraded on two paths: A, the test database
// (`migrateTestDatabase`), and B, the app itself (a first launch at the first schema, seeded, and a
// second launch with the real bundle). `players` is compared by `id`, `name` and `number` and the
// helpers never name `players.team_id` or `players.is_active` after the upgrade, so this file is
// byte-identical after T009 drops those columns.
import { sql } from "drizzle-orm";
import type { AppDatabase } from "@/data/database-types";
import { keptOf, readKept } from "../support/pre-004-database";
import { sqliteDouble } from "./expo-sqlite-double";
import {
  SIX_TABLES,
  expectedMemberships,
  membershipsOf,
  upgradeOnTestDatabase,
  upgradeThroughTheApp,
} from "./memberships-upgrade";
import type { Upgraded } from "./memberships-upgrade";
import { membershipCount, userTables } from "./schema-fixtures";

jest.mock("expo-sqlite", () => jest.requireActual("./expo-sqlite-double"));

beforeEach(() => sqliteDouble.reset());

const PATHS: [string, () => Promise<Upgraded>][] = [
  ["A: the test database", async () => upgradeOnTestDatabase()],
  ["B: the app, two launches", upgradeThroughTheApp],
];

function playersNamed(db: AppDatabase, name: string, number: string) {
  return db.all<{ id: number }>(
    sql`select id from players where name = ${name} and number = ${number} order by id`,
  );
}

describe.each(PATHS)(
  "the upgrade of the old data, path %s",
  (_path, upgrade) => {
    // S1, S4
    it("RF-131 RF-145: every seeded player has exactly one membership, with their old team and old active state, and there are as many memberships as players", async () => {
      const { db, rows } = await upgrade();

      expect(membershipsOf(db)).toEqual(expectedMemberships(rows));
      expect(membershipCount(db)).toBe(rows.players.length);
      expect(new Set(membershipsOf(db).map((m) => m.player_id)).size).toBe(
        rows.players.length,
      );
    });

    // S2, S4
    it("RF-145: every row of teams, matches, call_up_entries and marks is as written, and players is the same by id, name and number", async () => {
      const { db, rows } = await upgrade();

      expect(readKept(db)).toEqual(keptOf(rows));
    });

    // S3, S4
    it("RF-145: foreign_key_check is empty and foreign keys are on after the upgrade", async () => {
      const { db } = await upgrade();

      expect(db.all(sql`pragma foreign_key_check`)).toEqual([]);
      expect(db.all(sql`pragma foreign_keys`)).toEqual([{ foreign_keys: 1 }]);
      expect(userTables(db)).toEqual(SIX_TABLES);
    });

    // S5
    it("E-122 RF-145: the two Juan 7 of two teams stay two players with one membership each, in their own team, and a raw rename of one leaves the other as it was", async () => {
      const { db, rows } = await upgrade();
      const [first, second] = rows.players.filter(
        (p) => p.name === "Juan" && p.number === "7",
      );
      expect(first).toBeDefined();
      expect(second).toBeDefined();
      if (!first || !second) return;
      expect(first.id).not.toBe(second.id);
      expect(first.team_id).not.toBe(second.team_id);
      expect(playersNamed(db, "Juan", "7")).toEqual([
        { id: first.id },
        { id: second.id },
      ]);
      for (const juan of [first, second]) {
        expect(
          membershipsOf(db).filter((m) => m.player_id === juan.id),
        ).toEqual([
          {
            team_id: juan.team_id,
            player_id: juan.id,
            is_active: juan.is_active,
          },
        ]);
      }
      const before = membershipsOf(db);

      db.run(
        sql`update players set name = ${"Juan Carlos"} where id = ${first.id}`,
      );

      expect(playersNamed(db, "Juan", "7")).toEqual([{ id: second.id }]);
      expect(playersNamed(db, "Juan Carlos", "7")).toEqual([{ id: first.id }]);
      expect(membershipsOf(db)).toEqual(before);
    });

    // S11
    it("RF-017 RF-145: two players of one team with the same name and number stay two players with two memberships", async () => {
      const { db, rows } = await upgrade();
      const twins = rows.players.filter(
        (p) => p.name === "Rosa" && p.number === "3",
      );
      expect(twins).toHaveLength(2);

      const ids = twins.map((p) => p.id);
      expect(playersNamed(db, "Rosa", "3").map((p) => p.id)).toEqual(ids);
      expect(
        membershipsOf(db).filter((m) => ids.includes(m.player_id)),
      ).toEqual(
        twins.map((p) => ({
          team_id: p.team_id,
          player_id: p.id,
          is_active: p.is_active,
        })),
      );
    });

    // S12
    it("RF-145: names with a quote, an emoji, accents, a line feed and text that looks like SQL, and the numbers 0 and 00, are unchanged, and the IDs with gaps stay the same", async () => {
      const { db, rows } = await upgrade();
      const odd = rows.players.filter((p) =>
        [
          'Jaime "El Rápido"',
          "O'Neil",
          "Ana\\Luz",
          "Emoji 🏀 Pau",
          "Línea\nnueva",
          "x'); DROP TABLE players;--",
          "Zoë Ångström",
          "Álvaro Pérez",
          "Ana García",
        ].includes(p.name),
      );
      expect(odd).toHaveLength(9);

      const after = db.all<{
        id: number;
        name: string;
        number: string;
        kind: string;
      }>(
        sql`select id, name, number, typeof(number) as kind from players where id in (${sql.join(
          odd.map((p) => sql`${p.id}`),
          sql`, `,
        )}) order by id`,
      );
      expect(after).toEqual(
        odd.map((p) => ({
          id: p.id,
          name: p.name,
          number: p.number,
          kind: "text",
        })),
      );
      expect(after.map((p) => p.number)).toEqual(
        expect.arrayContaining(["00", "0"]),
      );
      const gaps = [15, 16, 17, 18];
      const ids = rows.players.map((p) => p.id);
      expect(gaps.some((id) => ids.includes(id))).toBe(false);
      const memberIds = membershipsOf(db).map((m) => m.player_id);
      expect([...memberIds].sort((a, b) => a - b)).toEqual(ids);
      expect(Math.max(...memberIds)).toBe(Math.max(...ids));
      expect(
        db.all<{ top: number }>(sql`select max(id) as top from players`)[0]
          ?.top,
      ).toBe(Math.max(...ids));
    });
  },
);
