# Codex review

- Date: 2026-12-27 06:22
- Branch: claude/adoring-volta-h6xzoq against origin/main
- Commit: c246eaf

Reviewed `git diff origin/main...HEAD` at `c246eaf`, scoped to the approved D1 delivery.

**BLOCKING: no findings.**

**IMPORTANT — F-004-01: Upgrade assertions can miss corrupted player data.**  
[e2e/004-upgrade-check.yaml:42](/Users/fernandorequeninacher/code/planificador-periodos/e2e/004-upgrade-check.yaml:42)

`"5|.*5, Carla.*"` accepts the standalone Android text `5`, without checking Carla’s name. Carla is never independently asserted afterwards, so losing or changing her name can pass the upgrade flow. Likewise, Bea’s and Fran’s assertions check their names without their expected numbers. This falls short of T011 S2’s promised verification of every player’s name and number.

**Fix:** assert each seeded player’s name and number together within their row on both platforms. Update `upgrade-flow.ts` accordingly and add negative controls for a changed name and number.

**MINOR — F-004-02: The default-state test now checks the fixture’s default.**  
[tests/data/schema-fixtures.ts:85](/Users/fernandorequeninacher/code/planificador-periodos/tests/data/schema-fixtures.ts:85)

`addPlayer` now explicitly supplies `isActive = true`. Consequently, the existing test named “is_active is true by default” passes independently of the schema’s default. Other schema checks provide coverage, but this individual test has lost its original independence.

**Fix:** omit `isActive` from the fixture’s insert when the caller omits it, or make the default-state test insert a membership without that column.

| Requested category                             | Result                                                                                                                          |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Requirements, examples and scope               | No additional findings. D2 requirements remain intentionally pending; this branch does not complete the entire spec.            |
| Constitution, layers, conventions and glossary | No findings.                                                                                                                    |
| Test preservation and effectiveness            | Findings F-004-01 and F-004-02. No deleted or skipped tests found.                                                              |
| Security                                       | No findings: parameterised production queries, transactional writes, no added network calls, logs, dependencies or permissions. |
| Explanations and reports                       | No findings in the available reports. `summary.md` is pending T014 and cannot yet be assessed.                                  |
| Simplicity, clarity and efficiency             | No findings.                                                                                                                    |

TypeScript, ESLint, traceability and diff whitespace checks passed. Independent SQLite checks passed for migration preservation, shared edits, per-team activation, rollback, deletion and imports; migration hashes and bundle consistency also passed.

Jest could not start because the read-only sandbox blocked its cache write. Maestro and device validation remain pending, as recorded in the task reports.
