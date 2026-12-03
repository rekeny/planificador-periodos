# ADR-007 · Instructions review

- **Status:** Accepted
- **Date:** 2026-12-03
- **Decided by:** Fernando, 2026-12-03 (chat, each point confirmed one by one; form `specs/small-changes/SMALL-19-instructions-review/form.md`)

## Context

After spec 001 and about thirty small changes, a review of every instruction file found contradictions between them, rules the practice had outgrown and documents that had gone stale. Most fixes live in `AGENTS.md`, the roles and the templates, which need no ADR. Some touch the constitution and the architecture, which only change with an approved ADR (constitution, `AGENTS.md` rule 11). None of them changes a decision: they fix the wording so it says what is really done and why.

## Decision

1. **Constitution, principle 5.** "Android automatic backup is disabled" becomes "they are kept out of the system backups of Android and iOS". Since spec 001 the config plugin `plugins/with-backup-exclusion.js` also keeps the database out of iCloud and computer backups (`docs/security.md`), and the principle named only half of it.
2. **Architecture, "How it runs".** Expo Go is not used because `app.config.js` and the config plugin in `plugins/` change the native project, and Expo Go cannot load them. The old reason (Expo Go still on SDK 57 during the move to SDK 58) was temporary. `ios/` and `android/` are generated from `app.json`, `app.config.js` and `plugins/`, not only from `app.json`.
3. **Architecture, "Conventions".** The text says where each ESLint limit applies (250 lines per file also in `tests/`, `scripts/` and `plugins/`; the other limits only in `src/`), that `.prettierignore` only leaves out the generated migrations, and every forbidden comment (`@ts-expect-error` and `@ts-nocheck` too), as `eslint.config.js` already enforces.
4. **Architecture, "Structure".** `specs/small-changes/` is listed, the folder where small changes now live (`AGENTS.md`, "Change levels").
5. **ADR-001.** A dated clarification says that "Expo SDK update" means a new major SDK, a medium-level change in its own folder without `spec.md`; patch and minor updates within the same SDK are small changes. The ADR is not rewritten.
6. **Codex plugin.** The line of `AGENTS.md` about the Codex plugin for Claude Code is removed: it was never installed or used; `scripts/review.sh` is the only way. ADR-002 is not changed, because it records what was decided at the time.

## Discarded alternatives

- **Rewriting ADR-001 and ADR-002:** they record what was decided and why at the time; a later clarification keeps that history.
- **One ADR per point:** six ADRs for wording changes from a single review, approved together.

## Consequences

- The constitution's change log gets a row for 2026-12-03. No principle changes.
- The rest of the review (branches, commits, small changes, deliveries, Maestro in phase 9, commands, the Expo section, the PR template) is in `AGENTS.md`, the roles and the templates, listed in the SMALL-19 form.
