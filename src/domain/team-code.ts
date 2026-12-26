// The text of a team's QR code (RF-114, RF-116, RF-117). Pure: it imports only other domain files.
import type { Format } from "@/domain/format";
import { fitsInOneQrCode } from "@/domain/qr-capacity";
import { crc32, utf8Bytes } from "@/domain/text-bytes";

/** D92: every code starts with this, never with the app's URL scheme. */
export const TEAM_CODE_PREFIX = "PLANPER:";
/** RF-122: the version of the code format written by this app. */
export const TEAM_CODE_VERSION = 1;

/** A player as a code carries it: name, number and active state, nothing else. */
export interface SharedPlayer {
  readonly name: string;
  readonly number: string;
  readonly isActive: boolean;
}

/** A team as a code carries it: name, category, default format and its players. */
export interface SharedTeam {
  readonly name: string;
  readonly category: string | null;
  readonly defaultFormat: Format;
  readonly players: readonly SharedPlayer[];
}

export type TeamCodeEncoding =
  | { readonly kind: "code"; readonly text: string }
  | { readonly kind: "tooLarge" };

/** RF-114: the text of the team's code; `tooLarge` when it does not fit in one QR code (RF-116). */
export function encodeTeamCode(team: SharedTeam): TeamCodeEncoding {
  const teamPart = JSON.stringify([
    team.name,
    team.category ?? "",
    team.defaultFormat,
    team.players.map((p) => [p.name, p.number, p.isActive ? 1 : 0]),
  ]);
  const check = crc32(utf8Bytes(teamPart)).toString(16).padStart(8, "0");
  const text = `${TEAM_CODE_PREFIX}${TEAM_CODE_VERSION}:${check}:${teamPart}`;
  return fitsInOneQrCode(text) ? { kind: "code", text } : { kind: "tooLarge" };
}
