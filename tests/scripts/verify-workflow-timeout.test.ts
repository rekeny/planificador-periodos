/// <reference types="node" />
// Tests of the time limit of the CI verification in .github/workflows/verify.yml. A full run, with
// every mutant, takes about 45 minutes on a slow runner; a lower limit cancels it, also on main,
// and the mutation testing cache is not saved. The workflow is read as text. No RF or E IDs.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const WORKFLOW = resolve(__dirname, "../../.github/workflows/verify.yml");
const workflow = readFileSync(WORKFLOW, "utf8");

/** The value of every `timeout-minutes` key, of a job or of a step. Comment lines do not count. */
const timeouts = [
  ...workflow.matchAll(/^[ \t-]*timeout-minutes:[ \t]*([^\s#]+)/gm),
].map((match) => Number(match[1]));

describe("verify workflow, time limit", () => {
  it("declares exactly one timeout-minutes, so no other limit can cut the verification", () => {
    expect(timeouts).toHaveLength(1);
  });

  it("gives the verification at least 60 minutes", () => {
    expect(timeouts[0]).toBeGreaterThanOrEqual(60);
  });
});
