// Static checks of what only the Maestro flow 003-share-largest does (T024 of spec 003): it is iOS
// only, it takes its steps in order, and the team it types is the D86 absolute worst one of E-092, then
// too large with four more players (E-093). Maestro cannot read a QR code, so running the typed data
// through `encodeTeamCode` is the only proof of which team the flow shares. The checks each flow passes
// by itself are in `s003-share.test.ts`; those of the two together and of the README are at the end here.
import { readFileSync } from "node:fs";
import { join } from "node:path";

import es from "@/i18n/es.json";
import { encodeTeamCode, type SharedTeam } from "@/domain/team-code";
import {
  FLOW_ROOT,
  flowFiles,
  headerValue,
  idsIn,
  readFlow,
  taskText,
} from "../support/e2e-flows";
import {
  CAPACITY_BYTES,
  handBuiltText,
  textOf,
  worstTeam,
} from "../support/team-code-fixtures";
import * as flows from "../support/us6-flow";
import { missingStep, notSee, see, tap, tapsOn } from "../support/us6-flow";

const FILE = "003-share-largest.yaml";
const TASK = taskText(
  readFileSync(join(FLOW_ROOT, "specs/003-share-team-qr/tasks.md"), "utf8"),
  "T024",
);
const LABEL = es.share.codeLabel.replace("{{name}}", "");

/** The commands as Maestro runs them: the lines of each `repeat: times: N` written N times. */
function commands(): string[] {
  expect(flowFiles("003-")).toContain(FILE);
  const indents = readFlow(FILE).commands.map((c) => c.block.search(/\S/));
  const all = flows.flowCommands(FILE).map((c) => c.text);
  expect(all).toHaveLength(indents.length);
  const expand = (from: number, to: number): string[] => {
    const out: string[] = [];
    for (let i = from; i < to; i += 1) {
      const text = all[i] ?? "";
      if (!text.startsWith("- repeat")) {
        out.push(text);
        continue;
      }
      const times = Number(/; times: "?(\d+)/.exec(text)?.[1]);
      expect({ repeat: text, times: times > 0 }).toMatchObject({ times: true });
      let end = i + 1;
      while (end < to && (indents[end] ?? 0) > (indents[i] ?? 0)) end += 1;
      const body = expand(i + 1, end);
      for (let n = 0; n < times; n += 1) out.push(...body);
      i = end - 1;
    }
    return out;
  };
  return expand(0, all.length);
}

interface Draft {
  name: string;
  category: string;
  players: { name: string; number: string; isActive: boolean }[];
}

const tapped = (command: string, text: string): boolean =>
  tapsOn(text).test(command);

/**
 * The team as it is each time «Compartir equipo» is tapped, rebuilt from what the flow types: each
 * text goes to the field tapped last, and «Guardar» saves the form opened last.
 */
function sharedTeams(all: readonly string[]): SharedTeam[] {
  const team: Draft = { name: "", category: "", players: [] };
  const player = { name: "", number: "" };
  const shared: SharedTeam[] = [];
  let form: "team" | "player" | null = null;
  let field = "";
  for (const command of all) {
    const typed = /^- inputText: "(.*)"$/.exec(command)?.[1];
    if (typed !== undefined) {
      const target = `${form} ${field}`;
      if (target === `team ${es.team.field.name}`) team.name += typed;
      else if (target === `team ${es.team.field.category}`)
        team.category += typed;
      else if (target === `player ${es.player.field.name}`)
        player.name += typed;
      else if (target === `player ${es.player.field.number}`)
        player.number += typed;
      else expect({ command, target }).toEqual({ command, target: "a field" });
    }
    field =
      [es.team.field.name, es.team.field.category, es.player.field.number].find(
        (label) => tapped(command, label),
      ) ?? field;
    if (tapped(command, es.teams.new)) [form, field] = ["team", ""];
    if (tapped(command, es.players.new)) {
      [form, field] = ["player", ""];
      [player.name, player.number] = ["", ""];
    }
    if (tapped(command, es.common.save)) {
      if (form === "player") team.players.push({ ...player, isActive: true });
      form = null;
    }
    if (command === tap(es.team.share)) {
      const { name, category, players } = team;
      shared.push({
        name,
        category: category === "" ? null : category,
        defaultFormat: 6,
        players: [...players],
      });
    }
  }
  return shared;
}

const bytes = (text: string): number => Buffer.byteLength(text, "utf8");
/** 40 characters of two bytes each: an accented name as long as the forms accept. */
const isWorstText = (text: string): boolean =>
  text.length === 40 && bytes(text) === 80 && text === text.trim();
const shownTexts = (all: readonly string[]): string[] =>
  all.flatMap(
    (c) =>
      /(?:assertVisible: |assertVisible:; text: |; visible: )"([^"]*)"/.exec(
        c,
      )?.[1] ?? [],
  );

describe("T024 the Maestro flow of the largest team (003-share-largest)", () => {
  it("RF-116 S7: the whole flow is one iOS block, so no accented letter is typed on Android", () => {
    expect(flowFiles("003-")).toContain(FILE);
    const [first, ...rest] = flows.flowCommands(FILE);
    expect(first?.text).toBe("- runFlow:; when:; platform: iOS; commands:");
    expect(rest.length).toBeGreaterThan(20);
    expect(rest.filter((c) => c.platform !== "iOS")).toEqual([]);
  });

  it("RF-116 E-092 E-093: it builds the team, sees its code, closes it, adds four players and sees the message and no code, in that order", () => {
    const all = commands();
    const teams = sharedTeams(all);
    const label = LABEL + (teams[0]?.name ?? "");
    const gone = new RegExp(
      `^- assertNotVisible: "(?:${label}|${LABEL}\\.\\*)"$`,
    );
    const newPlayer = [tap(es.players.new), tap(es.common.save)];
    const steps: flows.Step[] = [
      "- launchApp:; clearState: true",
      flows.see(es.teams.new),
      tap(es.teams.new),
      tap(es.common.save),
      ...newPlayer,
      tap(es.team.share),
      see(label),
      tap(es.share.close),
      notSee(label),
      ...newPlayer,
      tap(es.team.share),
      see(es.share.tooLarge),
      gone,
    ];
    const retagged = all.map((text) => ({ text, platform: null }));
    expect(missingStep(steps, retagged)).toBeNull();
    const after = all.slice(all.lastIndexOf(tap(es.team.share)));
    expect(shownTexts(after).filter((t) => t.startsWith(LABEL))).toEqual([]);
    expect(all.filter((c) => /eraseText|stopApp/.test(c))).toEqual([]);
  });

  it("RF-116 E-092: the team first shared is the D86 absolute worst: 20 players, every text 40 accented characters, numbers of two digits", () => {
    const [first] = sharedTeams(commands());
    expect(first?.players).toHaveLength(20);
    const texts = [
      first?.name ?? "",
      first?.category ?? "",
      ...(first?.players ?? []).map((p) => p.name),
    ];
    expect(texts.filter((text) => !isWorstText(text))).toEqual([]);
    expect(
      (first?.players ?? []).filter((p) => !/^[1-9][0-9]$/.test(p.number)),
    ).toEqual([]);
  });

  it("RF-116 E-092: that team fits in one code, with exactly the bytes of the worst team of the domain's fixtures", () => {
    const [first] = sharedTeams(commands());
    const encoding = encodeTeamCode(first as SharedTeam);
    expect(encoding.kind).toBe("code");
    expect(bytes(textOf(encoding))).toBe(bytes(handBuiltText(worstTeam(20))));
    expect(bytes(textOf(encoding))).toBeLessThanOrEqual(CAPACITY_BYTES);
  });

  it("RF-116 E-093: the team shared next is the same with four more such players, and it does not fit in one code", () => {
    const teams = sharedTeams(commands());
    expect(teams).toHaveLength(2);
    const [first, second] = teams as [SharedTeam, SharedTeam];
    expect(second.players).toHaveLength(24);
    expect(second.players.slice(0, 20)).toEqual(first.players);
    const more = second.players.slice(20);
    expect(more.filter((p) => !isWorstText(p.name))).toEqual([]);
    expect(more.filter((p) => !/^[1-9][0-9]$/.test(p.number))).toEqual([]);
    expect(encodeTeamCode(second)).toEqual({ kind: "tooLarge" });
  });

  it("RF-116 E-092: the flow asserts that the app kept what was typed: the category and each player's name, different from the team's name, are asserted visible", () => {
    const all = commands();
    const [, second] = sharedTeams(all);
    const seen = shownTexts(all).filter((t) => !t.startsWith(LABEL));
    const typed = [
      second?.category ?? "(no category)",
      ...new Set((second?.players ?? []).map((p) => p.name)),
    ];
    // The same text as the team's name would be «seen» in the header whatever the fields hold.
    expect(typed.filter((t) => t === second?.name)).toEqual([]);
    expect(typed.slice(1)).not.toContain(typed[0]);
    expect(typed.filter((t) => !seen.some((s) => s.includes(t)))).toEqual([]);
  });
});

describe("T024 S9 S10 the two flows together and their README rows", () => {
  it("RF-113 RF-116: e2e/ holds the two flows 003-share.yaml and 003-share-largest.yaml", () => {
    expect(flowFiles("003-share")).toEqual([FILE, "003-share.yaml"]);
  });

  it("RF-113 RF-115 RF-116 RF-130 E-067 E-072 E-091 E-092 E-093 E-094: the two names carry every ID of the T024 title", () => {
    const named = [FILE, "003-share.yaml"].flatMap((file) => {
      expect(flowFiles("003-")).toContain(file);
      return idsIn(headerValue(readFlow(file), "name") ?? "");
    });
    expect(idsIn(TASK.title).length).toBeGreaterThan(0);
    expect(idsIn(TASK.title).filter((id) => !named.includes(id))).toEqual([]);
  });
});

describe("T024 S10 the README of the flows", () => {
  it.each([FILE, "003-share.yaml"])(
    "RF-113 RF-116: e2e/README.md has a row for %s",
    (file) => {
      const readme = readFileSync(join(FLOW_ROOT, "e2e/README.md"), "utf8");
      const rows = readme
        .split("\n")
        .filter((l) => l.startsWith(`| \`${file}\``));
      expect(rows).toHaveLength(1);
      const cells = (rows[0] ?? "").split("|").slice(1, -1);
      expect(cells.map((c) => c.trim() !== "")).toEqual([true, true, true]);
      expect(flowFiles("003-share")).toContain(file);
    },
  );
});
