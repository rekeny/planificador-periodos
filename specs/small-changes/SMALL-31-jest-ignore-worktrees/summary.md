# Summary · SMALL-31 · The checks leave out the git worktrees under `.claude/`

- **Date:** 2026-12-21
- **Branch:** `fix/jest-ignore-worktrees`
- **Approved by:** Fernando, 2026-12-21; the guard of the amendment, the same day

## What was done

Jest, ESLint, Prettier and Stryker no longer pick up the copies of the project in `.claude/worktrees/`. Before, `npm test` and `npm run verify` in the main checkout also ran the tests of other sessions' branches, and could fail for code that was not there. `npm run verify` also fails now if git tracks a file under that folder. The app does not change.

## How

- `jest.config.js`: `"<rootDir>/.claude/worktrees/"` in `testPathIgnorePatterns` and in `modulePathIgnorePatterns`. `jest.stryker.config.js` inherits both.
- `stryker.config.json`: `"/.claude/worktrees"` in `ignorePatterns`.
- `eslint.config.js` and `.prettierignore`: `.claude/worktrees/` ignored.
- `tests/scripts/worktrees-ignored.test.ts` (new): 44 cases, for what is left out and for what must still be checked. 22 of them failed before the change.
- `scripts/verify.sh` (amendment): a step after "Focused or skipped tests" stops when `git ls-files .claude/worktrees` prints anything.
- `tests/scripts/verify-tracked-worktrees.test.ts` (new): 9 cases that run that step in temporary repositories. 5 of them failed before the step existed.

## Why

- **Only `.claude/worktrees/`, not all of `.claude/`:** the agents and `settings.json` are tracked, and Prettier keeps checking them.
- **`<rootDir>`:** a worktree's own path contains `.claude/worktrees/`. Anchored to the project root, the pattern leaves out only the copies nested inside it.
- **Two Jest lists:** `testPathIgnorePatterns` stops the copies' tests from running. `modulePathIgnorePatterns` stops Jest from indexing them, which ends the name collision between their `package.json` files.
- **`tsc`, traceability and focused tests:** not changed, they never read that folder.
- **The guard:** leaving the folder out would also leave out a file committed there, in CI too (SEC-SMALL31-1). The step closes that. It assigns the list to a variable first, so the script also stops if `git` fails.

## Verification

- Before the amendment, on `fda033d`: `FORCE_MUTATION=1 STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify` green, 5420 tests, mutation score 94.98.
- With the guard, on `df817db`: `npm run verify` green, 5429 tests (details in `review.md`).
- With a copy of the project in `.claude/worktrees/probe/`: no tool picks up its files (table in `review.md`).
- Codex review: no findings in the first round. The second, on the guard, found no problem in the code and two documents not yet updated (F-1, F-2), both fixed.
- Security audit: nothing blocking or important. Its one minor finding, SEC-SMALL31-1, is closed by the guard, and the second audit found nothing new.
- One earlier plain `npm run verify` stopped at the tests step, with about 450 MB of disk free and no output from Jest. A full disk is the likely cause; the later runs passed.

## To learn

- **`<rootDir>`:** Jest replaces it with the folder of the project before reading the entry as a regular expression: `modulePathIgnorePatterns: ["<rootDir>/.claude/worktrees/"]`.
- **Each tool has its own syntax:** in Stryker, `"/.claude/worktrees"` starts at the project root; in ESLint, `".claude/worktrees/"` is relative to the folder of `eslint.config.js`.
- **Testing configuration by behaviour:** the new test asks each tool whether it ignores a path, for example `await eslint.isPathIgnored(path)`, instead of comparing the text of the configuration.

## To check it

After merging, in the main checkout, on a branch that has the change and with at least one worktree present, this prints `0`:

```bash
npx jest --listTests | grep -c "/.claude/worktrees/"
```

Run from inside a worktree it prints every test of that worktree, which is correct. Nothing to test on a device.

## Pending

- A branch gets the fix when it merges `main` in.
- Metro (the app bundler) still sees `.claude/worktrees/`. It only bundles what the app imports and no failure was observed.
