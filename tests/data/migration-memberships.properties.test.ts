// T010 (RF-145, RF-146, E-122): the upgrade of T006 on random old databases. A fast-check property
// seeds a random database at the first schema (teams, players, deactivations, matches, call-ups
// with snapshots, marks, overtimes and deleted teams that leave gaps), upgrades it through the real
// migrations and checks that every row is kept. Path A is the test database (`migrateTestDatabase`,
// a fresh in-memory database per run, the configured number of runs); path B is the app itself
// (`openAppDatabase` over the `expo-sqlite` double, two launches per run, which is much slower, so
// it has fewer runs). The examples of S3 run first in the same property.
import { assert, asyncProperty, property, sample, string } from "fast-check";
import type { Arbitrary } from "fast-check";
import {
  pre004World,
  rawWorld,
  rawWorldOf,
  worldOf,
} from "../support/pre-004-arbitraries";
import type { Pre004World, RawWorld } from "../support/pre-004-arbitraries";
import { kindsOf } from "../support/pre-004-world-seed";
import { sqliteDouble } from "./expo-sqlite-double";
import {
  expectUpgraded,
  upgradeWorld,
  upgradeWorldThroughTheApp,
} from "./memberships-property";
import { membershipsOf } from "./memberships-upgrade";

jest.mock("expo-sqlite", () => jest.requireActual("./expo-sqlite-double"));

afterAll(() => sqliteDouble.reset());

const NOTHING: RawWorld = {
  teams: [],
  players: [],
  matches: [],
  entries: [],
  marks: [],
};
const team = (deleted = false): RawWorld["teams"][number] => ({
  name: "Equipo",
  category: null,
  format: 6,
  deleted,
});
const player = (teamIndex: number): RawWorld["players"][number] => ({
  team: teamIndex,
  name: "Juan",
  number: "7",
  active: 1,
});

// S3: no row at all, only teams, one team with one player (ID 1), only deleted teams, and the
// largest ID of the database in a team that was deleted.
const EXAMPLES: [Pre004World][] = [
  NOTHING,
  { ...NOTHING, teams: [team(), team()] },
  { ...NOTHING, teams: [team()], players: [player(0)] },
  { ...NOTHING, teams: [team(true)], players: [player(0), player(0)] },
  {
    ...NOTHING,
    teams: [team(), team(true)],
    players: [player(0), player(1), player(1)],
  },
].map((raw) => [worldOf(raw)]);

describe("the upgrade on random old databases", () => {
  // S1, S3
  it("RF-145 RF-146 E-122: on the test database every row is kept, the memberships are the old teams and states, and each team's code is the same", () => {
    assert(
      property(pre004World, (world) => {
        expectUpgraded(upgradeWorld(world), world);
      }),
      { examples: EXAMPLES },
    );
  });

  // S1, S3
  it("RF-145 RF-146 E-122: through the app, two launches, every row is kept, the memberships are the old teams and states, and each team's code is the same", async () => {
    await assert(
      asyncProperty(pre004World, async (world) => {
        expectUpgraded(await upgradeWorldThroughTheApp(world), world);
      }),
      { examples: EXAMPLES, numRuns: 200 },
    );
  });

  // S4
  it("RF-145 E-122: players with one name and number, in one team and in two, are never joined: there are as many memberships as players", () => {
    const twins: Arbitrary<Pre004World> = rawWorld.map((raw) =>
      worldOf({
        ...raw,
        players: raw.players.map((p) => ({ ...p, name: "Juan", number: "7" })),
      }),
    );
    assert(
      property(twins, (world) => {
        const db = upgradeWorld(world);
        const members = membershipsOf(db);
        expect(members).toHaveLength(world.kept.players.length);
        expect(new Set(members.map((m) => m.player_id)).size).toBe(
          world.kept.players.length,
        );
        expectUpgraded(db, world);
      }),
    );
  });

  // S5
  it("RF-145 RF-146: any text of a name, a category and a number, with spaces at the ends, quotes, line feeds and SQL, is not changed by the upgrade or in a team's code", () => {
    const grapheme = (max: number) =>
      string({ unit: "grapheme", minLength: 1, maxLength: max }).filter(
        (text) => !text.includes("\u0000"),
      );
    const anything = rawWorldOf(grapheme(40), grapheme(4)).map(worldOf);
    assert(
      property(anything, (world) => {
        expectUpgraded(upgradeWorld(world), world);
      }),
      { examples: EXAMPLES },
    );
  });
});

describe("the generator of old databases", () => {
  // S2
  it("RF-145: 300 samples hold an empty database, a team without players, a deactivated player, a gap in the IDs, a call-up that differs from the player, an overtime, two equal players in two teams, a 00 and an emoji", () => {
    const worlds = sample(pre004World, { numRuns: 300, seed: 20261227 });
    const found: Record<string, number> = {};
    for (const world of worlds) {
      for (const [kind, has] of Object.entries(kindsOf(world))) {
        found[kind] = (found[kind] ?? 0) + (has ? 1 : 0);
      }
    }

    expect(Object.keys(found).sort()).toEqual([
      "deactivatedPlayer",
      "doubleZero",
      "emoji",
      "emptyDatabase",
      "gapInTheIds",
      "overtime",
      "snapshotDiffers",
      "teamWithoutPlayers",
      "twoOfOneNameAndNumberInTwoTeams",
    ]);
    // The kinds with no sample at all, so a failure names them.
    expect(
      Object.entries(found)
        .filter(([, samples]) => samples === 0)
        .map(([kind]) => kind),
    ).toEqual([]);
  });
});
