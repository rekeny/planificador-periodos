// Reading the text of a team's QR code (RF-121, RF-122). Pure: it imports only other domain files.
import {
  TEAM_CODE_PREFIX,
  TEAM_CODE_VERSION,
  type SharedTeam,
} from "@/domain/team-code";
import { toSharedTeam } from "@/domain/team-code-validation";
import { crc32, utf8Bytes, utf8Length } from "@/domain/text-bytes";

export type TeamCodeReading =
  | { readonly kind: "team"; readonly team: SharedTeam }
  | { readonly kind: "notATeam" }
  | { readonly kind: "newerVersion" };

/** Bytes of the biggest QR code (version 40, level L): no text longer than this can be a code. */
const MAX_READABLE_BYTES = 2953;
const NOT_A_TEAM: TeamCodeReading = { kind: "notATeam" };
const VERSION_TOKEN = /^[1-9][0-9]*$/;
const CHECKED_TEAM_PART = /^([0-9a-f]{8}):([\s\S]*)/;

function readVersion1(body: string): TeamCodeReading {
  const match = CHECKED_TEAM_PART.exec(body);
  if (match === null) return NOT_A_TEAM;
  const [, check, teamPart] = match as unknown as [string, string, string];
  if (crc32(utf8Bytes(teamPart)).toString(16).padStart(8, "0") !== check) {
    return NOT_A_TEAM;
  }
  try {
    const team = toSharedTeam(JSON.parse(teamPart));
    return team === null ? NOT_A_TEAM : { kind: "team", team };
  } catch {
    return NOT_A_TEAM;
  }
}

/** What a text read by the camera is. Never throws, whatever the text. */
export function decodeTeamCode(text: string): TeamCodeReading {
  if (utf8Length(text) > MAX_READABLE_BYTES) return NOT_A_TEAM;
  if (!text.startsWith(TEAM_CODE_PREFIX)) return NOT_A_TEAM;
  const rest = text.slice(TEAM_CODE_PREFIX.length);
  const colon = rest.indexOf(":");
  const version = colon === -1 ? rest : rest.slice(0, colon);
  if (!VERSION_TOKEN.test(version)) return NOT_A_TEAM;
  if (version !== String(TEAM_CODE_VERSION)) return { kind: "newerVersion" };
  // With no colon, `rest.slice(0)` is just "1", which has no check value: notATeam.
  return readVersion1(rest.slice(colon + 1));
}
