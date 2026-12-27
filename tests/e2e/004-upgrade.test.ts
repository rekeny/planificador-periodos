// Static checks of the two Maestro flows of T011 (spec 004, D1: the update from the app of `main` keeps
// every team, player and match). Maestro is not run here: these tests prove the flows are well formed,
// agree with the spec, the Spanish texts and the app configuration, and take the steps of S1 to S6 and S8
// in order, on iOS and on Android. Running them (seed on a build of `main`, then the check on the
// branch's build installed over it) is the developer's step on his Mac.
import { readFileSync } from "node:fs";
import { join } from "node:path";

import app from "../../app.json";
import es from "@/i18n/es.json";
import * as e2e from "../support/e2e-flows";
import * as flows from "../support/us6-flow";
import {
  ALEVIN,
  CADETE,
  checkJourney,
  seedJourney,
} from "../support/upgrade-flow";
import { see } from "../support/us6-flow";

const SEED = "004-upgrade-seed.yaml";
const CHECK = "004-upgrade-check.yaml";
const FILES = [CHECK, SEED];
const dir = join(e2e.FLOW_ROOT, "specs/004-players-in-several-teams");
const SPEC = readFileSync(join(dir, "spec.md"), "utf8");
const TASK = e2e.taskText(readFileSync(join(dir, "tasks.md"), "utf8"), "T011");
const README = readFileSync(join(e2e.FLOW_ROOT, "e2e/README.md"), "utf8");

const read = (file: string): e2e.Flow => {
  expect(e2e.flowFiles("004-")).toContain(file);
  return e2e.readFlow(file);
};
const textsOf = (file: string): string[] => {
  read(file);
  return flows.flowCommands(file).map((c) => c.text);
};
/** The commands one platform runs, without their tags, so that both kinds of step read alike. */
const view = (file: string, platform: flows.Platform): flows.Tagged[] => {
  read(file);
  return flows
    .flowCommands(file)
    .filter((c) => c.platform === null || c.platform === platform)
    .map((c) => ({ text: c.text, platform: null }));
};
const typedIn = (text: string): string | undefined =>
  /^- inputText: "(.*)"$/.exec(text)?.[1];

describe("T011 S10 Maestro flows of the upgrade: well formed", () => {
  it("RF-145 E-122: e2e/ holds the two flows, named 004-upgrade-seed and 004-upgrade-check", () => {
    expect(e2e.flowFiles("004-upgrade")).toEqual([CHECK, SEED]);
    expect(e2e.flowFiles("004-").every((f) => f.startsWith("004-"))).toBe(true);
  });

  it.each(FILES)(
    "RF-145 E-122: %s is named with IDs of spec 004 and T011, has them only there and targets the app of app.json",
    (file) => {
      const flow = read(file);
      const name = e2e.headerValue(flow, "name") ?? "";
      expect(name).toMatch(/^(?:(?:RF|E)-\d{3} )+[^ ]/);
      const ids = e2e.idsIn(name);
      expect(ids.filter((id) => !e2e.specIds(SPEC).has(id))).toEqual([]);
      expect(ids.filter((id) => !e2e.idsIn(TASK.all).includes(id))).toEqual([]);
      expect(ids).toEqual(expect.arrayContaining(e2e.idsIn(TASK.title)));
      expect(e2e.idsIn(TASK.title).sort()).toEqual(["E-122", "RF-145"]);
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
    "RF-145: %s waits for the list of teams after every launchApp",
    (file) => {
      const all = textsOf(file);
      const launches = all.flatMap((text, index) =>
        text.startsWith("- launchApp") ? [index] : [],
      );
      expect(launches.length).toBeGreaterThan(0);
      for (const index of launches) {
        expect(all[index + 1]).toMatch(see(es.teams.new));
      }
    },
  );

  it("RF-145 E-122: the seed clears the state only at its first launch, and the check never clears it", () => {
    const seed = textsOf(SEED);
    const first = seed.findIndex((text) => text.startsWith("- launchApp"));
    expect(seed[first]).toBe("- launchApp:; clearState: true");
    expect(seed.filter((text) => /clearState/.test(text))).toEqual([
      seed[first],
    ]);
    expect(
      textsOf(CHECK).filter((text) =>
        /clearState|uninstall|permissions/.test(text),
      ),
    ).toEqual([]);
  });

  it.each(FILES)(
    "RF-145: %s taps and asserts only texts of es.json or typed by it, and types no accented letter",
    (file) => {
      const flow = read(file);
      expect(e2e.inlineStructures(flow)).toEqual([]);
      const literals = e2e.literalsOf(flow);
      const own = literals
        .filter((l) => l.key === "inputText")
        .map((l) => l.value);
      expect(own.filter((text) => /[^\x20-\x7e]/.test(text))).toEqual([]);
      // The check asserts the players and teams that the seed typed on the build of main.
      const typed = [
        ...own,
        ...e2e
          .literalsOf(e2e.readFlow(SEED))
          .filter((l) => l.key === "inputText")
          .map((l) => l.value),
      ];
      const shown = [
        ...literals.filter((l) => l.key !== "inputText").map((l) => l.value),
        ...[...flow.text.matchAll(/^\s*(?:notV|v)isible: "(.*)"$/gm)].map(
          (m) => m[1] ?? "",
        ),
      ];
      // «7, Juan» and «00, Luis, Desactivado»: a number and a name that the flows typed.
      const numberedRow = (v: string): boolean => {
        const [, n, name, state] =
          /^(\d+), ([^|,.*]+?)(?:, ([^|,.*]+))?$/.exec(v) ?? [];
        return (
          n !== undefined &&
          name !== undefined &&
          typed.includes(n) &&
          typed.includes(name) &&
          (state === undefined || state === es.player.deactivated)
        );
      };
      expect(
        shown.filter(
          (v) =>
            !e2e.isSpanishText(v) &&
            !e2e.isSpanishText(e2e.withoutWildcards(v)) &&
            !numberedRow(v) &&
            !e2e.isTypedHere(e2e.withoutRowPattern(v), typed),
        ),
      ).toEqual([]);
    },
  );

  it.each(FILES)(
    "RF-145: %s presses Back only on Android, opens no link and never hides the keyboard",
    (file) => {
      read(file);
      const all = flows.flowCommands(file);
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

describe("T011 S1 S6 the seed and the check, step by step", () => {
  it.each(["iOS", "Android"] as const)(
    "RF-145 E-122: on %s the seed takes the steps of S1, in order: two teams, six and two players, «00», the match with result, call-up, subs and overtime, the rename and the deactivation",
    (platform) => {
      expect(
        flows.missingStep(seedJourney(platform), view(SEED, platform)),
      ).toBeNull();
    },
  );

  it.each(["iOS", "Android"] as const)(
    "RF-145 E-122: on %s the check takes the steps of S2 to S6 and S8, in order, after a stopApp and a launchApp",
    (platform) => {
      expect(
        flows.missingStep(checkJourney(platform), view(CHECK, platform)),
      ).toBeNull();
    },
  );

  it("RF-145 E-122: the seed types «00» and «0» as digits and the two Juan 7 in two teams", () => {
    const all = textsOf(SEED).map(typedIn);
    expect(all).toEqual(expect.arrayContaining(["00", "0", "7"]));
    expect(all.filter((t) => t === "Juan")).toHaveLength(2);
    expect(all.filter((t) => t === "7")).toHaveLength(2);
  });

  it("RF-145: every assertion of the check is of a name or a text the seed made, so an empty app fails at its first one", () => {
    const seed = textsOf(SEED).flatMap((text) => typedIn(text) ?? []);
    const names = [...seed, ALEVIN, CADETE];
    // After the wait for the list, the check asserts a team the seed typed.
    const wait = textsOf(CHECK).findIndex((t) => see(es.teams.new).test(t));
    const asserted = textsOf(CHECK)
      .slice(wait + 1, wait + 4)
      .join("\n");
    expect(names.some((name) => asserted.includes(name))).toBe(true);
  });
});

describe("T011 S7 the README of the flows", () => {
  it("RF-145: has the two rows and says how to install one build over the other without uninstalling", () => {
    expect(README).toMatch(/^\| `004-upgrade-seed\.yaml` +\|.+\|.+\|$/m);
    expect(README).toMatch(/^\| `004-upgrade-check\.yaml` +\|.+\|.+\|$/m);
    expect(README).toContain("xcrun simctl install booted");
    expect(README).toContain("adb install -r");
    expect(README).toMatch(/without uninstalling/i);
    expect(README).toMatch(/seed[^\n]*\bmain\b/i);
    expect(README).toMatch(/check[^\n]*\bbranch/i);
  });
});
