// Static checks of the Maestro flow of T060 (US4). Maestro is not installed here and is not run:
// these tests prove the flow is well formed and agrees with the spec, the Spanish texts and the
// app configuration. Running it on both platforms is the developer's step.
import es from "@/i18n/es.json";
import app from "../../app.json";
import {
  flowFiles,
  headerValue,
  idsIn,
  inlineStructures,
  isSpanishText,
  isSystemText,
  isTypedHere,
  literalsOf,
  readFlow,
  specIds,
  withoutRowPattern,
  withoutWildcards,
} from "../support/e2e-flows";
import {
  FLOW,
  TAP_ALL_MATCHES,
  TAP_FIRST_MATCH_ROW,
  commands,
  matchSection,
  see,
  spec,
  tap,
  task,
} from "../support/us4-flow";

const name = (): string => headerValue(readFlow(FLOW), "name") ?? "";

describe("T060 Maestro US4 flow", () => {
  it("RF-087: e2e/ holds the one US4 flow", () => {
    expect(flowFiles("us4-")).toEqual([FLOW]);
  });

  it("RF-087 E-001: the flow name starts with IDs that are in the spec and in T060, and together they are every ID of the T060 title", () => {
    const lead = /^((?:(?:RF|E)-\d{3}[ :])+)/.exec(name());
    expect(lead === null).toBe(false);
    const ids = idsIn(lead?.[1] ?? "");
    expect(ids.filter((id) => !specIds(spec).has(id))).toEqual([]);
    expect(ids.filter((id) => !idsIn(task.all).includes(id))).toEqual([]);
    expect(idsIn(task.title)).toHaveLength(14);
    expect(idsIn(task.title).filter((id) => !ids.includes(id))).toEqual([]);
    expect(ids).toEqual(expect.arrayContaining(["E-001", "E-003", "E-009"]));
  });

  it("RF-087: the flow targets the app id of app.json on iOS and Android", () => {
    expect(app.expo.ios.bundleIdentifier).toBe(app.expo.android.package);
    expect(headerValue(readFlow(FLOW), "appId")).toBe(
      app.expo.ios.bundleIdentifier,
    );
  });

  it("RF-062 RF-065 RF-087: every text the flow taps or asserts is in es.json or typed by the flow, and each cell label names a typed player and a real column", () => {
    const flow = readFlow(FLOW);
    expect(inlineStructures(flow)).toEqual([]);
    const literals = literalsOf(flow);
    const typed = literals
      .filter((literal) => literal.key === "inputText")
      .map((literal) => literal.value);
    const written = literals
      .filter((literal) => literal.key !== "inputText")
      .map((literal) => literal.value);
    // Only the typed values are looked up through a player row pattern: `Name|.*, Name.*` over a
    // text the flow does not type is rejected, even when the name alone is a text of es.json.
    expect(
      written.filter(
        (value) =>
          !isSpanishText(withoutWildcards(value)) &&
          !isSystemText(withoutWildcards(value)) &&
          !isTypedHere(withoutRowPattern(value), typed),
      ),
    ).toEqual([]);
    const shown = written.map(withoutWildcards);
    const players = typed
      .filter((value) => value !== "Alevín A" && !/^\d+$/.test(value))
      .join("|");
    const label = new RegExp(
      `^(?:${players}), P[1-8]: (?:casilla vacía|X, titular)$`,
    );
    const cells = shown.filter((value) => /, P\d: /.test(value));
    expect(cells.length).toBeGreaterThan(80);
    expect(cells.filter((value) => !label.test(value))).toEqual([]);
  });

  // The new-match form takes a moment to open, and until then the rows of the team screen behind it
  // are read like the call-up rows («12, Iker»): only the team screen being gone tells them apart.
  it.each([1, 3, 5, 6])(
    "RF-087 E-001 E-007 E-008 E-009: right after «Nuevo partido», match %i waits up to 20 s for the team screen to be gone, before it looks for a player",
    (match) => {
      const lines = matchSection(commands(FLOW), match);
      const gone = `- extendedWaitUntil:; notVisible: "${es.players.new}"; timeout: 20000`;
      const firstSearch = lines.findIndex((line) => /Hugo|Iker/.test(line));
      expect(firstSearch).toBeGreaterThan(0);
      expect(lines.slice(0, 2)).toEqual([tap(es.matches.new), gone]);
    },
  );

  it("RF-087: the flow checks text only: no screenshot command, and no it( or test( call", () => {
    const flow = readFlow(FLOW);
    expect(flow.text).not.toMatch(/\b(?:it|test)\(/);
    expect(commands(FLOW).join("\n")).not.toMatch(/screenshot|color/i);
  });

  it("RF-087: the flow starts clean once and sends no deep link, with the scheme of app.json or any other: the running app ignores them", () => {
    expect(app.expo.scheme).toBe("planificadorperiodos");
    const flow = readFlow(FLOW);
    expect(flow.commands[0]?.name).toBe("launchApp");
    expect(flow.commands[0]?.block).toMatch(/clearState:\s*true/);
    expect(
      flow.commands.filter((c) => /clearState/.test(c.block)),
    ).toHaveLength(1);
    expect(flow.commands.filter((c) => c.name === "openLink")).toEqual([]);
    expect(commands(FLOW).join("\n")).not.toContain(`${app.expo.scheme}:`);
  });

  it("RF-060 RF-087: the restart stops the app and launches it again without clearing the state, waits for the list of teams, then opens match 1, the first row of «Todos los partidos»", () => {
    const all = commands(FLOW);
    const stops = all.flatMap((line, index) =>
      line === "- stopApp" ? [index] : [],
    );
    expect(stops).toHaveLength(1);
    expect(all[(stops[0] ?? 0) + 1]).toBe("- launchApp");
    expect(all.filter((line) => line.startsWith("- launchApp"))).toHaveLength(
      2,
    );
    expect(all[(stops[0] ?? 0) + 2]).toBe(see("Nuevo equipo"));
    const list = all.indexOf(TAP_ALL_MATCHES);
    expect(list).toBeGreaterThan(stops[0] ?? 0);
    expect(all[list + 1]).toBe(TAP_FIRST_MATCH_ROW);
  });

  it("RF-087: the header describes the manual 100 ms measurement on the 5th-generation iPad, with 12 players and 8 periods, and where its result goes", () => {
    const { text } = readFlow(FLOW);
    expect(text).toMatch(/PERFORMANCE/);
    expect(text).toMatch(/5th-generation iPad/);
    expect(text).toMatch(/100 ms/);
    expect(text).toMatch(/12 players/);
    expect(text).toMatch(/8-period/);
    expect(text).toMatch(/review\.md/);
  });

  it("RF-087: the T060 Pending lists the measurement steps for the developer", () => {
    expect(task.all).toMatch(/Pending: .*5th-generation iPad/);
    expect(task.all).toMatch(/review\.md/);
    expect(task.all).toMatch(/100 ms/);
  });
});
