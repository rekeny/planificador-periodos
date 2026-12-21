/// <reference types="node" />
// Tests that the checks leave out the git worktrees under .claude/worktrees/, which are copies of the
// project on other branches, and still check the checkout's own files, also when the checkout is
// itself a worktree (SMALL-31). Nothing is written to the repository. Test names carry no RF or E IDs.
import { spawnSync } from "node:child_process";
import { ESLint } from "eslint";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(__dirname, "../..");
const COPY = ".claude/worktrees/x";

// ESLint loads the whole project config (type resolver included) once; that is slow on a cold run.
jest.setTimeout(60_000);

type IgnoreKey = "testPathIgnorePatterns" | "modulePathIgnorePatterns";
type JestIgnores = Partial<Record<IgnoreKey, string[]>>;

const MAIN_ROOT = "/some/repo";
const WORKTREE_ROOT = "/some/repo/.claude/worktrees/w";

/** Whether Jest, with its project in `root`, would leave `file` out because of the list `key`. */
function jestLeavesOut(
  config: JestIgnores,
  key: IgnoreKey,
  root: string,
  file: string,
): boolean {
  // Jest puts the project folder in place of <rootDir> and reads each entry as a regular expression.
  return (config[key] ?? []).some((pattern) =>
    new RegExp(pattern.replaceAll("<rootDir>", root)).test(`${root}/${file}`),
  );
}

describe.each(["jest.config.js", "jest.stryker.config.js"])("%s", (name) => {
  const config = jest.requireActual<JestIgnores>(`../../${name}`);

  describe.each([MAIN_ROOT, WORKTREE_ROOT])(
    "with the project in %s",
    (root) => {
      it.each<[IgnoreKey, string]>([
        ["testPathIgnorePatterns", `${COPY}/tests/a.test.ts`],
        ["testPathIgnorePatterns", `${COPY}/src/domain/a.test.ts`],
        ["modulePathIgnorePatterns", `${COPY}/tests/a.test.ts`],
        ["modulePathIgnorePatterns", `${COPY}/package.json`],
      ])("%s leaves out %s", (key, file) => {
        expect(jestLeavesOut(config, key, root, file)).toBe(true);
      });

      it.each([
        "tests/a.test.ts",
        "src/domain/a.test.ts",
        "src/app/index.tsx",
        "package.json",
      ])("keeps the project's own %s", (file) => {
        expect(
          jestLeavesOut(config, "testPathIgnorePatterns", root, file),
        ).toBe(false);
        expect(
          jestLeavesOut(config, "modulePathIgnorePatterns", root, file),
        ).toBe(false);
      });
    },
  );
});

describe("stryker.config.json", () => {
  const config = JSON.parse(
    readFileSync(resolve(ROOT, "stryker.config.json"), "utf8"),
  ) as { ignorePatterns?: string[] };

  it("does not copy the worktrees at the root into the sandbox", () => {
    expect(config.ignorePatterns).toContain("/.claude/worktrees");
  });
});

describe("eslint.config.js", () => {
  let eslint: ESLint;

  // Jest runs tests in a VM that forbids the dynamic import ESLint uses to load a config file, so the
  // project config is required here and handed over as an object.
  beforeAll(() => {
    eslint = new ESLint({
      cwd: ROOT,
      overrideConfigFile: true,
      overrideConfig: jest.requireActual<
        NonNullable<ESLint.Options["overrideConfig"]>
      >("../../eslint.config.js"),
    });
  });

  it.each([
    `${COPY}/src/domain/a.ts`,
    `${COPY}/tests/a.test.ts`,
    `${COPY}/eslint.config.js`,
  ])("leaves out %s", async (file) => {
    expect(await eslint.isPathIgnored(resolve(ROOT, file))).toBe(true);
  });

  it.each(["src/domain/a.ts", "tests/a.test.ts", "eslint.config.js"])(
    "still checks %s",
    async (file) => {
      expect(await eslint.isPathIgnored(resolve(ROOT, file))).toBe(false);
    },
  );
});

/** What Prettier's command line, with its default ignore files, says of `file`. */
function prettierFileInfo(file: string): {
  ignored: boolean;
  inferredParser: string | null;
} {
  // A child process, because Jest's VM forbids the dynamic import of Prettier's Node API.
  const result = spawnSync(
    process.execPath,
    ["node_modules/prettier/bin/prettier.cjs", "--file-info", file],
    { cwd: ROOT, encoding: "utf8" },
  );
  if (result.status !== 0) throw new Error(result.stderr);
  return JSON.parse(result.stdout) as ReturnType<typeof prettierFileInfo>;
}

describe(".prettierignore", () => {
  it.each([`${COPY}/src/domain/a.ts`, `${COPY}/README.md`])(
    "leaves out %s",
    (file) => {
      expect(prettierFileInfo(file).ignored).toBe(true);
    },
  );

  it.each([
    ".claude/agents/reviewer.md",
    ".claude/settings.json",
    "src/domain/a.ts",
  ])("still checks %s", (file) => {
    const info = prettierFileInfo(file);
    expect(info.ignored).toBe(false);
    expect(info.inferredParser).not.toBeNull();
  });
});
