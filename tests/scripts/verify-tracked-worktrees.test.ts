/// <reference types="node" />
// Tests of the guard of scripts/verify.sh against files tracked under .claude/worktrees/ (SMALL-31,
// amendment of SEC-SMALL31-1). Jest, ESLint and Prettier leave that folder out, so a committed file
// there would escape them, also in CI. The whole of verify.sh is never run: what stands between the
// step "Focused or skipped tests" and the step "Tests and coverage" is cut out of its text and run
// in a temporary git repository, after the header of verify.sh.
// Test names carry no RF or E IDs.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  VERIFY,
  createFolder,
  removeFolders,
  summarise,
  type Files,
} from "./focused-tests-fixtures";

afterEach(removeFolders);

const VERIFY_TEXT = readFileSync(VERIFY, "utf8");
const FOCUSED_START = VERIFY_TEXT.indexOf('step "Focused or skipped tests"');
const GUARD_START = VERIFY_TEXT.indexOf('step "', FOCUSED_START + 1);
const TESTS_START = VERIFY_TEXT.indexOf('step "Tests and coverage"');
// Without these two marks the cut below could take in steps that must never run here.
if (FOCUSED_START < 0 || TESTS_START < 0) {
  throw new Error("verify.sh no longer has the steps that surround the guard");
}
// Empty while the guard is missing: the next step is then "Tests and coverage" itself.
const GUARD = VERIFY_TEXT.slice(GUARD_START, TESTS_START);
const HEADER = VERIFY_TEXT.slice(
  0,
  VERIFY_TEXT.indexOf("require_tool gitleaks"),
);
const END_MARK = "REACHED_END_OF_THE_STEP";

/**
 * An environment for git that reads nothing of the user's: no config and no global ignore file, and
 * none of the GIT_ variables, which inside a hook would point the commands at this repository.
 */
function isolatedEnv(): NodeJS.ProcessEnv {
  const home = createFolder();
  const env: NodeJS.ProcessEnv = { ...process.env };
  for (const name of Object.keys(env)) {
    if (name.startsWith("GIT_")) delete env[name];
  }
  return {
    ...env,
    HOME: home,
    XDG_CONFIG_HOME: home,
    GIT_CONFIG_GLOBAL: "/dev/null",
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_AUTHOR_NAME: "Test",
    GIT_AUTHOR_EMAIL: "test@example.invalid",
    GIT_COMMITTER_NAME: "Test",
    GIT_COMMITTER_EMAIL: "test@example.invalid",
  };
}

/** A temporary git repository holding `files`, none of them tracked yet. */
function createRepository(files: Files) {
  const root = createFolder({
    ...files,
    "scripts/verify.sh": `${HEADER}\n${GUARD}\necho ${END_MARK}\n`,
  });
  const env = isolatedEnv();

  function git(folder: string, ...args: string[]): string {
    const cwd = join(root, folder);
    const result = spawnSync("git", args, { cwd, env, encoding: "utf8" });
    if (result.status !== 0) {
      throw new Error(`git ${args.join(" ")} failed: ${result.stderr}`);
    }
    return result.stdout;
  }

  function stage(...paths: string[]): void {
    git(".", "add", "--", ...paths);
  }

  function commit(...paths: string[]): void {
    stage(...paths);
    git(".", "commit", "-q", "-m", "fixture");
  }

  /** Makes `folder` a repository of its own, with one commit. */
  function nest(folder: string): void {
    git(folder, "init", "-q", "-b", "main");
    git(folder, "add", "--all");
    git(folder, "commit", "-q", "-m", "nested");
  }

  function runGuard() {
    return summarise(
      spawnSync("bash", ["scripts/verify.sh"], {
        cwd: root,
        env,
        encoding: "utf8",
      }),
    );
  }

  git(".", "init", "-q", "-b", "main");
  return { git, stage, commit, nest, runGuard };
}

function expectPass(result: ReturnType<typeof summarise>): void {
  expect(result.stderr).toBe("");
  expect(result.status).toBe(0);
  expect(result.stdout).toContain(END_MARK);
}

function expectStop(
  result: ReturnType<typeof summarise>,
  ...paths: string[]
): void {
  expect(result.status).not.toBe(0);
  for (const path of paths) expect(result.output).toContain(path);
  expect(result.output).not.toContain(END_MARK);
}

describe("verify.sh and the files tracked under .claude/worktrees/", () => {
  it("has a step for them between the focused tests and the tests", () => {
    expect(GUARD).toContain(".claude/worktrees");
  });

  describe("happy path", () => {
    it("passes when nothing under .claude/worktrees/ is tracked", () => {
      const repository = createRepository({ "src/a.ts": "" });
      repository.commit("src/a.ts");

      expectPass(repository.runGuard());
    });

    it("passes with untracked files and another copy of the project there", () => {
      const repository = createRepository({
        "src/a.ts": "",
        ".claude/worktrees/a note.md": "",
        ".claude/worktrees/other copy/src/a.ts": "",
      });
      repository.nest(".claude/worktrees/other copy");
      repository.commit("src/a.ts");

      expectPass(repository.runGuard());
    });

    it("passes with tracked files elsewhere under .claude/", () => {
      const repository = createRepository({
        ".claude/settings.json": "{}\n",
        ".claude/agents/test designer.md": "",
      });
      repository.commit(".claude");

      expectPass(repository.runGuard());
    });
  });

  describe("boundaries", () => {
    // The other checks only leave out the folder at the root, so these files are still checked.
    it("passes with tracked files whose path only looks like that folder", () => {
      const repository = createRepository({
        ".claude/worktrees-notes.md": "",
        ".claude/agents/worktrees/a.md": "",
        "docs/.claude/worktrees/a.md": "",
      });
      repository.commit(".claude", "docs");

      expectPass(repository.runGuard());
    });
  });

  describe("outside the rules", () => {
    it("fails and names a committed file there", () => {
      const path = ".claude/worktrees/probe/bad.test.ts";
      const repository = createRepository({ [path]: "" });
      repository.commit(path);

      expectStop(repository.runGuard(), path);
    });

    it("names every tracked file, also with spaces in the names", () => {
      const paths = [
        ".claude/worktrees/a note.md",
        ".claude/worktrees/other copy/src/a bad file.ts",
      ];
      const repository = createRepository(
        Object.fromEntries(paths.map((path) => [path, ""])),
      );
      repository.commit(...paths);

      expectStop(repository.runGuard(), ...paths);
    });

    it("fails for a file that is staged and not yet committed", () => {
      const path = ".claude/worktrees/staged file.ts";
      const repository = createRepository({ [path]: "", "src/a.ts": "" });
      repository.commit("src/a.ts");
      repository.stage(path);

      expectStop(repository.runGuard(), path);
    });

    it("fails and names a nested repository recorded as a gitlink", () => {
      const path = ".claude/worktrees/other copy";
      const repository = createRepository({ [`${path}/src/a.ts`]: "" });
      repository.nest(path);
      repository.commit(path);

      expect(repository.git(".", "ls-files", "--stage")).toMatch(/^160000 /);
      expectStop(repository.runGuard(), path);
    });
  });
});
