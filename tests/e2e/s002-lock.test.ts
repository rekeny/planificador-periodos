// Static checks of the Maestro flow of T019 (spec 002, US4: the lock). Maestro is not run here: these tests
// prove the flow is well formed and agrees with the spec, the Spanish texts and the app configuration, and
// that its steps are the ones the task requires, in order, on iOS and on Android. Running it on a Release
// build on both platforms is the orchestrator's step. Colours are not asserted by the flow: Maestro cannot
// read them. A Maestro text matches the whole text, so «Pantalla bloqueada» does not match the hint, which
// starts with the same words: the hint is asserted by its second sentence.
import { readFileSync } from "node:fs";
import { join } from "node:path";

import app from "../../app.json";
import es from "@/i18n/es.json";
import { flowFiles, idsIn, specIds, taskText } from "../support/e2e-flows";
import { SPEC, SPEC_DIR, flowOf } from "../support/s002-flows";
import {
  ANA_PR3,
  BEA_P2,
  BEA_P6,
  EDGE_SWIPE,
  FLOW_IDS,
  HINT,
  HOLD,
  HOLD_X,
  HOLD_Y,
  HOME,
  KEEP_RUNNING,
  LAUNCH,
  LONG_PRESS,
  PLAYERS,
  SECOND_SENTENCE,
  STOP,
  TITLE_IDS,
  UP_BUTTON,
  WAIT_LIST,
  WHOLE,
  hintGoneJourney,
  lockCellLabel,
  lockJourney,
  setup,
  toButtons,
  toHold,
  toHome,
  toLeave,
  toLongPress,
  toUndo,
  waitGone,
} from "../support/s002-lock-flow";
import { UNDO, UNDO_OFF } from "../support/us3-flow";
import { BACK, missingStep, notSee, tap, tapsOn } from "../support/us6-flow";

const FILE = "002-lock.yaml";
const flow = flowOf(FILE);
const TASK = taskText(readFileSync(join(SPEC_DIR, "tasks.md"), "utf8"), "T019");

describe("T019 Maestro flow of the lock (spec 002, US4)", () => {
  it("RF-102 RF-103 RF-104 RF-105 RF-106 RF-108 RF-109 E-052 E-053 E-054 E-055 E-056 E-057 E-058 E-059: e2e/ holds the flow 002-lock.yaml", () => {
    expect(flowFiles("002-lock")).toEqual([FILE]);
  });

  it("RF-102 RF-106: the flow name starts with IDs that are in spec 002 and in T019", () => {
    expect(flow.present()).toBe(true);
    const lead = /^((?:(?:RF|E)-\d{3} )+)[^ ].*$/.exec(flow.name());
    expect({ named: lead !== null }).toEqual({ named: true });
    const ids = idsIn(lead?.[1] ?? "");
    expect(ids.filter((id) => !specIds(SPEC).has(id))).toEqual([]);
    expect(ids.filter((id) => !idsIn(TASK.all).includes(id))).toEqual([]);
  });

  it("RF-102 RF-103 RF-104 RF-105 RF-106 RF-108 RF-109 E-052 E-053 E-054 E-055 E-056 E-057 E-058 E-059: the flow name carries every ID of the T019 title, and E-060 of the optional step", () => {
    expect(idsIn(TASK.title).sort()).toEqual([...TITLE_IDS].sort());
    expect(flow.present()).toBe(true);
    expect(idsIn(flow.name()).sort()).toEqual([...FLOW_IDS].sort());
  });

  it("RF-102: only the name carries IDs, the flow targets the app id of app.json and has no literal it( or test( call", () => {
    expect(app.expo.ios.bundleIdentifier).toBe(app.expo.android.package);
    expect(flow.present()).toBe(true);
    expect(idsIn(flow.body())).toEqual([]);
    expect(flow.appId()).toBe(app.expo.ios.bundleIdentifier);
    expect(flow.text()).not.toMatch(/\b(?:it|test)\(/);
  });

  it("RF-102 RF-105: the texts of the lock are the approved Spanish, and the hint pattern matches the whole hint and neither «Pantalla bloqueada» nor the unlock control's own hint", () => {
    expect(es.grid.lock).toBe("Bloquear");
    expect(es.grid.unlock).toBe("Desbloquear");
    expect(es.grid.locked).toBe("Pantalla bloqueada");
    expect(es.grid.lockedHint).toBe(`Pantalla bloqueada. ${SECOND_SENTENCE}.`);
    const pattern = new RegExp(`^${HINT}$`, "is");
    expect(pattern.test(es.grid.lockedHint)).toBe(true);
    expect(pattern.test(es.grid.locked)).toBe(false);
    expect(pattern.test(es.grid.unlockHint)).toBe(false);
    expect(es.grid.undo).toBe("Deshacer");
    expect(es.grid.addOvertime).toBe("Añadir prórroga");
  });

  it("RF-102 RF-103: every text the flow taps or asserts is in es.json, typed by the flow, the hint pattern or the Android up button, and every cell label names a typed player in a period or overtime of the grid", () => {
    expect(flow.present()).toBe(true);
    expect(flow.inline()).toEqual([]);
    const known = [HINT, UP_BUTTON];
    expect(flow.unknownTexts().filter((text) => !known.includes(text))).toEqual(
      [],
    );
    const gone = flow
      .body()
      .split("\n")
      .flatMap((line) => {
        const value = /^\s*notVisible:\s*"(.*)"\s*$/.exec(line)?.[1];
        return value === undefined ? [] : [value];
      });
    // The hint is waited for once after E-052, once before each leaving attempt and once before the swipes.
    expect(gone.filter((value) => value !== HINT)).toEqual([]);
    expect(gone).toHaveLength(4);
    const cells = flow.shown().filter((value) => /, PR?\d+: /.test(value));
    expect(cells.length).toBeGreaterThanOrEqual(10);
    expect(cells.filter((value) => !lockCellLabel.test(value))).toEqual([]);
    // P1 is where the marks are; P2, P6 and PR3 are only the cells the swipes start on or bring into view.
    expect(cells.filter((value) => !/, P1: /.test(value)).sort()).toEqual(
      [ANA_PR3, ANA_PR3, ANA_PR3, BEA_P2, BEA_P6, BEA_P6].sort(),
    );
  });

  it("RF-105: the hint is asserted only by its second sentence, never by «Pantalla bloqueada.» that starts the whole text", () => {
    expect(flow.present()).toBe(true);
    const hints = flow
      .shown()
      .filter((text) => text.includes("Mantén pulsado"));
    expect(hints.length).toBeGreaterThanOrEqual(4);
    expect(hints.filter((text) => text !== HINT)).toEqual([]);
    expect(
      flow.shown().filter((text) => /^Pantalla bloqueada\./.test(text)),
    ).toEqual([]);
  });

  it("RF-102: the team has 3 players, Ana, Bea and Carla with numbers 1 to 3, and the match is of 6 periods", () => {
    expect(flow.present()).toBe(true);
    expect(flow.typed()).toEqual([
      "Alevín A",
      ...PLAYERS.flatMap((name, index) => [name, String(index + 1)]),
    ]);
    expect(flow.commands()).toContain(tap("6 periodos"));
    expect(flow.commands()).not.toContain(tap("4 periodos"));
    expect(flow.commands()).not.toContain(tap("8 periodos"));
  });

  it("RF-102: no hideKeyboard, no tap by point and no colour or style is asserted", () => {
    expect(flow.present()).toBe(true);
    expect(flow.text()).not.toMatch(/hideKeyboard/);
    expect(flow.colourLines()).toEqual([]);
    expect(flow.commands().filter((c) => /^- tapOn:; point:/.test(c))).toEqual(
      [],
    );
  });

  it("RF-108 E-059 E-060: the flow starts clean once, stops the app once to open it again and wait for the list of teams, and goes home only once, to bring the same app back", () => {
    expect(flow.present()).toBe(true);
    const all = flow.commands();
    expect(all[0]).toBe("- launchApp:; clearState: true");
    expect(all.filter((line) => /clearState/.test(line))).toHaveLength(1);
    const stop = all.indexOf(STOP);
    expect(all.filter((line) => line === STOP)).toHaveLength(1);
    expect(all.slice(stop + 1, stop + 3)).toEqual([LAUNCH, WAIT_LIST[0]]);
    expect(all.filter((line) => line.startsWith(LAUNCH))).toHaveLength(3);
    const home = all.indexOf(HOME);
    expect(all.filter((line) => line === HOME)).toHaveLength(1);
    expect(all[home + 1]).toBe(KEEP_RUNNING);
    expect(home).toBeLessThan(stop);
    expect(all.filter((line) => /stopApp: false/.test(line))).toHaveLength(1);
  });

  it("RF-103 E-055: Back is pressed only on Android, the swipe from the left edge only on iOS, and each header back button only on its platform", () => {
    expect(flow.present()).toBe(true);
    const all = flow.steps();
    const backs = all.filter((c) => c.text === BACK);
    expect(backs.map((c) => c.platform)).toEqual(["Android"]);
    const edge = all.filter((c) => EDGE_SWIPE.test(c.text));
    expect(edge.map((c) => c.platform)).toEqual(["iOS"]);
    const iosHeader = all.filter(
      (c) => c.text === tap("Alevín A") && c.platform !== null,
    );
    expect(iosHeader.map((c) => c.platform)).toEqual(["iOS"]);
    const androidHeader = all.filter((c) => c.text === tap(UP_BUTTON));
    expect(androidHeader.map((c) => c.platform)).toEqual(["Android"]);
    expect(all.filter((c) => c.platform === "iOS")).toHaveLength(2);
    expect(all.filter((c) => c.platform === "Android")).toHaveLength(2);
  });

  it("RF-106 E-056: the two holds are a swipe that starts and ends on the same point, 1000 and 3000 ms, over where the unlock control sits, outside any platform branch", () => {
    expect(flow.present()).toBe(true);
    const holds = flow.steps().filter((c) => /duration:/.test(c.text));
    expect(holds.map((c) => c.platform)).toEqual([null, null]);
    const parsed = holds.map((c) => HOLD.exec(c.text));
    expect(parsed.map((m) => m !== null)).toEqual([true, true]);
    const [first, second] = parsed.map((m) => (m ?? []).slice(1).map(Number));
    expect(first).toEqual(second?.map((n, i) => (i === 4 ? 1000 : n)));
    expect([first?.[0], first?.[1]]).toEqual([first?.[2], first?.[3]]);
    expect(first?.[4]).toBe(1000);
    expect(second?.[4]).toBe(3000);
    expect(first?.[0]).toBeGreaterThanOrEqual(HOLD_X[0]);
    expect(first?.[0]).toBeLessThanOrEqual(HOLD_X[1]);
    expect(first?.[1]).toBeGreaterThanOrEqual(HOLD_Y[0]);
    expect(first?.[1]).toBeLessThanOrEqual(HOLD_Y[1]);
  });

  it("RF-102 RF-103 E-052: mark Ana's P1, «Bloquear» shows «Pantalla bloqueada», a tap on Bea's empty P1 shows the hint and leaves the cell empty", () => {
    expect(missingStep([...setup, ...lockJourney], flow.steps())).toBeNull();
  });

  it("RF-105: the hint is seen after the blocked tap and the flow waits for it to go away on its own", () => {
    expect(
      missingStep([...setup, ...lockJourney, ...hintGoneJourney], flow.steps()),
    ).toBeNull();
    const all = flow.commands();
    // Four waits in all: after the blocked tap, before each of the two leaving attempts, before the swipes.
    expect(all.filter((line) => waitGone(HINT).test(line))).toHaveLength(4);
    const wait = all.findIndex((line) => waitGone(HINT).test(line));
    expect(all[wait]).toMatch(/timeout: [3-9]\d{3}$/);
  });

  it("RF-103 E-053: a long press on Ana's X shows no option of the cell menu and the X stays", () => {
    expect(missingStep(toLongPress, flow.steps())).toBeNull();
    expect(
      flow.commands().filter((line) => line.startsWith("- longPressOn")),
    ).toEqual([LONG_PRESS]);
  });

  it("RF-103 E-054: «Deshacer», «Añadir prórroga», «Convocatoria» and «Editar» change nothing: no «PR1» column, no call-up, no details, the grid and its lock are still there", () => {
    expect(missingStep(toButtons, flow.steps())).toBeNull();
  });

  it("RF-103 RF-105 E-055: the swipe from the left edge on iOS or Back on Android, and the header back button, leave the grid locked and show the hint", () => {
    expect(missingStep(toLeave, flow.steps())).toBeNull();
  });

  it("RF-108 E-060: locked, the home screen and back leave «Desbloquear» and «Pantalla bloqueada» on screen", () => {
    expect(missingStep(toHome, flow.steps())).toBeNull();
  });

  it("RF-106 E-056: held 1 second it is still locked, held 3 seconds «Bloquear» is back, and «Desbloquear» is never only tapped or long pressed", () => {
    expect(missingStep(toHold, flow.steps())).toBeNull();
    expect(
      flow.commands().filter((line) => tapsOn(es.grid.unlock).test(line)),
    ).toEqual([]);
    expect(
      flow.commands().filter((line) => /^- longPressOn/.test(line)),
    ).toEqual([LONG_PRESS]);
  });

  it("RF-109 E-058: unlocked, «Deshacer» takes Ana's X from P1 back", () => {
    expect(missingStep(toUndo, flow.steps())).toBeNull();
    expect(flow.commands().filter((line) => line === UNDO)).toHaveLength(2);
  });

  it("RF-108 E-059: locked again, the app closed and opened, the match reopened from the team: «Bloquear» is shown and «Deshacer» is inactive, which ends the flow", () => {
    expect(missingStep(WHOLE, flow.steps())).toBeNull();
    const all = flow.commands();
    expect(all.at(-1)).toBe(UNDO_OFF);
    expect(all.at(-2)).toBe(notSee(es.grid.unlock));
  });
});
