// Static checks of the Maestro flow of T025 (spec 003: the import screen). Maestro is not run here:
// these tests prove the flow is well formed, agrees with the spec, the Spanish texts and the app
// configuration, and takes the steps of S1 to S5 in order. Running it is the orchestrator's step.
import { readFileSync } from "node:fs";
import { join } from "node:path";

import app from "../../app.json";
import es from "@/i18n/es.json";
import * as e2e from "../support/e2e-flows";
import { UP_BUTTON } from "../support/s002-lock-flow";
import * as flows from "../support/us6-flow";
import { BACK, notSee, see, tap, type } from "../support/us6-flow";

const FILE = "003-import.yaml";
const dir = join(e2e.FLOW_ROOT, "specs/003-share-team-qr");
const SPEC = readFileSync(join(dir, "spec.md"), "utf8");
const TASK = e2e.taskText(readFileSync(join(dir, "tasks.md"), "utf8"), "T025");
/** Android's own permission question, in English or Spanish: the system's text, not the app's. */
const DENY = "Don.t allow|No permitir";
const SYSTEM = [DENY, UP_BUTTON];
const { hint, cameraDenied, openSettings, cameraUnavailable } = es.import;

const read = (): e2e.Flow => {
  expect(e2e.flowFiles("003-import")).toContain(FILE);
  return e2e.readFlow(FILE);
};
const commands = (): flows.Tagged[] => {
  read();
  return flows.flowCommands(FILE);
};
const typedIn = (text: string): string | undefined =>
  /^- inputText: "(.*)"$/.exec(text)?.[1];
/** A `launchApp` that sets the camera permission with `permissions`. */
const launch = (camera: "allow" | "deny"): RegExp =>
  new RegExp(`^- launchApp:.*; permissions:; camera: "?${camera}"?(?:;|$)`);

/** The commands one platform runs, without their tags, so that both kinds of step read alike. */
const view = (platform: flows.Platform): flows.Tagged[] =>
  commands()
    .filter((c) => c.platform === null || c.platform === platform)
    .map((c) => ({ text: c.text, platform: null }));

/** S1, S3 and S5 as one platform runs them, with one team on the list so «unchanged» says something. */
function journey(platform: flows.Platform, team: string): flows.Step[] {
  const isAndroid = platform === "Android";
  const onAndroid = (...steps: flows.Step[]): flows.Step[] =>
    isAndroid ? steps : [];
  // The header's back button, which iOS names after the previous screen.
  const up = tap(isAndroid ? UP_BUTTON : es.teams.title);
  const list = see(es.teams.new);
  const open = tap(es.teams.import);
  // S2: the Android emulator has a camera. The iOS simulator has none and the app shows the hint
  // there instead of the no-camera message: F-003-09, accepted as a known limitation (review.md). So
  // iOS asserts neither text, only that the screen is open (its title, once the list is gone) and is
  // not the denied one, without leaving in between.
  const reader = isAndroid
    ? [see(hint)]
    : [
        notSee(es.teams.new),
        see(es.teams.import),
        notSee(cameraDenied),
      ].flatMap((step) => [{ never: BACK }, { never: up }, step]);
  // Back on the list after leaving the reader: iOS waits for it, since it has no hint to see gone.
  const left = isAndroid ? [see(team), notSee(hint)] : [list, see(team)];
  return [
    launch("deny"),
    list,
    tap(es.teams.new),
    type(team),
    tap(es.common.save),
    see(team),
    // S1: a clean install has never asked, so Android asks first and the coach says no.
    open,
    ...onAndroid(tap(DENY)),
    see(cameraDenied),
    see(openSettings),
    up,
    see(team),
    notSee(cameraDenied),
    // S2 and S3: the header's button, and on Android Back too.
    launch("allow"),
    list,
    open,
    ...reader,
    up,
    ...left,
    ...onAndroid(open, ...reader, BACK, notSee(hint), see(team)),
    // S5: the app is closed with the reader open.
    open,
    ...reader,
    { never: BACK },
    { never: up },
    "- stopApp",
    launch("allow"),
    list,
    ...onAndroid(notSee(hint)),
    see(team),
    open,
    ...reader,
  ];
}

describe("T025 S6 Maestro flow of the import screen", () => {
  it("RF-118 RF-119 RF-120 RF-130 E-087 E-088 E-091: is named with the IDs of spec 003 and of the title of T025, has them only there and targets the app of app.json", () => {
    const flow = read();
    const name = e2e.headerValue(flow, "name") ?? "";
    expect(name).toMatch(/^(?:(?:RF|E)-\d{3} )+[^ ]/);
    const ids = e2e.idsIn(name);
    expect(ids.filter((id) => !e2e.specIds(SPEC).has(id))).toEqual([]);
    expect(ids.filter((id) => !e2e.idsIn(TASK.all).includes(id))).toEqual([]);
    expect(e2e.idsIn(TASK.title)).toHaveLength(7);
    expect(ids).toEqual(expect.arrayContaining(e2e.idsIn(TASK.title)));
    // The no-camera message is not checked by this flow (F-003-09): it must not claim to.
    expect(ids).not.toContain("E-096");
    const rest = flow.text
      .split("\n")
      .filter((line) => !/^\s*#|^name:/.test(line));
    expect(e2e.idsIn(rest.join("\n"))).toEqual([]);
    expect(e2e.headerValue(flow, "appId")).toBe(app.expo.ios.bundleIdentifier);
    expect(app.expo.android.package).toBe(app.expo.ios.bundleIdentifier);
  });

  it("RF-119 RF-130 E-087 E-091: every launchApp sets the camera with permissions and waits for the list, and only the first, which denies it, clears the state", () => {
    const all = commands().map((c) => c.text);
    const launches = all.flatMap((text, index) =>
      text.startsWith("- launchApp") ? [index] : [],
    );
    expect(launches.length).toBeGreaterThanOrEqual(3);
    for (const index of launches) {
      expect(all[index]).toMatch(/; permissions:; camera: "?(?:allow|deny)\b/);
      expect(all[index + 1]).toMatch(see(es.teams.new));
    }
    const first = all[launches[0] ?? 0];
    expect(first).toMatch(launch("deny"));
    expect(first).toContain("; clearState: true");
    expect(all.filter((text) => /clearState/.test(text))).toEqual([first]);
  });

  it.each(["iOS", "Android"] as const)(
    "RF-118 RF-119 RF-120 RF-130 E-087 E-088 E-091: on %s the steps are those of S1 to S5, in order",
    (platform) => {
      const team =
        commands()
          .map((c) => typedIn(c.text))
          .find(Boolean) ?? "(no team)";
      expect(
        flows.missingStep(journey(platform, team), view(platform)),
      ).toBeNull();
    },
  );

  it("RF-118 RF-119: asserts the hint only for Android and neither camera text for iOS (F-003-09), with no optional step and no step skipped by what is on screen", () => {
    const all = commands();
    const naming = (text: string): flows.Tagged[] =>
      all.filter((c) => c.text.includes(text));
    const positive = (c: flows.Tagged): boolean => !/notvisible/i.test(c.text);
    expect(naming(hint).filter(positive).length).toBeGreaterThan(0);
    expect(
      [...naming(hint), ...naming(cameraUnavailable)].filter(
        (c) => c.platform !== "Android",
      ),
    ).toEqual([]);
    // The Android emulator has a camera: the message is expected nowhere.
    expect(naming(cameraUnavailable).filter(positive)).toEqual([]);
    expect(all.filter((c) => /optional:/.test(c.text))).toEqual([]);
    expect(
      all
        .map((c) => c.text)
        .filter((t) => t.startsWith("- runFlow"))
        .filter(
          (t) =>
            !/^- runFlow: subflows\/[\w-]+\.yaml$/.test(t) &&
            !/^- runFlow:; when:; platform: (?:iOS|Android); commands:$/.test(
              t,
            ),
        ),
    ).toEqual([]);
  });

  it("RF-119 E-087: asserts «Abrir ajustes» and never presses it, by its text or by a point of the screen", () => {
    const all = commands().map((c) => c.text);
    expect(all.filter((t) => see(openSettings).test(t))).not.toEqual([]);
    const presses = all.filter((t) => /^- \w*(?:tap|press)On\b/i.test(t));
    const pressed = presses.flatMap((t) =>
      [...t.matchAll(/"([^"]*)"/g)].map((m) => m[1] ?? ""),
    );
    expect(
      pressed.filter((p) => new RegExp(`^(?:${p})$`, "i").test(openSettings)),
    ).toEqual([]);
    expect(all.filter((t) => /point:|^- swipe/.test(t))).toEqual([]);
  });

  it("RF-118 RF-130: taps and asserts only texts of es.json, typed by it or of Android itself, these in Android blocks", () => {
    const flow = read();
    expect(e2e.inlineStructures(flow)).toEqual([]);
    const literals = e2e.literalsOf(flow);
    const typed = literals
      .filter((l) => l.key === "inputText")
      .map((l) => l.value);
    const shown = [
      ...literals.filter((l) => l.key !== "inputText").map((l) => l.value),
      ...[...flow.text.matchAll(/^\s*(?:notV|v)isible: "(.*)"$/gm)].map(
        (m) => m[1] ?? "",
      ),
    ];
    expect(
      shown.filter(
        (v) =>
          !e2e.isSpanishText(v) && !typed.includes(v) && !SYSTEM.includes(v),
      ),
    ).toEqual([]);
    expect(
      commands().filter(
        (c) =>
          SYSTEM.some((s) => c.text.includes(`"${s}"`)) &&
          c.platform !== "Android",
      ),
    ).toEqual([]);
  });

  it("RF-120 E-088: presses Back only in Android blocks, opens no link and never hides the keyboard", () => {
    const all = commands();
    const backs = all.filter((c) =>
      /^- (?:back$|pressKey: back)/i.test(c.text),
    );
    expect(backs.filter((c) => c.platform !== "Android")).toEqual([]);
    expect(all.filter((c) => /openLink|hideKeyboard/.test(c.text))).toEqual([]);
  });

  it("RF-118 RF-130: e2e/README.md has the row of 003-import", () => {
    const readme = readFileSync(
      join(e2e.FLOW_ROOT, "e2e", "README.md"),
      "utf8",
    );
    expect(readme).toMatch(
      /^\| `003-import\.yaml` +\| Spec 003[^|]*\| Phone +\|$/m,
    );
  });
});
