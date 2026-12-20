/// <reference types="node" />
// Tests of the step "Route types" of scripts/verify.sh (SMALL-29). Expo Router writes the types of
// the routes (.expo/types/router.d.ts) only when the dev server runs, so CI had none and a link to a
// route that does not exist passed `tsc`. The step generates them with `expo customize` before
// "Types". The whole of verify.sh is never run: the two steps are cut out of its text and run in a
// temporary repository, after its header, with a fake `npx` first in the PATH.
// Test names carry no RF or E IDs.
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, readFileSync } from "node:fs";
import { delimiter, join } from "node:path";
import {
  VERIFY,
  createFolder,
  removeFolders,
  summarise,
} from "./focused-tests-fixtures";

afterEach(removeFolders);

const VERIFY_TEXT = readFileSync(VERIFY, "utf8");
const ROUTES_START = VERIFY_TEXT.indexOf('step "Route types"');
const TYPES_START = VERIFY_TEXT.indexOf('step "Types"');
const LINT_START = VERIFY_TEXT.indexOf('step "Lint"');
const HEADER = VERIFY_TEXT.slice(
  0,
  VERIFY_TEXT.indexOf("require_tool gitleaks"),
);
// Without the step the cut starts at "Types", so the tests fail on what they check.
const STEPS = VERIFY_TEXT.slice(
  ROUTES_START > -1 ? ROUTES_START : TYPES_START,
  LINT_START,
);
const END_MARK = "REACHED_END_OF_THE_STEPS";
const ROUTE_TYPES = ".expo/types/router.d.ts";

// The fake records every call. `expo customize` writes the route types only when FAKE_WRITES is
// set, and exits with FAKE_EXPO_EXIT, so each test chooses what Expo does.
const FAKE_NPX = `#!/usr/bin/env bash
echo "CI=\${CI:-unset} NO_TELEMETRY=\${EXPO_NO_TELEMETRY:-unset} $*" >> "$FAKE_LOG"
if [ "$1" = "expo" ]; then
  if [ "\${FAKE_WRITES:-0}" = "1" ]; then
    mkdir -p .expo/types
    echo "// fresh" > ${ROUTE_TYPES}
  fi
  exit "\${FAKE_EXPO_EXIT:-0}"
fi
exit 0
`;

interface Behaviour {
  writes: boolean;
  expoExit?: number;
  staleFile?: boolean;
}

/** Runs the two steps in a temporary repository where `npx` behaves as `behaviour` says. */
function runSteps(behaviour: Behaviour) {
  const root = createFolder({
    "bin/npx": FAKE_NPX,
    "calls.log": "",
    "scripts/verify.sh": `${HEADER}\n${STEPS}\necho ${END_MARK}\n`,
    ...(behaviour.staleFile ? { [ROUTE_TYPES]: "// stale\n" } : {}),
  });
  chmodSync(join(root, "bin/npx"), 0o755);
  // GitHub Actions sets CI itself, and a developer may set EXPO_NO_TELEMETRY: the test needs to see
  // the values the step passes.
  const baseEnv: NodeJS.ProcessEnv = { ...process.env };
  delete baseEnv.CI;
  delete baseEnv.EXPO_NO_TELEMETRY;
  const result = summarise(
    spawnSync("bash", ["scripts/verify.sh"], {
      cwd: root,
      encoding: "utf8",
      env: {
        ...baseEnv,
        PATH: `${join(root, "bin")}${delimiter}${process.env.PATH ?? ""}`,
        FAKE_LOG: join(root, "calls.log"),
        FAKE_WRITES: behaviour.writes ? "1" : "0",
        FAKE_EXPO_EXIT: String(behaviour.expoExit ?? 0),
      },
    }),
  );
  const calls = readFileSync(join(root, "calls.log"), "utf8")
    .split("\n")
    .filter((line) => line !== "");
  const typesFile = join(root, ROUTE_TYPES);
  return {
    ...result,
    calls,
    typesFile: existsSync(typesFile) ? readFileSync(typesFile, "utf8") : null,
  };
}

describe("verify.sh and the route types", () => {
  describe("happy path", () => {
    it("the step Route types is in verify.sh, before the step Types", () => {
      expect(ROUTES_START).toBeGreaterThan(-1);
      expect(ROUTES_START).toBeLessThan(TYPES_START);
    });

    it("generates the types with expo customize, without a server, and then runs tsc", () => {
      const result = runSteps({ writes: true });

      expect(result.status).toBe(0);
      expect(result.calls).toEqual([
        "CI=1 NO_TELEMETRY=1 expo customize tsconfig.json",
        "CI=unset NO_TELEMETRY=unset tsc --noEmit",
      ]);
      expect(result.output).toContain(END_MARK);
    });
  });

  describe("outside the rules", () => {
    it("fails before tsc when expo exits with 0 but writes no route types", () => {
      const result = runSteps({ writes: false });

      expect(result.status).not.toBe(0);
      expect(result.stderr).toContain(ROUTE_TYPES);
      expect(result.calls).toEqual([
        "CI=1 NO_TELEMETRY=1 expo customize tsconfig.json",
      ]);
      expect(result.output).not.toContain(END_MARK);
    });

    it("does not accept a route types file left by an earlier run", () => {
      const result = runSteps({ writes: false, staleFile: true });

      expect(result.status).not.toBe(0);
      expect(result.typesFile).toBeNull();
      expect(result.calls).not.toContain(
        "CI=unset NO_TELEMETRY=unset tsc --noEmit",
      );
    });

    it("replaces a route types file left by an earlier run", () => {
      const result = runSteps({ writes: true, staleFile: true });

      expect(result.status).toBe(0);
      expect(result.typesFile).toBe("// fresh\n");
    });
  });

  describe("interruptions", () => {
    it("fails before tsc when expo customize fails", () => {
      const result = runSteps({ writes: true, expoExit: 1 });

      expect(result.status).not.toBe(0);
      expect(result.calls).toEqual([
        "CI=1 NO_TELEMETRY=1 expo customize tsconfig.json",
      ]);
      expect(result.output).not.toContain(END_MARK);
    });
  });
});
