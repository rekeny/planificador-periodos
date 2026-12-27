// T005 (RF-145, E-122): the census of the fixture of before spec 004. Every kind of row that
// "Test strategy" of `plan.md` asks for is there, so an upgrade test on it meets each of them.
import { pre004Rows } from "../support/pre-004-database";
import type { Pre004Rows } from "../support/pre-004-database";

type Kind = [string, (rows: Pre004Rows) => boolean];
const withPlayers = (rows: Pre004Rows) =>
  new Set(rows.players.map((p) => p.team_id));
const gaps = (ids: number[]) =>
  ids.some((id, i) => i > 0 && id - (ids[i - 1] as number) > 1);

const KINDS: Kind[] = [
  [
    "a team with no players",
    (r) => r.teams.some((t) => !withPlayers(r).has(t.id)),
  ],
  [
    "a team with players and no matches",
    (r) =>
      r.teams.some(
        (t) =>
          withPlayers(r).has(t.id) &&
          !r.matches.some((m) => m.team_id === t.id),
      ),
  ],
  [
    "an imported team, «Alevín A (2)», whose players were created in one batch",
    (r) => {
      const team = r.teams.find((t) => t.name === "Alevín A (2)");
      const ids = r.players
        .filter((p) => p.team_id === team?.id)
        .map((p) => p.id);
      return (
        ids.length > 1 && ids.every((id, i) => id === (ids[0] as number) + i)
      );
    },
  ],
  [
    "about 40 players or more, most with accented names",
    (r) =>
      r.players.length >= 40 &&
      r.players.filter((p) => /[áéíóúñü]/i.test(p.name)).length >= 30,
  ],
  [
    "the number «00» and the number «0»",
    (r) => ["00", "0"].every((n) => r.players.some((p) => p.number === n)),
  ],
  [
    "deactivated players in at least two teams",
    (r) =>
      new Set(r.players.filter((p) => p.is_active === 0).map((p) => p.team_id))
        .size >= 2,
  ],
  [
    "two separate Juan 7 in two teams, with different IDs (E-122)",
    (r) => {
      const juans = r.players.filter(
        (p) => p.name === "Juan" && p.number === "7",
      );
      return (
        juans.length === 2 &&
        juans[0]?.id !== juans[1]?.id &&
        juans[0]?.team_id !== juans[1]?.team_id
      );
    },
  ],
  [
    "a gap in the IDs left by a deleted team, in teams, players and matches",
    (r) =>
      gaps(r.teams.map((t) => t.id)) &&
      gaps(r.players.map((p) => p.id)) &&
      gaps(r.matches.map((m) => m.id)),
  ],
  [
    "a call-up that keeps a name and a number that differ from the player's now (RF-019), and others that do not",
    (r) => {
      const differs = (e: Pre004Rows["callUpEntries"][number]) => {
        const p = r.players.find((x) => x.id === e.player_id);
        return p?.name !== e.player_name || p?.number !== e.player_number;
      };
      return (
        r.callUpEntries.some(differs) &&
        r.callUpEntries.some((e) => !differs(e))
      );
    },
  ],
  [
    "starters and subs",
    (r) => ["starter", "sub"].every((m) => r.marks.some((k) => k.mark === m)),
  ],
  [
    "overtime columns, in marks and in matches",
    (r) =>
      r.marks.some((k) => k.column_kind === "overtime") &&
      r.matches.some((m) => m.overtime_count > 0),
  ],
  [
    "matches with and without a result, and without a time",
    (r) =>
      r.matches.some((m) => m.home_score !== null) &&
      r.matches.some((m) => m.home_score === null) &&
      r.matches.some((m) => m.time === null),
  ],
];

describe("the fixture holds every kind of row of the plan", () => {
  // S4
  it.each(KINDS)("RF-145 E-122: it holds %s", (_kind, holds) => {
    expect(holds(pre004Rows())).toBe(true);
  });
});
