# Summary · SMALL-19 Instructions review

- **Date:** 2026-12-03
- **Branch:** `docs/instructions-review`
- **Form:** [form.md](form.md), approved by Fernando on 2026-12-03

## What was done and what changes for the user

The rules, roles, templates and documents of the repository now agree with each other and with how the work is really done. The seventeen points of the form were applied as confirmed in the chat, and ADR-007 records the ones that touch the constitution and the architecture. Nothing changes for the user of the app: no file in `src/` was touched. What changes is how the next piece of work is done:

- a small change lives in its own folder, `specs/small-changes/SMALL-NN-name/`, and a closed spec stays closed;
- every commit starts with the ID of its work (`T012`, `F-…`, `SEC-…`, `SMALL-NN`, `001`), and branches follow the delivery names of ADR-004;
- Maestro runs in phase 9, by the orchestrator, on a Release build, with its steps in the new `e2e/README.md`;
- the PR template has fields and checkboxes for small changes and deliveries.

## How: files touched and new pieces

- **Rules:** `AGENTS.md` (levels, where a small change lives, phase 9, Maestro, deliveries, rule 14, branches, commits, following a PR, commands, Expo section).
- **Roles and templates:** `.agents/roles/verifier.md`, `.agents/roles/planner.md`, `.agents/templates/small-change.md`, `.agents/templates/review.md`, `.github/pull_request_template.md`.
- **Documents:** `README.md`, `docs/architecture.md` ("How it runs", "Structure", "Conventions"), `docs/constitution.md` (principle 5 and change log), a dated clarification at the end of `docs/decisions/ADR-001-stack.md`.
- **Comments only:** `eslint.config.js`.
- **New:** `docs/decisions/ADR-007-instructions-review.md`, `e2e/README.md`, and this folder, the first one in `specs/small-changes/`.

## Why: decisions along the way

- **One ADR for the six points that need it,** not one per point: they come from one review and were approved together. ADR-001 and ADR-002 are not rewritten, because they record what was decided at the time; ADR-001 gets a dated clarification instead.
- **`docs/architecture.md`, "Structure", lists `specs/small-changes/`.** It was not one of the seventeen points: it follows from point 4, and ADR-007 records it as its fourth decision.
- **The forms already in `specs/001-planificador-v1/` stay there,** and its `summary.md` is not changed, so spec 001 stays closed. `e2e/README.md` takes the Maestro steps from that summary instead of moving them.
- **The table of flows in `e2e/README.md`** comes from the `name` of each flow, not from its file name.
- **Security's minor finding SEC-S19-1 was fixed:** `e2e/README.md` now says that the local Release build is for testing only, because it keeps `android.permission.INTERNET` and the dev-client residue; the release checks of `docs/security.md` run on the EAS production build.
- **Local tools.** The first `scripts/verify.sh` run was red only because the local `osv-scanner` was 2.7.0, which does not read the `effectiveUntil` dates of `osv-scanner.toml`. With Fernando's permission it was upgraded to 2.7.1, the version CI pins, and the next runs were green. `npm ci` and moving a stale, git-ignored `.expo/types/router.d.ts` were also needed locally; neither changes the repository.

## To learn, with the real code

- **Layered instructions for agents.** `CLAUDE.md` holds only `@AGENTS.md` and what is specific to Claude Code. A rule that every tool must follow, such as following the CI of a PR, goes in `AGENTS.md`, and `CLAUDE.md` says only how Claude Code does it (`mcp__ccd_pr__set_monitor`).
- **Config plugins and Continuous Native Generation.** `ios/` and `android/` are generated from `app.json`, `app.config.js` and `plugins/with-backup-exclusion.js`. Expo Go is a fixed app that cannot run that native code, so the app is built with `npm run ios` and `npm run android`.
- **ESLint flat config.** `eslint.config.js` is a list of objects, each with its `files` pattern, and later objects win. That is why the 250-line limit also applies in `tests/`, `scripts/` and `plugins/`, while the other limits apply only in `src/`, and why `eslint-config-prettier` goes last: it switches off the style rules that Prettier handles.

## To check it

- Read the diff of the PR: each point of the table in [form.md](form.md) with its text.
- `npm run verify` on the branch: green locally at commit `755fc8e` (380 suites, 4543 tests, 20/20 Expo Doctor checks, no unapproved advisories, no leaks), and in the CI of the PR.
- Open `README.md`, `AGENTS.md` and `e2e/README.md` on GitHub and check that they read well.
- No Maestro run or device test: no screen or flow changes.

## Review

- **Codex** (commit `3b4366b`): no findings. [codex-review.md](codex-review.md)
- **Security** (commit `3b4366b`): no blocking or important findings; one minor, SEC-S19-1, fixed in `755fc8e`. [review.md](review.md)

## Pending

- `scripts/review.sh` tells Codex to check every RF and E of the spec. A small change folder has none, so Codex reads `form.md`, as it did here without trouble. To adjust only if a review of a small change goes wrong.
- Six of the nine exceptions of `osv-scanner.toml` expire on 2027-02-08. To review in mid-January 2027.
- Anyone running `scripts/verify.sh` locally needs `osv-scanner` 2.7.1 or later.
