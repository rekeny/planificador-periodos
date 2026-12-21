# Small change form · SMALL-30 · Give the CI verification 60 minutes

- **Date:** 2026-12-21
- **Branch:** `fix/ci-verify-timeout`
- **Approved by:** Fernando, 2026-12-21 (chat: «Yes, approve»)

## What

The `verify` job in `.github/workflows/verify.yml` goes from `timeout-minutes: 40` to `timeout-minutes: 60`. No check, threshold or test changes.

## Why

The job is being cancelled by the timeout while mutation testing is still running:

| Run         | Branch and commit | Tests and coverage | Mutation testing when cancelled |
| ----------- | ----------------- | ------------------ | ------------------------------- |
| 50694391291 | PR 58, `75843d5`  | 12.5 min           | 94 % after 26 min, ~1 min left  |
| 50685466200 | `main`, `342a047` | 14 min             | 86 % after 24 min, ~3 min left  |
| 48587848584 | `main`, `1f34415` | 14 min             | 83 % after 23 min, ~4 min left  |

So `main` is affected too: its last push run (`342a047`) did not finish. Projecting the cancelled runs to the end, the slowest complete run is about 45 minutes. The same suite takes from 9 to 14 minutes depending on the runner.

A cancelled run also loses its work: the step that saves the mutation testing cache is skipped.

60 minutes leaves about 15 minutes of margin over the slowest run. The repository is public, so GitHub's standard runners are free; the only cost is that a hung run now takes 20 minutes longer to be stopped.

## How

- `.github/workflows/verify.yml`: `timeout-minutes: 60`, with a comment saying why.
- `tests/scripts/verify-workflow-timeout.test.ts`: new test.

Alternatives discarded:

- **More Stryker processes (`concurrency`).** The runner has 4 cores and Stryker already runs 4 processes (2 TypeScript checkers and 2 test runners). With more, each mutant runs slower and can pass Stryker's time limit, and a mutant that times out counts as detected: the score could go up without better tests.
- **Relying more on the incremental cache.** The recent pull request runs found no cache, because its key includes `tests/support/**` and most tasks of spec 003 change it. A looser key would reuse results that are no longer true. Pushes to `main` always run every mutant (`STRYKER_FORCE=1`).
- **Two parallel jobs (mutation testing apart).** It would bring the wait down to about 30 minutes, but it changes `verify.sh` as the single verification command and the checks that the protection of `main` requires. It is the next step if 60 minutes is not enough, as a change of its own.

## Why it is small

It changes no specified behaviour and does not touch `src/domain/`. It is one line of CI configuration and its test. It is configuration, so the Security role audits it.

## Tests

`tests/scripts/verify-workflow-timeout.test.ts` reads the workflow as text, as `verify-workflow-cache-key.test.ts` does, and expects a single `timeout-minutes` of at least 60. It fails before the change (40) and passes after. It carries no RF or E IDs.

## To learn

In GitHub Actions, `timeout-minutes` cancels a job that runs longer than that (360 minutes when it is not set). A cancelled job skips the steps with `if: ${{ !cancelled() }}`, such as the one that saves the cache.

## To check it

Nothing on a device: the app does not change. The pull request of this change does not run mutation testing (it does not touch `src/domain/`), so its green check does not prove the new limit. The proof is the `verify` run on `main` after the merge, and the next run of PR 58: both run every mutant.

## Pending

Nothing to answer beyond the approval.
