# Review · SMALL-28 · `verify.sh` after native builds and the dev server

## Verification

- **Date:** 2026-12-20 (run finished 07:54 CET)
- **Commit:** `3ed5139d33d37cc48d0daec92cc4cb0019e2fdce` (branch `fix/verify-after-native-builds`), worktree clean before the run
- **Command:** `FORCE_MUTATION=1 STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify` (runs `scripts/verify.sh`), output saved outside the repository
- **Result:** green. Exit code 0, `All checks passed`, `20/20` Expo Doctor checks, `Final mutation score of 94.98` against a break threshold of 80

### Native folders and generated files present

- `ios/` and `android/`: present in the worktree. Per `form.md`, they are copies of the ones in the main checkout, not a new native build; the main checkout was not read for this run, so the copy itself was not re-checked here. No `prebuild`, `pod install` or Gradle build was run for this verification.
- `ios/` and `android/` held 220 dangling symlinks during the run (their targets are missing from this worktree's `node_modules`), the condition that stopped Stryker with `ENOENT` before the change.
- `.expo/types/router.d.ts`: present. It was generated in the worktree by running the dev server (`npx expo start`) before the change, not copied.
- `node_modules/`: present in the worktree.

### Steps

| Step                           | Result                                                                                                                                  |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| Types                          | passed (no output)                                                                                                                      |
| Lint                           | passed (no output)                                                                                                                      |
| Format                         | passed: "All matched files use Prettier code style!"                                                                                    |
| Focused or skipped tests       | passed                                                                                                                                  |
| Tests and coverage             | passed: 443 of 443 suites, 5368 of 5368 tests, 231.6 s. Coverage: statements 98.91 %, branches 95.9 %, functions 98.84 %, lines 99.16 % |
| Traceability                   | passed: "Traceability OK (4 specs checked)"                                                                                             |
| Database schema and migrations | passed: "Everything's fine"                                                                                                             |
| Expo Doctor                    | passed: 20/20 checks                                                                                                                    |
| Mutation testing               | passed: 840 mutants, 26 files, 5 min 54 s. Final score 94.98 (threshold 80)                                                             |
| Dependencies (audit)           | passed: "No issues found" (14 advisories filtered by the approved list)                                                                 |
| Secrets (gitleaks)             | passed: 474 commits scanned, no leaks found                                                                                             |
| Static analysis                | passed: "All checks passed"                                                                                                             |

Mutation detail, from the Stryker table: All files, total 94.98, covered 94.98, killed 488, timeout 23, survived 27, no coverage 0, last column 302 (labelled "# errors" in the table). Killed plus timeout over killed plus timeout plus survived is 511 / 538, which matches the reported score. The 27 survived mutants are listed in the log, as Stryker reports them; the score is above the threshold, so they do not block.

### Errors

None. No Jest test failed, and none timed out. The 23 Stryker "timeout" mutants are mutant timeouts counted as killed by the score, not test failures. No timeouts were changed.

### Not run here

- The types check without `.expo/types/router.d.ts`, as in CI, is not part of this run. The Implementer ran it on the same code: `npx tsc --noEmit` exit 0 with and without the file (1 error, TS2345 at line 92 of `not-found.test.tsx`, before the change with the file present).
- Maestro flows: not part of phase 7 (the change does not touch `e2e/`).

## Security

- **Date:** 2026-12-20
- **Audited:** `git diff origin/main...HEAD` up to commit `41f74a1` (`stryker.config.json`, `tests/app/not-found.test.tsx`, `tests/scripts/stryker-config.test.ts` and the records of this folder)
- **Result:** no findings (blocking, important or minor).

### What was checked

- **Leaving `ios/` and `android/` out of the Stryker sandbox hides nothing a check covered.**
  - The sandbox is used only by mutation testing. It mutates `src/domain/` and runs only `src/domain/**/*.test.ts` (`jest.stryker.config.js`). Those tests import `src/domain/`, files of `tests/support/` and `fast-check`, none of them from the native folders.
  - The TypeScript checker of Stryker loses nothing: the native folders hold no `.ts` or `.tsx` file.
  - The other steps of `verify.sh` do not use the sandbox. Semgrep scans `src` and `scripts`; gitleaks scans the git history, where no file under `ios/` or `android/` has ever been added. The plugin tests build their own project for prebuild, and the audit of the generated manifest and `AppDelegate.swift` reads the checkout.
  - In the installed Stryker (`project-reader.js`), `/ios` and `/android` match only at the root, so a folder with either name deeper in the tree is still copied. No such folder exists today outside `node_modules`, which Stryker always leaves out.
- **Type assertion in the test:** `as Href` is in test code only and changes nothing at run time. The address is the same constant as the initial URL and the assertions are unchanged. No route or link handling in `src/` changed.
- **Configuration and dependencies:** no change in `package.json`, `package-lock.json`, `app.json`, `app.config.js`, `eas.json`, `plugins/`, `scripts/`, `.github/`, `osv-scanner.toml` or `src/`, so there is no new dependency, permission, network call, data access or workflow change.
- **Scans run for this audit:** `npm audit --omit=dev` through `scripts/check-npm-audit.mjs` (no unapproved high or critical advisory), `osv-scanner` on `package-lock.json` (no issues, 14 advisories filtered by the approved exceptions) and `gitleaks git` on the commits of the branch (3 commits, no leaks). Semgrep was not run again: `src` and `scripts` did not change, and it passed in "Verification".

## Code review (Codex)

- **Date:** 2026-12-20
- **Command:** `scripts/review.sh specs/small-changes/SMALL-28-verify-after-native-builds origin/main`, output in `codex-review.md` of this folder
- **Commit reviewed:** `045e05b` (branch `fix/verify-after-native-builds` against `origin/main`)
- **Verdict:** no findings. No BLOCKING, IMPORTANT or MINOR findings.

| Severity | Finding | Status |
| -------- | ------- | ------ |
| —        | None    | —      |

Codex checked requirements and scope, constitution and architecture, tests (none deleted, skipped or weakened), security, the explanations in `summary.md` and simplicity. Its validation limitation: Jest could not run inside its read-only sandbox, so it did not rerun verification and relied on the recorded result (5368 passing tests, mutation score 94.98).
