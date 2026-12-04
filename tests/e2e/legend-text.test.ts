// T007 of spec 002 (RF-101, D65): the legend line of the player in red now reads «Fila en rojo: no
// cumple la regla del tramo.». The Maestro flows and the helpers that carry the text change with
// es.json, read from the files without running anything (the flows run in T018, T019 and T021).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import es from "@/i18n/es.json";
import { FLOW_ROOT, readFlow } from "../support/e2e-flows";

const NEW_TEXT = "Fila en rojo: no cumple la regla del tramo.";
// The text of spec 001, built in pieces so that this file is not a hit of its own search.
const OLD_TEXT = ["No cumple", "la regla del tramo."].join(" ");

function filesUnder(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    return statSync(path).isDirectory() ? filesUnder(path) : [path];
  });
}

const lines = (flow: string, command: string, text: string): number =>
  readFlow(flow)
    .text.split("\n")
    .filter((line) => line === `- ${command}: "${text}"`).length;

describe("legend text of the row in red in the flows and the helpers", () => {
  it("RF-101: es.json carries the new text and grid.playerInRedLabel, the keys the flows are checked against", () => {
    expect(es.warning.playerInRed).toBe(NEW_TEXT);
    expect(es).toHaveProperty("grid.playerInRedLabel");
  });

  it("RF-101: us4-warnings.yaml asserts the new text where it asserted the old one, five visible and seven not visible", () => {
    expect(lines("us4-warnings.yaml", "assertVisible", NEW_TEXT)).toBe(5);
    expect(lines("us4-warnings.yaml", "assertNotVisible", NEW_TEXT)).toBe(7);
  });

  it("RF-101: us5-subs.yaml asserts the new text is not visible, once", () => {
    expect(lines("us5-subs.yaml", "assertNotVisible", NEW_TEXT)).toBe(1);
    expect(lines("us5-subs.yaml", "assertVisible", NEW_TEXT)).toBe(0);
  });

  it("RF-101: no flow, helper, test or source keeps the text of spec 001 without «Fila en rojo:»", () => {
    const hits = ["e2e", "tests", "src"]
      .flatMap((dir) => filesUnder(join(FLOW_ROOT, dir)))
      .filter((file) => /\.(ya?ml|tsx?|json)$/.test(file))
      .filter((file) => readFileSync(file, "utf8").includes(OLD_TEXT))
      .map((file) => file.slice(FLOW_ROOT.length + 1));
    expect(hits).toEqual([]);
  });
});
