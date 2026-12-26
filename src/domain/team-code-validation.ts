// Is a team read from a code valid? (RF-121, D96, D109). Pure: it imports only other domain files.
import { isFormat, type Format } from "@/domain/format";
import {
  validatePlayerInput,
  validateTeamInput,
} from "@/domain/squad-validation";
import type { SharedPlayer, SharedTeam } from "@/domain/team-code";

/** Longest name or category (RF-013 of spec 001); equal to NAME_MAX_LENGTH of src/ui/input-limits.ts. */
export const TEXT_MAX_LENGTH = 40;

// A high surrogate with no low one after it, or a low one with no high one before it.
const LONE_SURROGATE =
  /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/;

// The SQLite of the device ends a text at this character, so it would be saved cut (F-003-10).
const NUL = "\u0000";

/** A text the app saves unchanged: at most 40 units, no lone surrogate (F-003-04) and no U+0000. */
function isSavableText(text: string): boolean {
  return (
    text.length <= TEXT_MAX_LENGTH &&
    !LONE_SURROGATE.test(text) &&
    !text.includes(NUL)
  );
}

/** A name or category the forms would save unchanged (`trim()` removes nothing), at most 40 units. */
function isSavableName(text: string, trimmed: string): boolean {
  return text === trimmed && isSavableText(text);
}

function toPlayer(value: unknown): SharedPlayer | null {
  if (!Array.isArray(value) || value.length !== 3) return null;
  const [name, number, active] = value as unknown[];
  if (typeof name !== "string" || typeof number !== "string") return null;
  if (active !== 0 && active !== 1) return null;
  const checked = validatePlayerInput({ name, number });
  if (checked.kind !== "valid") return null;
  if (!isSavableName(name, checked.value.name)) return null;
  return { name, number, isActive: active === 1 };
}

function toPlayers(list: readonly unknown[]): SharedPlayer[] | null {
  const players: SharedPlayer[] = [];
  for (const item of list) {
    const player = toPlayer(item);
    if (player === null) return null;
    players.push(player);
  }
  return players;
}

/** Whether the name and the category are saved by the team form exactly as they are. */
function areSavableTexts(name: string, category: string): boolean {
  const checked = validateTeamInput({ name, category });
  if (checked.kind !== "valid") return false;
  return (
    isSavableName(name, checked.value.name) &&
    isSavableName(category, checked.value.category ?? "")
  );
}

function isFormatValue(value: unknown): value is Format {
  return typeof value === "number" && isFormat(value);
}

/** The team inside a parsed version 1 code, or null when any value is not valid. Never fixes a value. */
export function toSharedTeam(value: unknown): SharedTeam | null {
  if (!Array.isArray(value) || value.length !== 4) return null;
  const [name, category, format, list] = value as unknown[];
  if (typeof name !== "string" || typeof category !== "string") return null;
  if (!isFormatValue(format) || !Array.isArray(list)) return null;
  if (!areSavableTexts(name, category)) return null;
  const players = toPlayers(list as unknown[]);
  if (players === null) return null;
  return {
    name,
    category: category === "" ? null : category,
    defaultFormat: format,
    players,
  };
}
