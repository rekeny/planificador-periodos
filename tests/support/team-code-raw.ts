// Helpers of the toSharedTeam tests (T005): the value inside a good code, written by hand, and a
// copy of it with one field changed. This file holds no test calls.
import type { SharedTeam } from "@/domain/team-code";

export type Raw = [unknown, unknown, unknown, unknown[][]];
export type Field =
  "teamName" | "category" | "format" | "playerName" | "number" | "active";

export const good = (): Raw => [
  "Alevín A",
  "2014",
  6,
  [
    ["Juan", "7", 1],
    ["Luis", "00", 0],
  ],
];

export function withField(field: Field, value: unknown): Raw {
  const team = good();
  const first = team[3][0] as unknown[];
  if (field === "teamName") team[0] = value;
  if (field === "category") team[1] = value;
  if (field === "format") team[2] = value;
  if (field === "playerName") first[0] = value;
  if (field === "number") first[1] = value;
  if (field === "active") first[2] = value;
  return team;
}

/** The value of `field` in the team that was read, as the team carries it. */
export function readBack(team: SharedTeam, field: Field): unknown {
  const first = team.players[0];
  if (field === "teamName") return team.name;
  if (field === "category") return team.category;
  if (field === "format") return team.defaultFormat;
  if (field === "playerName") return first?.name;
  if (field === "number") return first?.number;
  return first?.isActive;
}

export const TEXT_FIELDS = ["teamName", "category", "playerName"] as const;
export const LABEL: Record<Field, string> = {
  teamName: "team name",
  category: "category",
  format: "format",
  playerName: "player name",
  number: "number",
  active: "active value",
};
