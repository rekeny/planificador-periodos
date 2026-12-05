# Summary · SMALL-22 Exception for the glob advisory GHSA-c6wh-w8c3-cv3g

- **Date:** 2026-12-05
- **Branch:** `fix/dependency-advisories-3`
- **Form:** [form.md](form.md), approved by Fernando on 2026-12-05, with the corrected reason of SEC-S22-1 approved the same day

## What was done and what changes for the user

Nothing changes for the coach: the app is the same. A new security advisory for `glob` (GHSA-c6wh-w8c3-cv3g, Medium, published 2026-12-04) made the Dependencies step of `scripts/verify.sh` fail on `main` and on every branch. `osv-scanner.toml` now has an exception for it, valid until 2027-03-05, so the verification and the GitHub Actions check are green again.

## How: files touched and new pieces

- `osv-scanner.toml`: one new `[[IgnoredVulns]]` entry with `id`, `effectiveUntil = 2027-03-05T00:00:00Z` (90 days) and the `reason`, which names who asks for each glob version, why it cannot be fixed, why the risk is low and Fernando's approval.
- `specs/small-changes/SMALL-22-dependency-advisories-3/`: the form, `review.md` (Security audit, verification, Codex review), `codex-review.md` and this summary.
- No code, `package.json` or `package-lock.json` change.

## Why: decisions along the way

- **An exception, not an update.** The only fix is glob 14. Jest asks for `^13.0.6` and `test-exclude` for `^10.4.1` and `^7.1.4`; even their latest releases do not accept 14, so updating within the same Expo SDK cannot fix it. This is the same situation as the glob exceptions approved on 2026-11-10 and 2026-12-01.
- **A separate small change.** It was found by T022 of spec 002 (branch `002-light-red-without-border`), whose commit waits for a green verification. Fernando chose to keep it apart, so the change of colour and the security decision each have their own PR.
- **The reason was corrected (SEC-S22-1).** The first wording said `jest-expo` and Expo CLI use glob. The Security audit showed that glob 10.5.0 and 7.2.3 are asked for only by `test-exclude` (Jest's coverage tool), and that no Expo or Metro package uses glob. The new text was approved by Fernando before the commit.
- **Release bundle.** The Security role exported the iOS and Android bundles outside the repository and found no glob, test-exclude, Jest or minimatch source in them.
- **The worktree.** The work was done in a separate git worktree, so the uncommitted T022 work stayed untouched on its own branch.
- **Codex review:** no findings.

## To learn, with the real code

- **Transitive dependency.** We never install glob ourselves: `package-lock.json` shows it under `@jest/reporters`, `jest-config`, `jest-runtime` and several `test-exclude` folders. npm installs one copy per version range that is asked for, which is why there are three versions.
- **Semver major version.** glob 14 can break the API that glob 10 or 13 offered, so npm never installs it for a package that asks for `^13`. Only the package that asks for it can move to 14.
- **How an exception works.** `osv-scanner` reads `osv-scanner.toml` and silences the advisory until `effectiveUntil`. `scripts/check-npm-audit.mjs` checks that every entry has one full datetime at most 90 days away, so an exception can never be forgotten for ever.

## To check it

```bash
npm run verify
```

The Dependencies step prints «No issues found». Nothing to test on a device.

## Risks and pending

- The exception expires on 2027-03-05. Then check whether Jest and `test-exclude` accept glob 14; if not, the decision is taken again.
- The bypass needs a root path with braces; the developer's and CI's paths have none.
