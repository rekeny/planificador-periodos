// Static checks of the two Maestro flows of T024 (spec 003: sharing a team) and of the journey of
// 003-share. What only the largest flow does is in `s003-share-largest.test.ts`. Maestro is not run
// here: these tests prove the flows are well formed, agree with the spec, the Spanish texts and the app
// configuration, and take the required steps in order. Running them is the orchestrator's step.
import { readFileSync } from "node:fs";
import { join } from "node:path";

import app from "../../app.json";
import es from "@/i18n/es.json";
import * as e2e from "../support/e2e-flows";
import * as flows from "../support/us6-flow";
import { BACK, missingStep, notSee, see, tap, type } from "../support/us6-flow";

const SHARE = "003-share.yaml";
const LARGEST = "003-share-largest.yaml";
const FILES = [LARGEST, SHARE];
const dir = join(e2e.FLOW_ROOT, "specs/003-share-team-qr");
const SPEC = readFileSync(join(dir, "spec.md"), "utf8");
const TASK = e2e.taskText(readFileSync(join(dir, "tasks.md"), "utf8"), "T024");
const OWN_IDS: Record<string, string[]> = {
  [SHARE]: "RF-113 RF-115 RF-130 E-067 E-072 E-091 E-094".split(" "),
  [LARGEST]: "RF-116 E-092 E-093".split(" "),
};
const LABEL = es.share.codeLabel.replace("{{name}}", "");
const TEAM = "Alevín A";

const read = (file: string): e2e.Flow => {
  expect(e2e.flowFiles("003-share")).toContain(file);
  return e2e.readFlow(file);
};
const textsOf = (file: string): string[] =>
  flows.flowCommands(file).map((c) => c.text);
const idsOfName = (flow: e2e.Flow): string[] =>
  e2e.idsIn(e2e.headerValue(flow, "name") ?? "");

/** The commands one platform runs, without their tags, so that both kinds of step read alike. */
const view = (platform: flows.Platform): flows.Tagged[] =>
  flows
    .flowCommands(SHARE)
    .filter((c) => c.platform === null || c.platform === platform)
    .map((c) => ({ text: c.text, platform: null }));
const typedIn = (text: string): string | undefined =>
  /^- inputText: "(.*)"$/.exec(text)?.[1];
const shownIn = (text: string): string | undefined =>
  /(?:assertVisible: |assertVisible:; text: |; visible: )"([^"]*)"/.exec(
    text,
  )?.[1];
/** The first text typed after each tap on `button`: the name of each team or player added. */
const addedBy = (button: string, all: readonly string[]): string[] =>
  all.flatMap((text, index) =>
    text === tap(button)
      ? [all.slice(index).map(typedIn).find(Boolean) ?? ""]
      : [],
  );
/** A tap on a team's row of the list: the name alone, or inside the merged label of iOS. */
const open = (name: string): RegExp =>
  new RegExp(`^- tapOn(?::|:; text:) "(?:\\.\\*)?${name}(?:\\.\\*)?"`);

/** Where a code is closed: «Cerrar», or a Back whose last tap before it was «Compartir equipo». */
const closesCode = (all: readonly string[], index: number): boolean =>
  all[index] === tap(es.share.close) ||
  (all[index] === BACK &&
    all.slice(0, index).findLast((t) => /^- (?:tapOn|back)/.test(t)) ===
      tap(es.team.share));

/** S1 to S8 of one platform, in order. */
function journey(platform: flows.Platform): flows.Step[] {
  const all = view(platform).map((c) => c.text);
  const second = addedBy(es.teams.new, all)[1] ?? "(no second team)";
  const label = see(LABEL + TEAM);
  const share = tap(es.team.share);
  const close = [tap(es.share.close), notSee(LABEL + TEAM)];
  const newPlayer = [tap(es.players.new), tap(es.common.save)];
  return [
    tap(es.teams.new),
    type(TEAM),
    tap(es.common.save),
    open(TEAM),
    ...newPlayer,
    ...newPlayer,
    flows.tapsOn(es.player.deactivate),
    flows.tapsOn(es.player.deactivate),
    /(?:assertVisible|visible:).*Desactivado/,
    share,
    label,
    see(es.share.hint),
    ...close,
    ...(platform === "Android"
      ? [share, label, BACK, notSee(LABEL + TEAM)]
      : []),
    ...newPlayer,
    share,
    label,
    ...close,
    tap(es.teams.new),
    type(second),
    tap(es.common.save),
    open(second),
    share,
    see(LABEL + second),
    see(es.share.hint),
    tap(es.share.close),
    notSee(LABEL + second),
    open(TEAM),
    share,
    label,
    { never: tap(es.share.close) },
    { never: BACK },
    "- stopApp",
    "- launchApp",
    see(es.teams.new),
    notSee(LABEL + TEAM),
    open(TEAM),
  ];
}

describe("T024 S9 Maestro flows of sharing a team: well formed", () => {
  it.each(FILES)(
    "RF-113 RF-116: %s is named with IDs of spec 003 and T024, has them only there and targets the app of app.json",
    (file) => {
      const flow = read(file);
      const name = e2e.headerValue(flow, "name") ?? "";
      expect(name).toMatch(/^(?:(?:RF|E)-\d{3} )+[^ ]/);
      const ids = idsOfName(flow);
      expect(ids.filter((id) => !e2e.specIds(SPEC).has(id))).toEqual([]);
      expect(ids.filter((id) => !e2e.idsIn(TASK.all).includes(id))).toEqual([]);
      expect(ids).toEqual(expect.arrayContaining(OWN_IDS[file] ?? []));
      const rest = flow.text
        .split("\n")
        .filter((line) => !/^\s*#|^name:/.test(line));
      expect(e2e.idsIn(rest.join("\n"))).toEqual([]);
      expect(flow.text).not.toMatch(/\b(?:it|test)\(/);
      expect(e2e.headerValue(flow, "appId")).toBe(
        app.expo.ios.bundleIdentifier,
      );
      expect(app.expo.android.package).toBe(app.expo.ios.bundleIdentifier);
    },
  );

  it.each(FILES)(
    "RF-130 E-091: %s waits for the list of teams after every launchApp, and clears the state only at the start",
    (file) => {
      read(file);
      const all = textsOf(file);
      const launches = all.flatMap((text, index) =>
        text.startsWith("- launchApp") ? [index] : [],
      );
      expect(launches.length).toBeGreaterThan(0);
      for (const index of launches) {
        expect(all[index + 1]).toMatch(flows.see(es.teams.new));
      }
      expect(all.filter((text) => /clearState/.test(text))).toEqual([
        all[launches[0] ?? 0],
      ]);
      expect(all[launches[0] ?? 0]).toBe("- launchApp:; clearState: true");
    },
  );

  it.each(FILES)(
    "RF-113: %s taps and asserts only texts of es.json or typed by it, and each code label names a typed team",
    (file) => {
      const flow = read(file);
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
            !e2e.isSpanishText(v) &&
            !e2e.isSpanishText(e2e.withoutWildcards(v)) &&
            !e2e.isSystemText(v) &&
            !e2e.isTypedHere(e2e.withoutRowPattern(v), typed),
        ),
      ).toEqual([]);
      const named = shown
        .filter((v) => v.startsWith(LABEL))
        .map((v) => v.slice(LABEL.length));
      expect(named.length).toBeGreaterThan(0);
      expect(named.filter((n) => n !== ".*" && !typed.includes(n))).toEqual([]);
    },
  );

  it.each(FILES)(
    "RF-113 RF-130: %s types at most 170 characters at once, presses Back only on Android, opens no link and never hides the keyboard",
    (file) => {
      read(file);
      const all = flows.flowCommands(file);
      const typed = all.map((c) => typedIn(c.text) ?? "");
      expect(typed.filter((t) => t.length > 170)).toEqual([]);
      const backs = all.filter((c) =>
        /^- (?:back$|pressKey: back)/i.test(c.text),
      );
      expect(backs.filter((c) => c.platform !== "Android")).toEqual([]);
      expect(all.filter((c) => /openLink|hideKeyboard/.test(c.text))).toEqual(
        [],
      );
    },
  );
});

describe("T024 S1-S4 S8 the journey of 003-share", () => {
  it.each(["iOS", "Android"] as const)(
    "RF-113 RF-114 RF-115 RF-130 E-067 E-072 E-091 E-094: on %s the steps are those of S1 to S4 and S8, in order",
    (platform) => {
      read(SHARE);
      expect(missingStep(journey(platform), view(platform))).toBeNull();
    },
  );

  it.each(["iOS", "Android"] as const)(
    "RF-113 RF-115 RF-130 E-072 E-091: on %s, after each close and after the relaunch, the players added so far are asserted, one still deactivated",
    (platform) => {
      read(SHARE);
      const all = view(platform).map((c) => c.text);
      const second = all.lastIndexOf(tap(es.teams.new));
      const players = addedBy(es.players.new, all);
      expect(new Set(players).size).toBeGreaterThanOrEqual(3);
      const returns = all.flatMap((text, index) =>
        closesCode(all, index) || text === "- launchApp" ? [index] : [],
      );
      // The closes of the first team: the first code, E-072, Android's Back, and the relaunch.
      const own = returns.filter((i) => i < second || all[i] === "- launchApp");
      expect(own).toHaveLength(platform === "Android" ? 4 : 3);
      for (const index of own) {
        const added = addedBy(es.players.new, all.slice(0, index));
        const next = all.findIndex(
          (text, i) =>
            i > index &&
            /^- (?:tapOn|stopApp)/.test(text) &&
            !(all[index] === "- launchApp" && open(TEAM).test(text)),
        );
        const seen = all
          .slice(index + 1, next === -1 ? undefined : next)
          .flatMap((text) => shownIn(text) ?? []);
        expect({
          index,
          missing: [...added, es.player.deactivated].filter(
            (name) => !seen.some((text) => text.includes(name)),
          ),
        }).toEqual({ index, missing: [] });
      }
    },
  );

  it("RF-114 E-094: the second team gets a name and nothing else: no category and no player", () => {
    read(SHARE);
    const all = textsOf(SHARE);
    const second = all.slice(all.lastIndexOf(tap(es.teams.new)));
    expect(all.filter((t) => t === tap(es.teams.new))).toHaveLength(2);
    expect(second.filter((t) => typedIn(t) !== undefined)).toHaveLength(1);
    expect(second).not.toContain(tap(es.players.new));
  });

  it("RF-116: 003-share types no accented letter outside an iOS block, except «Alevín A», which the flows of spec 001 already type on Android", () => {
    read(SHARE);
    const accented = flows
      .flowCommands(SHARE)
      .filter((c) => c.platform !== "iOS")
      .flatMap((c) => typedIn(c.text) ?? [])
      .filter((text) => /[^\x20-\x7e]/.test(text));
    expect(accented.filter((text) => text !== TEAM)).toEqual([]);
  });
});
