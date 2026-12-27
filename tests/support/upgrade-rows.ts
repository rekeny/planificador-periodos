// The two ways the upgrade check of T011 asserts a player's number and name together (F-004-01). This
// file holds no test calls. Both platforms have the same elements, so neither needs its own branch
// (read with `maestro hierarchy` on both):
// - the row of the team screen is one element with the label «7, Juan», and «00, Luis, Desactivado»
//   for a player deactivated there. The match is exact, so the number alone, which on Android is also
//   a text of its own, does not satisfy it;
// - the row of the grid is not an element: number and name are loose texts. The number is pinned to
//   the row between the P1 cell of the player, whose label carries the name, and the element under it.
import es from "@/i18n/es.json";

export const teamRow = (
  number: string,
  name: string,
  deactivated = false,
): string =>
  [number, name, ...(deactivated ? [es.player.deactivated] : [])].join(", ");

/** The command that finds `number` lower than the top of `own` and higher than the top of `next`. */
export const gridNumber = (number: string, own: string, next: string): string =>
  `- assertVisible:; text: "${number}"; below: "${own}"; above: "${next}"`;
