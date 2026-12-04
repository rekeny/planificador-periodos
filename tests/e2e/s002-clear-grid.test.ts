// Static checks of the Maestro flow of T018 (spec 002, US1: clear the grid). Maestro is not run here:
// these tests prove the flow is well formed and agrees with the spec, the Spanish texts and the app
// configuration, and that its steps are the ones the task requires, in order, on iOS and on Android.
// Running it on a Release build on both platforms is the orchestrator's step. Colours are not asserted
// by the flow: Maestro cannot read them.
import app from "../../app.json";
import es from "@/i18n/es.json";
import { flowFiles, idsIn, specIds } from "../support/e2e-flows";
import { SPEC, TASK, cellLabel, flowOf } from "../support/s002-flows";
import { MATCH_ROW, cell } from "../support/us3-flow";
import {
  BACK,
  OUTSIDE,
  android,
  ios,
  missingStep,
  notSee,
  scrollTo,
  see,
  tap,
  tapsOn,
  type Step,
} from "../support/us6-flow";

const FILE = "002-clear-grid.yaml";
const flow = flowOf(FILE);
const redRow = flowOf("002-red-row.yaml");
// The IDs this flow carries; the row in red carries the rest of the T018 title.
const FLOW_IDS = [
  "RF-089",
  "RF-090",
  "RF-091",
  "RF-093",
  "RF-094",
  "E-034",
  "E-038",
  "E-040",
  "E-041",
  "E-042",
];
const PLAYERS = ["Ana", "Bea", "Carla"];
// The question, written out once so that the Spanish is pinned apart from es.json.
const TITLE = "¿Limpiar la cuadrícula?";

const SHEET_SWIPE = /^- swipe:; start: 50%, 12%; end: 50%, 95%$/;
const STOP = "- stopApp";
const LAUNCH = "- launchApp";
const INACTIVE = `- assertVisible:; text: "${es.grid.clear}"; enabled: false`;

const ana = (state: "empty" | "starter") => cell("Ana", "P1", state);
const bea = (state: "empty" | "starter") => cell("Bea", "P6", state);
/** The two cells the flow marks, empty or marked. */
const bothEmpty: Step[] = [see(ana("empty")), see(bea("empty"))];
const bothMarked: Step[] = [see(ana("starter")), see(bea("starter"))];

/** From the grid to the button of the details, found by scrolling. */
const openDetails: Step[] = [
  tap(es.common.edit),
  see("Variante"),
  scrollTo(es.grid.clear),
];
/** The sheet goes with Back on Android and with a swipe down, from the top, on iOS. */
const leaveDetails: Step[] = [
  android(BACK),
  ios(scrollTo("Variante")),
  ios(SHEET_SWIPE),
  notSee("Variante"),
];
const askToClear: Step[] = [tap(es.grid.clear), see(TITLE)];
const toTeamList: Step[] = [
  android(BACK),
  ios(tap("Alevín A")),
  see(es.matches.new),
];
const reopenFromTeam: Step[] = [tapsOn(MATCH_ROW), see(ana("empty"))];

/** E-038, E-034: the marks, «Cancelar», the three ways that do not close it, and «Limpiar». */
const clearJourney: Step[] = [
  tap(es.matches.new),
  tap("6 periodos"),
  tap("Guardar"),
  see("Convocatoria"),
  tap(ana("empty")),
  see(ana("starter")),
  tap(bea("empty")),
  see(bea("starter")),
  ...openDetails,
  ...askToClear,
  see(es.confirm.clearGrid.message),
  see(es.confirm.clearGrid.confirm),
  see(es.common.cancel),
  tap(es.common.cancel),
  notSee(TITLE),
  ...leaveDetails,
  ...bothMarked,
  ...openDetails,
  ...askToClear,
  OUTSIDE,
  see(TITLE),
  android(BACK),
  see(TITLE),
  tap(es.confirm.clearGrid.confirm),
  notSee(TITLE),
  see("Guardar"),
  ...leaveDetails,
  ...bothEmpty,
];
/** E-041: one press of «Deshacer» brings both marks back, the next removes the last one. */
const undoJourney: Step[] = [
  tap(es.grid.undo),
  ...bothMarked,
  tap(es.grid.undo),
  see(bea("empty")),
  see(ana("starter")),
];
/** E-040: cleared again, the list and the match reopened; then the app closed and the match reopened. */
const reopenJourney: Step[] = [
  ...openDetails,
  ...askToClear,
  tap(es.confirm.clearGrid.confirm),
  notSee(TITLE),
  ...leaveDetails,
  see(ana("empty")),
  ...toTeamList,
  ...reopenFromTeam,
  see(bea("empty")),
  STOP,
  LAUNCH,
  see(es.teams.new),
  see("Alevín A"),
  tap("Alevín A"),
  ...reopenFromTeam,
  see(bea("empty")),
];
/** E-042: with no mark the button is inactive and a press opens nothing. */
const inactiveJourney: Step[] = [
  ...openDetails,
  INACTIVE,
  tap(es.grid.clear),
  notSee(TITLE),
];

describe("T018 Maestro flow of clearing the grid (spec 002, US1)", () => {
  it("RF-089 RF-090 RF-091 RF-093 RF-094 E-034 E-038 E-040 E-041 E-042: e2e/ holds the flow 002-clear-grid.yaml", () => {
    expect(flowFiles("002-clear-grid")).toEqual([FILE]);
  });

  it("RF-089 RF-090: the flow name starts with IDs that are in spec 002 and in T018", () => {
    expect(flow.present()).toBe(true);
    const lead = /^((?:(?:RF|E)-\d{3} )+)[^ ].*$/.exec(flow.name());
    expect({ named: lead !== null }).toEqual({ named: true });
    const ids = idsIn(lead?.[1] ?? "");
    expect(ids.filter((id) => !specIds(SPEC).has(id))).toEqual([]);
    expect(ids.filter((id) => !idsIn(TASK.all).includes(id))).toEqual([]);
  });

  it("RF-089 RF-090 RF-091 RF-093 RF-094 E-034 E-038 E-040 E-041 E-042: the flow name carries the IDs of the clear, and with the row in red every ID of the T018 title", () => {
    expect(idsIn(TASK.title)).toEqual(expect.arrayContaining(FLOW_IDS));
    expect(flow.present()).toBe(true);
    expect(idsIn(flow.name()).sort()).toEqual([...FLOW_IDS].sort());
    const named = [...idsIn(flow.name()), ...idsIn(redRow.name())];
    expect(idsIn(TASK.title).filter((id) => !named.includes(id))).toEqual([]);
    expect(idsIn(TASK.title)).toHaveLength(14);
  });

  it("RF-089: only the name carries IDs, the flow targets the app id of app.json and has no literal it( or test( call", () => {
    expect(app.expo.ios.bundleIdentifier).toBe(app.expo.android.package);
    expect(flow.present()).toBe(true);
    expect(idsIn(flow.body())).toEqual([]);
    expect(flow.appId()).toBe(app.expo.ios.bundleIdentifier);
    expect(flow.text()).not.toMatch(/\b(?:it|test)\(/);
  });

  it("RF-089 RF-090: the texts of the clear are the approved Spanish, every text the flow taps or asserts is in es.json or typed by the flow, and every cell label names a typed player and a period of 6", () => {
    expect(es.confirm.clearGrid.title).toBe(TITLE);
    expect(es.confirm.clearGrid.message).toBe(
      "Se borrarán todas las marcas del partido.",
    );
    expect(es.confirm.clearGrid.confirm).toBe("Limpiar");
    expect(es.grid.clear).toBe("Limpiar cuadrícula");
    expect(flow.present()).toBe(true);
    expect(flow.inline()).toEqual([]);
    expect(flow.unknownTexts()).toEqual([]);
    const cells = flow.shown().filter((value) => /, P\d+: /.test(value));
    expect(cells.length).toBeGreaterThanOrEqual(10);
    expect(cells.filter((value) => !cellLabel(PLAYERS).test(value))).toEqual(
      [],
    );
  });

  it("RF-089: the team has 3 players, Ana, Bea and Carla with numbers 1 to 3, and the match is of 6 periods", () => {
    expect(flow.present()).toBe(true);
    expect(flow.typed()).toEqual([
      "Alevín A",
      ...PLAYERS.flatMap((name, index) => [name, String(index + 1)]),
    ]);
    expect(flow.commands()).toContain(tap("6 periodos"));
    expect(flow.commands()).not.toContain(tap("4 periodos"));
    expect(flow.commands()).not.toContain(tap("8 periodos"));
  });

  it("RF-089: no hideKeyboard and no colour or style is asserted", () => {
    expect(flow.present()).toBe(true);
    expect(flow.text()).not.toMatch(/hideKeyboard/);
    expect(flow.colourLines()).toEqual([]);
  });

  it("RF-091 E-040: the flow starts clean once and stops the app once, only to launch it again and wait for the list of teams", () => {
    expect(flow.present()).toBe(true);
    const all = flow.commands();
    expect(all[0]).toBe("- launchApp:; clearState: true");
    expect(all.filter((line) => /clearState/.test(line))).toHaveLength(1);
    const stop = all.indexOf(STOP);
    expect(all.filter((line) => line === STOP)).toHaveLength(1);
    expect(all.slice(stop + 1, stop + 4)).toEqual([
      LAUNCH,
      `- assertVisible: "${es.teams.new}"`,
      '- assertVisible: "Alevín A"',
    ]);
    expect(all.filter((line) => line.startsWith(LAUNCH))).toHaveLength(2);
  });

  it("RF-090 E-038: Back is pressed only on Android, the sheet swipe and the header button only on iOS, and the only tap by point is outside the dialog at 2%,50%", () => {
    expect(flow.present()).toBe(true);
    const all = flow.steps();
    const backs = all.filter((c) => c.text === BACK);
    expect(backs.length).toBeGreaterThanOrEqual(4);
    expect(backs.filter((c) => c.platform !== "Android")).toEqual([]);
    const swipes = all.filter((c) => /^- swipe:/.test(c.text));
    expect(swipes.length).toBeGreaterThanOrEqual(3);
    expect(swipes.filter((c) => c.platform !== "iOS")).toEqual([]);
    expect(swipes.filter((c) => !SHEET_SWIPE.test(c.text))).toEqual([]);
    const up = all.filter((c) => /direction: UP/.test(c.text));
    expect(up.filter((c) => c.platform !== "iOS")).toEqual([]);
    const points = all.filter((c) => /^- tapOn:; point:/.test(c.text));
    expect(points.map((c) => OUTSIDE.test(c.text))).toEqual([true]);
    const header = all.filter(
      (c) => c.text === tap("Alevín A") && c.platform !== null,
    );
    expect(header.map((c) => c.platform)).toEqual(["iOS"]);
  });

  it("RF-089 RF-090 E-038 E-034: «Limpiar cuadrícula» asks, «Cancelar» keeps both marks on the grid, a tap outside and Android Back leave the question open, «Limpiar» keeps the coach on the details and the grid is empty", () => {
    expect(missingStep(clearJourney, flow.steps())).toBeNull();
  });

  it("RF-090 E-038: «Limpiar» is tapped twice, never before the first «Cancelar», and after the question stayed open on the tap outside and on Back", () => {
    expect(flow.present()).toBe(true);
    const all = flow.commands();
    expect(all.filter((line) => line === tap("Limpiar"))).toHaveLength(2);
    expect(all.indexOf(tap("Limpiar"))).toBeGreaterThan(
      all.indexOf(tap(es.common.cancel)),
    );
  });

  it("RF-093 E-041: one press of «Deshacer» brings both marks back, the next removes Bea's P6, after the clear and the details", () => {
    expect(
      missingStep([...clearJourney, ...undoJourney], flow.steps()),
    ).toBeNull();
  });

  it("RF-091 E-040: cleared again, the match is reopened from the team's list and then after closing the app, empty both times", () => {
    const journey = [...clearJourney, ...undoJourney, ...reopenJourney];
    expect(missingStep(journey, flow.steps())).toBeNull();
  });

  it("RF-094 E-042: with no mark «Limpiar cuadrícula» is inactive, and a press opens no question", () => {
    const journey = [...clearJourney, ...undoJourney, ...reopenJourney];
    expect(
      missingStep([...journey, ...inactiveJourney], flow.steps()),
    ).toBeNull();
    const all = flow.commands();
    expect(all.at(-1)).toBe(notSee(TITLE));
    expect(all.at(-3)).toBe(INACTIVE);
  });
});
