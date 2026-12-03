# Small change form · Instructions review

- **Date:** 2026-12-03
- **Branch:** `docs/instructions-review`
- **Approved by:** Fernando, 2026-12-03 (chat, «Apruebo»)

## What

The rules, roles, templates and documents of the repository are brought in line with each other and with how the work has really been done since phase 0. Seventeen points, each one reviewed and confirmed by Fernando in the chat on 2026-12-03, are applied in one change. The wording of the constitution and the architecture changes through ADR-007. No behaviour of the app changes and no code in `src/` is touched.

## Why

A review of every instruction file found contradictions between them (the branch rule against ADR-004, the Expo section against the build rules), rules that the practice outgrew (where a small change lives, commit formats, the steps of a small change), documents that went stale after spec 001 (README, "How it runs", conventions, commands) and instructions nobody could follow (the Verifier running Maestro, the Codex plugin). Agents follow the written rules to the letter, so each gap either makes them do the wrong thing or makes them guess.

## How

The seventeen points, by file:

| #   | Point                                                     | Files                                                                                               |
| --- | --------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| 1   | Branches: deliveries `-spec` and `-dN`, `docs/…` branches | `AGENTS.md`, `.agents/templates/small-change.md`                                                    |
| 2   | Following a PR, the same for every tool                   | `AGENTS.md` (`CLAUDE.md` keeps the Claude Code detail)                                              |
| 3   | Expo section rewritten for this project                   | `AGENTS.md`                                                                                         |
| 4   | Where a small change lives; a closed spec stays closed    | `AGENTS.md`                                                                                         |
| 5   | Commit formats                                            | `AGENTS.md` (section "Branches, commits and PRs" and rule 14)                                       |
| 6   | Level of an Expo SDK update                               | `docs/decisions/ADR-001-stack.md` (dated clarification), `AGENTS.md` (examples of the levels table) |
| 7   | Steps and deliverables of a small change                  | `AGENTS.md`, `.agents/templates/small-change.md`                                                    |
| 8   | README brought up to date                                 | `README.md`                                                                                         |
| 9   | Why Expo Go is not used; native generation                | `docs/architecture.md`, "How it runs"                                                               |
| 10  | Where each ESLint limit applies; Prettier ignore file     | `docs/architecture.md`, "Conventions"                                                               |
| 11  | Section names in English in ESLint comments               | `eslint.config.js` (comments only)                                                                  |
| 12  | Maestro moves to phase 9, run by the orchestrator         | `.agents/roles/verifier.md`, `AGENTS.md`, `.agents/templates/review.md`, new `e2e/README.md`        |
| 13  | The Codex plugin line is removed                          | `AGENTS.md`                                                                                         |
| 14  | Deliveries in parts as a general option                   | `AGENTS.md`, `.agents/roles/planner.md`                                                             |
| 15  | Principle 5 names the iOS backups too                     | `docs/constitution.md` (principle and change log)                                                   |
| 16  | Missing commands                                          | `AGENTS.md`, "Commands"                                                                             |
| 17  | PR template fit for small changes and deliveries          | `.github/pull_request_template.md`                                                                  |

Also:

- **ADR-007 · Instructions review** (`docs/decisions/ADR-007-instructions-review.md`) records the changes to the constitution (15), the architecture (9 and 10) and the removal of the Codex plugin (13). ADR-001 gets a dated clarification instead of a rewrite (6); ADR-002 and ADR-004 are not changed, because they record what was decided at the time.
- **This folder** is the first one in `specs/small-changes/` (point 4). It holds this form, `review.md`, `codex-review.md` and `summary.md`.
- **`e2e/README.md`** takes the Maestro steps that today live only in `specs/001-planificador-v1/summary.md` ("How to run Maestro (T061)"). That summary is not changed.
- The ~30 small change forms already in `specs/001-planificador-v1/` stay where they are, and spec 001 stays "Closed".

The exact texts are the ones confirmed in the chat, point by point.

## Why it is small

It changes no behaviour of the app and touches nothing in `src/`. It changes documentation, templates, roles, the PR template and three comments of `eslint.config.js`. The constitution and the architecture change only in wording, not in any decision, and that goes through ADR-007, as rule 11 asks. Security audits it because it touches `.github/` and `eslint.config.js`.

## Tests

No test fails before and passes after: no code or behaviour changes. The checks are:

- `scripts/verify.sh` green: Prettier formats the Markdown, ESLint still accepts `eslint.config.js`, and `scripts/check-traceability.mjs` still passes with `specs/small-changes/`, a folder without `spec.md` or `tasks.md`.
- `scripts/review.sh specs/small-changes/SMALL-19-instructions-review`: Codex checks that the new texts do not contradict each other or the rest of the repository.

## To learn

- **How rules for agents are layered:** `AGENTS.md` for every tool, `CLAUDE.md` only for Claude Code, roles in `.agents/roles/`, and ADRs for what cannot change without a decision.
- **Expo config plugins and Continuous Native Generation:** why `app.config.js` and `plugins/` make Expo Go unusable for this app.
- **How ESLint flat config applies rules by file pattern,** and why `eslint-config-prettier` goes last.

## To check it

- Read the diff of the PR: each of the seventeen points with the text confirmed in the chat.
- `npm run verify` green on the branch and in the CI of the PR.
- Open `README.md`, `AGENTS.md` and `e2e/README.md` on GitHub and check that they read well.

## Pending

- `scripts/review.sh` tells Codex to check "every requirement (RF) and example (E) of the spec". A small change folder has none, so Codex reads `form.md` instead, as it did when the forms lived in spec 001. Not changed here; it can be adjusted if a Codex review of a small change goes wrong.
- Six of the nine exceptions of `osv-scanner.toml` expire on 2027-02-08. Not part of this change; to review in mid-January.
