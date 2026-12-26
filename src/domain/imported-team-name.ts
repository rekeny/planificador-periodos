// The name an imported team gets when its name is already in use (RF-127, D99-D101). Pure.
import { TEXT_MAX_LENGTH } from "@/domain/team-code-validation";

export type ImportName =
  | { readonly kind: "free"; readonly name: string }
  | { readonly kind: "inUse"; readonly newName: string };

// A final « (n)» with n from 2, written without leading zeros (Q2: « (0)» and « (1)» are ordinary).
const ADDED_NUMBER = / \((?:[2-9]|[1-9]\d+)\)$/;

/** D99: equal ignoring upper and lower case and spaces at the ends; accents count. */
export function isSameTeamName(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

/** The first `length` units of the base, no half pair left at the end, no spaces at the end. */
function cut(base: string, length: number): string {
  return base
    .slice(0, length)
    .replace(/[\uD800-\uDBFF]$/, "")
    .trimEnd();
}

/** RF-127: the name the imported team gets, given the names of the teams already on the device. */
export function importedTeamName(
  received: string,
  existing: readonly string[],
): ImportName {
  const isTaken = (name: string): boolean =>
    existing.some((other) => isSameTeamName(name, other));
  if (!isTaken(received)) return { kind: "free", name: received };
  const base = received.replace(ADDED_NUMBER, "");
  for (let number = 2; ; number++) {
    const added = ` (${number})`;
    const candidate = cut(base, TEXT_MAX_LENGTH - added.length) + added;
    if (!isTaken(candidate)) return { kind: "inUse", newName: candidate };
  }
}
