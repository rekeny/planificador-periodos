// The steps of the two Maestro flows of T011 (spec 004, D1: the upgrade test), written once from the
// scenarios S1 to S6 and S8, for the static test `tests/e2e/004-upgrade.test.ts`. This file holds no test calls.
import es from "@/i18n/es.json";
import { gridNumber, teamRow } from "./upgrade-rows";
import * as flows from "./us6-flow";
import { BACK, notSee, see, tap, type } from "./us6-flow";

export const ALEVIN = "Alevin A";
export const CADETE = "Cadete B";
/** Typed names have no accented letter; «00» and «0» are typed as digits. */
export const ALEVIN_PLAYERS: readonly (readonly [string, string])[] = [
  ["Juan", "7"],
  ["Ana", "3"],
  ["Bea", "4"],
  ["Luis", "00"],
  ["Eva", "0"],
  ["Fran", "6"],
];
export const CADETE_PLAYERS: readonly (readonly [string, string])[] = [
  ["Juan", "7"],
  ["Carla", "5"],
];
export const STARTERS = ["Juan", "Ana", "Bea", "Luis", "Eva"];
export const HOME = "Tigres";
export const AWAY = "Rival";
export const SCORE = ["72", "65"];

export const fill = (template: string, name: string): string =>
  template.replace("{{name}}", name);
/** A team's row on the list: the name alone, or inside the merged label of iOS. */
export const team = (name: string): RegExp =>
  new RegExp(`^- tapOn(?::|:; text:) "${name}\\.\\*"$`);
/** The pattern of a player's row: the name alone (Android) or inside the label «7, Juan» (iOS). */
export const row = (name: string): string => `${name}|.*, ${name}.*`;
export const cell = (
  name: string,
  period: string,
  state: "empty" | "starter" | "sub",
): string =>
  es.grid.cell[state].replace("{{name}}", name).replace("{{period}}", period);
/** Two rows say «Desactivado»: the second one is that of the player deactivated by the check. */
export const deactivatedTwice = `- assertVisible:; text: ".*${es.player.deactivated}.*"; index: 1`;
export const matchRow = `.*${HOME} – ${AWAY}.*`;
export const result = `.*${SCORE[0]}–${SCORE[1]}.*`;
/** The question of deactivating a player, as the dialog writes it. */
export const deactivateQuestion = (name: string): string =>
  fill(es.confirm.deactivatePlayer.title, name);
export const players = (
  list: readonly (readonly [string, string])[],
): flows.Step[] =>
  list.flatMap(([name, number]) => [
    tap(es.players.new),
    type(name),
    type(number),
    tap(es.common.save),
  ]);

/** Back to the list of teams from a team's screen. */
export const toList = (platform: flows.Platform): string =>
  platform === "Android" ? BACK : tap(es.teams.title);
/** Back to a team's screen from a match or a player: iOS names its button after the team. */
export const toTeam = (platform: flows.Platform, name: string): string =>
  platform === "Android" ? BACK : tap(name);

/** Out of the player's screen, which on iOS is a sheet without a Back button: it is swiped down. */
const closeSheet = (platform: flows.Platform): string =>
  platform === "Android" ? BACK : "- swipe:; start: 50%, 12%; end: 50%, 90%";

/** The steps of S1, on one platform: what the seed creates on the build of `main`, and asserts. */
export function seedJourney(platform: flows.Platform): flows.Step[] {
  const starters = STARTERS.flatMap((name) => [
    tap(cell(name, "P1", "empty")),
    see(cell(name, "P1", "starter")),
  ]);
  return [
    "- launchApp:; clearState: true",
    see(es.teams.new),
    tap(es.teams.new),
    type(ALEVIN),
    tap(es.common.save),
    team(ALEVIN),
    ...players(ALEVIN_PLAYERS),
    see(row("Fran")),
    toList(platform),
    tap(es.teams.new),
    type(CADETE),
    tap(es.common.save),
    team(CADETE),
    ...players(CADETE_PLAYERS),
    see(row("Carla")),
    toList(platform),
    team(ALEVIN),
    // The match, with its result typed in the form, and a call-up of every active player.
    tap(es.matches.new),
    type(HOME),
    type(AWAY),
    type(SCORE[0] ?? ""),
    type(SCORE[1] ?? ""),
    tap(es.common.save),
    see(es.callUp.title),
    ...starters,
    tap(cell("Fran", "P1", "empty")),
    see(es.grid.subOrStarter.question),
    tap(es.grid.subOrStarter.sub),
    see(cell("Fran", "P1", "sub")),
    tap(cell("Juan", "P2", "empty")),
    see(cell("Juan", "P2", "starter")),
    tap(cell("Ana", "P2", "empty")),
    see(cell("Ana", "P2", "starter")),
    tap(es.grid.addOvertime),
    see(es.grid.header.overtime.replace("{{number}}", "1")),
    tap(cell("Ana", "PR1", "empty")),
    see(cell("Ana", "PR1", "starter")),
    toTeam(platform, ALEVIN),
    // After the match: a player renamed and a player deactivated, then the match is in «Partidos».
    tap(row("Ana")),
    "- eraseText",
    type("Lola"),
    tap(es.common.save),
    see(row("Lola")),
    notSee(row("Ana")),
    tap(row("Luis")),
    flows.tapsOn(es.player.deactivate),
    see(deactivateQuestion("Luis")),
    flows.tapsOn(es.player.deactivate),
    see(`.*${es.player.deactivated}.*`),
    see(matchRow),
    see(result),
    // What the seed made is on screen before it stops.
    toList(platform),
    see(`${ALEVIN}.*`),
    see(`${CADETE}.*`),
    tap(es.matches.allTitle),
    see(`.*${HOME}.*`),
    see(result),
    "- stopApp",
  ];
}

/** The call-up as the grid draws it, by number: each row with the state of its P1 cell. */
export function gridRows(): flows.Step[] {
  const rows = [
    ["0", "Eva", "starter"],
    ["00", "Luis", "starter"],
    ["3", "Ana", "starter"],
    ["4", "Bea", "starter"],
    ["6", "Fran", "sub"],
    ["7", "Juan", "starter"],
  ] as const;
  const cells = rows.map(([, name, state]) => cell(name, "P1", state));
  // Under the last row there is only the toolbar.
  return rows.map(([number], index) =>
    gridNumber(number, cells[index] ?? "", cells[index + 1] ?? es.grid.undo),
  );
}

/** The steps of S2, S4 and the players of S1 in one team's screen, after the update. */
export function alevinAsserted(): flows.Step[] {
  return [
    see(teamRow("7", "Juan")),
    see(teamRow("3", "Lola")),
    notSee(row("Ana")),
    see(teamRow("4", "Bea")),
    see(teamRow("00", "Luis", true)),
    see(teamRow("0", "Eva")),
    see(teamRow("6", "Fran")),
    see(`.*${es.player.deactivated}.*`),
  ];
}

/** The steps of S2 to S6 and S8 of the check, on one platform. */
export function checkJourney(platform: flows.Platform): flows.Step[] {
  const grid = [
    ...STARTERS.map((name) => see(cell(name, "P1", "starter"))),
    see(cell("Fran", "P1", "sub")),
    see(cell("Juan", "P2", "starter")),
    see(cell("Ana", "P2", "starter")),
    see(cell("Bea", "P2", "empty")),
    notSee(".*Lola.*"),
    ...gridRows(),
    see(es.grid.header.overtime.replace("{{number}}", "1")),
    see(cell("Ana", "PR1", "starter")),
  ];
  return [
    // S8: the app is closed when the build is installed over the other, and this first start migrates.
    "- stopApp",
    "- launchApp",
    see(es.teams.new),
    notSee(es.db.openFailed),
    see(`${ALEVIN}.*`),
    see(`${CADETE}.*`),
    // S2: «Todos los partidos» shows the match with its result.
    tap(es.matches.allTitle),
    see(`.*${HOME}.*`),
    see(result),
    see(`.*${ALEVIN}.*`),
    toList(platform),
    // «Cadete B»: its own two players, none of «Alevin A», and no match.
    team(CADETE),
    see(teamRow("7", "Juan")),
    see(teamRow("5", "Carla")),
    notSee(row("Ana")),
    notSee(row("Lola")),
    notSee(row("Luis")),
    see(es.matches.empty),
    notSee(`.*${HOME}.*`),
    toList(platform),
    // «Alevin A»: every player with number and state, «00» next to «0», the renamed one with the new name.
    team(ALEVIN),
    ...alevinAsserted(),
    tap(row("Luis")),
    see(es.player.reactivate),
    closeSheet(platform),
    // The match in «Partidos», and its grid as it was: the call-up has the name of the match, not «Lola».
    see(matchRow),
    see(result),
    tap(matchRow),
    see(cell("Juan", "P1", "starter")),
    ...grid,
    toTeam(platform, ALEVIN),
    toList(platform),
    // S6: closed and opened again without installing: everything is as before.
    "- stopApp",
    "- launchApp",
    see(es.teams.new),
    notSee(es.db.openFailed),
    team(ALEVIN),
    ...alevinAsserted(),
    tap(matchRow),
    see(cell("Ana", "P1", "starter")),
    notSee(".*Lola.*"),
    ...gridRows(),
    toTeam(platform, ALEVIN),
    toList(platform),
    // S5: renaming the Juan of «Cadete B» leaves the Juan of «Alevin A» as he was.
    team(CADETE),
    tap(row("Juan")),
    "- eraseText",
    type("Pablo"),
    tap(es.common.save),
    see(row("Pablo")),
    see(teamRow("7", "Pablo")),
    notSee(row("Juan")),
    toList(platform),
    team(ALEVIN),
    see(teamRow("7", "Juan")),
    notSee(row("Pablo")),
    // S3: another player is deactivated and one is created, and both are saved after a restart.
    tap(row("Fran")),
    flows.tapsOn(es.player.deactivate),
    see(deactivateQuestion("Fran")),
    flows.tapsOn(es.player.deactivate),
    deactivatedTwice,
    see(teamRow("6", "Fran", true)),
    tap(es.players.new),
    type("Gema"),
    type("9"),
    tap(es.common.save),
    see(row("Gema")),
    see(teamRow("9", "Gema")),
    "- stopApp",
    "- launchApp",
    see(es.teams.new),
    team(ALEVIN),
    deactivatedTwice,
    see(teamRow("00", "Luis", true)),
    see(teamRow("6", "Fran", true)),
    flows.scrollTo(row("Gema")),
    see(teamRow("9", "Gema")),
  ];
}
