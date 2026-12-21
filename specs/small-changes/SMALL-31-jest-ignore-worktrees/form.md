# Small change form · SMALL-31 · The checks leave out the git worktrees under `.claude/`

- **Date:** 2026-12-21
- **Branch:** `fix/jest-ignore-worktrees`
- **Approved by:** Fernando, 2026-12-21 (chat: «I approve it»)

## What

Run from the main checkout, the checks no longer pick up the copies of the project that other Claude sessions keep in `.claude/worktrees/<name>/`. Jest, ESLint, Prettier and Stryker leave that folder out. Run from inside a worktree, they still check that worktree's own files.

## Why

Reproduced on `main` (`c2a03ee`) with a copy of the project placed in `.claude/worktrees/probe/`, with a bad file and a dangling symlink in it:

| Check                                     | Today                                                                 |
| ----------------------------------------- | --------------------------------------------------------------------- |
| Jest (`--listTests`)                      | 890 test files, 445 of them from the copy, and a haste name collision |
| ESLint                                    | 2 errors, from files of the copy                                      |
| Prettier                                  | 4 files of the copy reported                                          |
| Stryker (`--dryRunOnly`)                  | Stops with `ENOENT ... copyfile` on the dangling symlink              |
| `tsc`                                     | Not affected: `**/*.ts` does not enter folders that start with `.`    |
| Traceability and focused or skipped tests | Not affected: they only read `src/`, `tests/`, `e2e/` and `specs/`    |

So `npm test` and `scripts/verify.sh` run stale copies of other branches and can fail for code that is not in the checkout. CI never has worktrees, so it stays green.

## How

The folder left out is `.claude/worktrees/`, anchored to the project root in every tool:

- `jest.config.js`: add `"<rootDir>/.claude/worktrees/"` to `testPathIgnorePatterns`, so those tests do not run, and to `modulePathIgnorePatterns`, so Jest does not index the copies (the two `package.json` with the same name collide). `jest.stryker.config.js` inherits both lists, so it does not change.
- `stryker.config.json`: add `"/.claude/worktrees"` to `ignorePatterns`.
- `eslint.config.js`: add `".claude/worktrees/"` to `ignores`.
- `.prettierignore`: add `.claude/worktrees/`.
- `tests/scripts/worktrees-ignored.test.ts`: new test, see "Tests".

Discarded:

- **Leaving out the whole `.claude/`:** `.claude/agents/` and `.claude/settings.json` are tracked, and Prettier checks them today. Leaving them out would weaken that check. Only the worktrees are copies.
- **A pattern without `<rootDir>`, such as `"/.claude/worktrees/"` in Jest:** inside a worktree every path contains it, so Jest would find no tests there.
- **Creating the worktrees outside the repository:** it depends on each person's tool settings and fixes nothing for the worktrees that exist.

## Why it is small

It changes no specified behaviour and does not touch `src/`. No dependency changes. It touches the configuration of the checks and adds one test. No check or threshold is weakened: every file of the checkout is still checked.

## Tests

- **New:** `tests/scripts/worktrees-ignored.test.ts`. It checks that each of the four tools leaves out a file under `.claude/worktrees/`, that Jest still finds the tests of a project whose own root is a worktree, and that `.claude/agents/` is still checked. It fails before the change and passes after. It carries no RF or E ID, like the other tooling tests.
- **Reproduction:** the steps of "Why", repeated after the change, with the copy removed afterwards.
- **Full run:** `FORCE_MUTATION=1 STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify`. The change touches the Jest configuration that Stryker uses, so every mutant is run again. `FORCE_MUTATION=1` is needed because this branch does not change `src/domain/`, so `verify.sh` would otherwise skip mutation testing.

## To learn

- **`<rootDir>`:** Jest replaces it with the folder of the project, so a pattern matches only from that folder downwards.
- **Ignore patterns:** each tool has its own list and its own syntax. In Stryker a leading `/` means "at the project root", while Jest reads each entry as a regular expression.
- **Git worktree:** a second working folder of the same repository, on another branch. It is a full copy of the files.

## To check it

- On your Mac, from the main checkout, after merging and pulling, with at least one worktree under `.claude/worktrees/`: `npx jest --listTests | grep -c "/.claude/"` prints `0`, and `npm test` runs only the tests of `main`. Nothing to test on a device: the app does not change.

## Pending

- The worktrees that already exist, and their branches, do not get the fix until they merge `main` in. It only matters when the checks run from inside them on copies nested in them.
- Metro (the app bundler) also sees `.claude/worktrees/`. It only bundles what the app imports, and no failure was observed, so it is not changed here.

## Amendment · the guard of SEC-SMALL31-1

- **Date:** 2026-12-21
- **Approved by:** Fernando, 2026-12-21 (chat: «Add the guard»)

**What:** `scripts/verify.sh` fails when git tracks any file under `.claude/worktrees/`.

**Why:** the security audit found that a file committed there would escape Jest, ESLint and Prettier, also in CI (SEC-SMALL31-1 in `review.md`).

**How:** a new step after "Focused or skipped tests" runs `git ls-files .claude/worktrees`, and stops with the list of files when it prints anything. It touches `scripts/verify.sh` and adds `tests/scripts/verify-tracked-worktrees.test.ts`, which cuts the step out of the script and runs it in a temporary repository, as the other tests of `verify.sh` do. It fails before the change.

**Checks:** `npm run verify`, the Codex review and the security audit again. The full mutation run of "Tests" is not repeated: the amendment touches no file that Stryker uses.
