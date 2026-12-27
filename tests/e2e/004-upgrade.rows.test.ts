// F-004-01: the check of the upgrade asserts each seeded player's number and name together (T011 S2),
// on the team screen and in the grid, and its static test fails when one of them changes. Maestro is
// not run here: the selectors are explained in `tests/support/upgrade-rows.ts`.
import { checkJourney } from "../support/upgrade-flow";
import * as flows from "../support/us6-flow";

const CHECK = "004-upgrade-check.yaml";
const PLATFORMS = ["iOS", "Android"] as const;

/** Every player the seed leaves, as the team screen labels the row after the update. */
const SEEDED_ROWS = [
  "7, Juan",
  "3, Lola",
  "4, Bea",
  "00, Luis, Desactivado",
  "0, Eva",
  "6, Fran",
  "5, Carla",
];
const SEEDED_TEXTS = [
  ...["Juan", "Ana", "Lola", "Bea", "Luis", "Eva", "Fran", "Carla"],
  ...["7", "3", "4", "00", "0", "6", "5"],
];

const view = (platform: flows.Platform): flows.Tagged[] =>
  flows
    .flowCommands(CHECK)
    .filter((c) => c.platform === null || c.platform === platform)
    .map((c) => ({ text: c.text, platform: null }));

const TEAM_ROW = /^- assertVisible: "(\d+), (\w+)((?:, \w+)?)"$/;
const GRID_ROW = /^(- assertVisible:; text: ")(\d+)("; below: ")(\w+)(, P1.*)$/;

/** The same row assertion with another number, another name, or the pattern of the finding. */
function mutants(command: string): string[] {
  const [, number, name, state] = TEAM_ROW.exec(command) ?? [];
  if (number !== undefined && name !== undefined) {
    return [
      `- assertVisible: "1${number}, ${name}${state}"`,
      `- assertVisible: "${number}, ${name}x${state}"`,
      `- assertVisible: "${number}|.*${number}, ${name}.*"`,
    ];
  }
  const [, head, n, middle, who, tail] = GRID_ROW.exec(command) ?? [];
  if (n !== undefined) {
    return [
      `${head}1${n}${middle}${who}${tail}`,
      `${head}${n}${middle}${who}x${tail}`,
      `- assertVisible: "${n}|.*${n}, ${who}.*"`,
    ];
  }
  return [];
}

describe("T011 S2 F-004-01: number and name of each seeded player, in their own row", () => {
  it.each(SEEDED_ROWS)(
    "RF-145 E-122: the check asserts the row «%s» exactly, on iOS and on Android",
    (row) => {
      for (const platform of PLATFORMS) {
        expect(view(platform).map((c) => c.text)).toContain(
          `- assertVisible: "${row}"`,
        );
      }
    },
  );

  it("RF-145 E-122: no assertVisible of the check is satisfied by a seeded number or name alone, which Android shows as separate texts", () => {
    const weak = flows.flowCommands(CHECK).flatMap(({ text }) => {
      const pattern = /^- assertVisible: "(.*)"$/.exec(text)?.[1];
      if (pattern === undefined) return [];
      const whole = new RegExp(`^(?:${pattern})$`);
      return SEEDED_TEXTS.some((alone) => whole.test(alone)) ? [pattern] : [];
    });
    expect(weak).toEqual([]);
  });

  it.each(PLATFORMS)(
    "RF-145 E-122: negative control on %s: a changed number, a changed name or the old pattern in any one row assertion fails the check's steps",
    (platform) => {
      const all = view(platform);
      expect(flows.missingStep(checkJourney(platform), all)).toBeNull();
      const tried = all.flatMap((command, at) =>
        mutants(command.text).map((text) => ({
          text,
          flow: all.map((c, i) => (i === at ? { ...c, text } : c)),
        })),
      );
      const survivors = tried
        .filter(
          ({ flow }) =>
            flows.missingStep(checkJourney(platform), flow) === null,
        )
        .map(({ text }) => text);
      expect(survivors).toEqual([]);
      // Both kinds of row were mutated: the team screen's and the grid's.
      expect(tried.some(({ text }) => text.includes("Carlax"))).toBe(true);
      expect(tried.some(({ text }) => text.includes('text: "100"'))).toBe(true);
    },
  );
});
