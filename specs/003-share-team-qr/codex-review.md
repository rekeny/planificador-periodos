# Codex review

- Date: 2026-12-25 20:54
- Branch: claude/wizardly-dirac-hosjm6 against main
- Commit: 90c0ed3

Request changes: **one BLOCKING finding**. No IMPORTANT or MINOR findings.

1. **BLOCKING — Reject NUL characters before importing a team.**  
   [src/domain/team-code-validation.ts:18](src/domain/team-code-validation.ts:18)

   `isSavableText` accepts `\u0000` in team names, categories and player names. I reproduced valid-checksum codes containing these values being decoded as `team`.

   The installed iOS SQLite adapter binds text using `sqlite3_bind_text(..., -1, ...)`, which stops at the first NUL. Consequently, `A\u0000B` is saved as `A`; a name beginning with NUL becomes empty. This violates RF-121’s requirement to reject values that cannot be saved unchanged and RF-124’s preservation requirement.

   **Concrete fix:** reject `\u0000` in `isSavableText`. Add regression cases for all three text fields, including a leading NUL, asserting whole-code rejection and no database changes. The current tests miss this native-storage difference.

| Review category                                | Result                                                                                                                                                                             |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Requirements, examples and scope               | Finding 1. All RF/E identifiers have test references, but Android device acceptance remains pending in T027. The maintenance changes have separate approved forms.                 |
| Constitution, layers, conventions and glossary | No additional findings. The architecture changes are covered by ADR-010.                                                                                                           |
| Test integrity and effectiveness               | No deleted existing tests or unapproved weakening found. The iOS Maestro reduction is explicitly accepted as F-003-09. Finding 1 identifies a missing regression case.             |
| Security                                       | Finding 1 affects untrusted-input validation. No additional findings concerning application network calls, player-data logging, SQL parameterisation, dependencies or permissions. |
| Explanations and reports                       | No findings in the task reports reviewed. Spec 003’s `summary.md` does not yet exist; it belongs to pending T028, so its consistency cannot yet be assessed.                       |
| Simplicity, clarity and efficiency             | No findings.                                                                                                                                                                       |

TypeScript, ESLint, traceability and the focused/skipped-test check passed. Jest stopped before loading tests because this read-only environment prohibited its cache write; full verification, mutation testing and native checks were not rerun. Prettier reported only the pre-existing, untracked partial `codex-review.md`. No repository files were changed.
