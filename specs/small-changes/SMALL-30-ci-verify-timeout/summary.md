# Summary · SMALL-30 · Give the CI verification 60 minutes

## What was done and what changes for the user

The `verify` job of GitHub Actions can now run for 60 minutes instead of 40. It was being cancelled while mutation testing was still running, on pull requests and on `main`. The app does not change.

## How: files and new pieces

- `.github/workflows/verify.yml`: `timeout-minutes: 60`, with a comment saying why.
- `tests/scripts/verify-workflow-timeout.test.ts`: new test. It reads the workflow as text and expects a single `timeout-minutes` of at least 60.

## Why: decisions made

- **A longer limit and nothing else.** The slowest run, projected to the end, takes about 45 minutes, so 60 leaves about 15 of margin. No check, threshold or test changed.
- **Not more Stryker processes:** the runner has 4 cores and already runs 4. Slower mutants can time out, and a timed-out mutant counts as detected.
- **Not a looser cache key:** it would reuse mutant results that are no longer true.
- **Not two parallel jobs:** it changes how `verify.sh` works and what the protection of `main` requires. It is the next step if 60 minutes is not enough.

## To learn

`timeout-minutes` cancels a job that runs longer than that. A step with `if: ${{ !cancelled() }}` is then skipped, so the mutation testing cache of a cancelled run is lost:

```yaml
# .github/workflows/verify.yml
timeout-minutes: 60
# ...
- name: Save the mutation testing cache
  if: ${{ !cancelled() }}
```

## To check it

Nothing to test on a device. The pull request of this change does not run mutation testing, so its green check does not prove the new limit. After the merge, look at the `verify` run on `main`:

```bash
gh run list --workflow verify.yml --branch main --limit 3
```

It must finish, not be cancelled. The next run of PR 58 must finish too.

## Pending

- The suite keeps growing. If a run gets close to 55 minutes, split mutation testing into its own job, as a change of its own.
- A push to `main` cancels the previous run of `main` (`cancel-in-progress`), so two merges in less than an hour leave only the last one verified. This change does not touch it.
