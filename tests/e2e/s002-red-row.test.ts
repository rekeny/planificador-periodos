// Static checks of the Maestro flow of T018 (spec 002, US3: the row in red). Maestro is not run here:
// these tests prove the flow is well formed and agrees with the spec, the Spanish texts and the app
// configuration, and that its steps are the ones the task requires, in order. Running it on a Release
// build on both platforms is the orchestrator's step. Colours are not asserted by the flow: Maestro cannot
// read them (T020 checks them by eye).
import app from "../../app.json";
import es from "@/i18n/es.json";
import { flowFiles, idsIn, specIds } from "../support/e2e-flows";
import { SPEC, TASK, cellLabel, flowOf } from "../support/s002-flows";
import { cell } from "../support/us3-flow";
import { missingStep, notSee, scrollTo, see, tap } from "../support/us6-flow";

const FILE = "002-red-row.yaml";
const flow = flowOf(FILE);
// The IDs this flow carries; the other flow carries the rest of the T018 title.
const FLOW_IDS = ["RF-098", "RF-101", "E-043", "E-046"];
// Written out once so that the Spanish of the legend line is pinned apart from es.json.
const LEGEND = "Fila en rojo: no cumple la regla del tramo.";
const TEAM = [
  "Juan",
  "Ana",
  "Bea",
  "Carla",
  "Dani",
  "Eva",
  "Fran",
  "Gala",
  "Hugo",
  "Iker",
];
const juan = (period: string, state: "empty" | "starter") =>
  cell("Juan", period, state);

describe("T018 Maestro flow of the row in red (spec 002, US3)", () => {
  it("RF-098 RF-101 E-043 E-046: e2e/ holds the flow 002-red-row.yaml", () => {
    expect(flowFiles("002-red-row")).toEqual([FILE]);
  });

  it("RF-098 RF-101 E-043 E-046: the flow name starts with IDs that are in spec 002 and in T018", () => {
    expect(flow.present()).toBe(true);
    const lead = /^((?:(?:RF|E)-\d{3} )+)[^ ].*$/.exec(flow.name());
    expect({ named: lead !== null }).toEqual({ named: true });
    const ids = idsIn(lead?.[1] ?? "");
    expect(ids.filter((id) => !specIds(SPEC).has(id))).toEqual([]);
    expect(ids.filter((id) => !idsIn(TASK.all).includes(id))).toEqual([]);
  });

  it("RF-098 RF-101 E-043 E-046: the flow name carries the IDs of the row in red, all of them in the T018 title", () => {
    expect(idsIn(TASK.title)).toEqual(expect.arrayContaining(FLOW_IDS));
    expect(flow.present()).toBe(true);
    expect(idsIn(flow.name()).sort()).toEqual([...FLOW_IDS].sort());
  });

  it("RF-098: only the name carries IDs, the flow targets the app id of app.json and has no literal it( or test( call", () => {
    expect(app.expo.ios.bundleIdentifier).toBe(app.expo.android.package);
    expect(flow.present()).toBe(true);
    expect(idsIn(flow.body())).toEqual([]);
    expect(flow.appId()).toBe(app.expo.ios.bundleIdentifier);
    expect(flow.text()).not.toMatch(/\b(?:it|test)\(/);
  });

  it("RF-101: the legend line of the row in red is the text of es.json, asserted once, and no other legend text is asserted", () => {
    expect(es.warning.playerInRed).toBe(LEGEND);
    expect(flow.present()).toBe(true);
    const asserted = flow.commands().filter((c) => c.startsWith("- assert"));
    expect(asserted.filter((line) => line.includes(LEGEND))).toEqual([
      `- assertVisible: "${LEGEND}"`,
      `- assertNotVisible: "${LEGEND}"`,
    ]);
    const others = Object.values(es.warning).filter((text) => text !== LEGEND);
    expect(
      asserted.filter((line) => others.some((t) => line.includes(t))),
    ).toEqual([]);
  });

  it("RF-098 E-043: every text the flow taps or asserts is in es.json or typed by the flow, and every cell label names a typed player and a period of 6", () => {
    expect(flow.present()).toBe(true);
    expect(flow.inline()).toEqual([]);
    expect(flow.unknownTexts()).toEqual([]);
    const cells = flow.shown().filter((value) => /, P\d+: /.test(value));
    expect(cells.length).toBeGreaterThanOrEqual(10);
    expect(cells.filter((value) => !cellLabel(TEAM).test(value))).toEqual([]);
  });

  it("RF-098 E-043: the team has 10 players, Juan with number 1 and the others with 2 to 10, and the match is of 6 periods", () => {
    expect(flow.present()).toBe(true);
    expect(flow.typed()).toEqual([
      "Alevín A",
      ...TEAM.flatMap((name, index) => [name, String(index + 1)]),
    ]);
    expect(flow.commands()).toContain(tap("6 periodos"));
    expect(flow.commands()).not.toContain(tap("4 periodos"));
    expect(flow.commands()).not.toContain(tap("8 periodos"));
  });

  it("RF-098: no hideKeyboard, no colour or style asserted, and the flow starts clean once, never closes the app and has no step of one platform only", () => {
    expect(flow.present()).toBe(true);
    expect(flow.text()).not.toMatch(/hideKeyboard/);
    expect(flow.colourLines()).toEqual([]);
    const all = flow.commands();
    expect(all[0]).toBe("- launchApp:; clearState: true");
    expect(all.filter((line) => /clearState/.test(line))).toHaveLength(1);
    expect(all.filter((line) => /stopApp|launchApp/.test(line))).toHaveLength(
      1,
    );
    expect(
      all.filter((line) => /^- back$|swipe|runFlow:; when/.test(line)),
    ).toEqual([]);
    expect(flow.steps().filter((c) => c.platform !== null)).toEqual([]);
  });

  it("RF-098 E-043: Juan's X in P1, P2, P3, P4 and P6 are marked in that order, each checked, after the match of 6 periods is saved", () => {
    expect(
      missingStep(
        [
          tap(es.matches.new),
          tap("6 periodos"),
          tap("Guardar"),
          see("Convocatoria"),
          ...["P1", "P2", "P3", "P4", "P6"].flatMap((period) => [
            tap(juan(period, "empty")),
            see(juan(period, "starter")),
          ]),
        ],
        flow.steps(),
      ),
    ).toBeNull();
  });

  it("RF-098 RF-101 E-043: after the marks the legend line of the row in red is found and asserted, and Juan's P5 reads as an empty cell", () => {
    expect(
      missingStep(
        [
          see(juan("P6", "starter")),
          scrollTo(LEGEND),
          see(LEGEND),
          see(juan("P5", "empty")),
        ],
        flow.steps(),
      ),
    ).toBeNull();
  });

  it("RF-098 E-043: Juan's P5 is never tapped, only checked, and only Juan's cells are tapped", () => {
    expect(flow.present()).toBe(true);
    const all = flow.commands();
    expect(all.filter((line) => line.includes(", P5: "))).toEqual([
      `- assertVisible: "${juan("P5", "empty")}"`,
    ]);
    const taps = all.filter(
      (line) => line.startsWith("- tapOn: ") && /, P\d: /.test(line),
    );
    expect(taps.filter((line) => !line.includes("Juan, P"))).toEqual([]);
    expect(taps).toHaveLength(6);
  });

  it("RF-098 RF-101 E-046: the tap on Juan's X in P4 comes after the legend, and then the cell is empty and the line of the row in red is gone", () => {
    expect(
      missingStep(
        [
          see(LEGEND),
          see(juan("P5", "empty")),
          tap(juan("P4", "starter")),
          see(juan("P4", "empty")),
          notSee(LEGEND),
        ],
        flow.steps(),
      ),
    ).toBeNull();
    expect(flow.commands().at(-1)).toBe(notSee(LEGEND));
  });
});
