# Review · SMALL-29 · Route types in `verify.sh`

## Codex review

Source: `codex-review.md` in this folder (commit `dd77f2c` before the rebase, `git diff main...HEAD`). Findings copied as Codex wrote them, ranked by severity. The reviewer does not fix code; the status of each finding was updated by the orchestrator after the fix.

1. **F-1 · BLOCKING · Fixed.** Verification fails after route types are generated.
   `scripts/verify.sh:44` enables stricter checking, but `tests/app/not-found.test.tsx:92` still passes an unknown route to `router.push`. Compiling with route declarations generated in memory reproduced TS2345 at that line.
   Fix (Codex): merge SMALL-28, incorporate it into this branch, and rerun full verification before merging SMALL-29.
   Resolution: PR 60 (SMALL-28) was merged into `main` (`02cdc8e`) and this branch was rebased on it; the full verification below ran on that result.

2. **F-2 · IMPORTANT · Fixed.** Verification and completion records are missing.
   `form.md:47` requires regression tests, an invalid-link check and full verification. SMALL-29 contains neither `review.md` with results nor `summary.md`. The security report still describes SEC-1 as open although HEAD disables telemetry.
   Fix (Codex): record verification output for the corrected commit, add the summary before closure, and update the security finding statuses.
   Resolution: the verification output is in this file, `summary.md` was written and the statuses in `security.md` were updated.

3. **F-3 · IMPORTANT · Fixed.** Tests depend on the caller's telemetry setting.
   `tests/scripts/verify-route-types.test.ts:66` inherits `EXPO_NO_TELEMETRY`, while line 105 expects it unset for `tsc`. Running with a global `EXPO_NO_TELEMETRY=1` causes a false test failure.
   Fix (Codex): delete `baseEnv.EXPO_NO_TELEMETRY` alongside `baseEnv.CI` before spawning the fixture.
   Resolution: commit `F-3`; the test passes with `EXPO_NO_TELEMETRY=1 CI=true` set in the caller.

**MINOR:** no findings.

Codex's review categories: requirements and scope (no RF/E IDs; finding 1 blocks integration), constitution and conventions (no findings), test integrity (no deleted, skipped or weakened tests; finding 3 affects reliability), security (no implementation findings; telemetry disabled), explanations and reports (finding 2), simplicity and efficiency (no findings).

Codex also ran targeted ESLint, Prettier check, `bash -n` and TypeScript without generated route types, all passing. Full verification and Jest were not run.

## Verdict

**Changes required, all fixed.** Codex reviewed `dd77f2c`; the three findings were fixed afterwards (F-3 in its own commit, F-1 and F-2 without code) and the full verification below is green. Codex did not review the fixed commits again: the fix of F-3 is three lines in the test.

## Verification

Run on 2026-12-20 in a clean checkout of commit `4b7b896` (`fix/typed-routes-in-verify` rebased on `main` at `02cdc8e`): `npm ci`, no `.expo/`, no `expo-env.d.ts`, then `npm run verify`.

```text
▶ Route types
▶ Types
▶ Lint
▶ Format
▶ Focused or skipped tests
▶ Tests and coverage
Test Suites: 444 passed, 444 total
Tests:       5374 passed, 5374 total
▶ Traceability
▶ Database schema and migrations
▶ Expo Doctor
▶ Mutation testing (skipped: no domain changes)
▶ Dependencies
▶ Secrets
▶ Static analysis
✔ All checks passed
```

Mutation testing is skipped because the change does not touch `src/domain/`.

## Check by hand: a wrong link fails

In a clean checkout, with `src/probe-wrong-link.ts` holding `router.push("/no-such-route")` (deleted afterwards, never committed), `npm run verify` stopped in "Types":

```text
▶ Route types
Using src/app as the root directory for Expo Router.
Generating: tsconfig.json

▶ Types
src/probe-wrong-link.ts(3,15): error TS2345: Argument of type '"/no-such-route"' is not assignable to parameter of type 'RelativePathString | ExternalPathString | "/" | ...
```

The same file passes `tsc` when the route types are not generated, which is what CI did before.
