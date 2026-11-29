# Codex review

- Date: 2026-11-29 13:29
- Branch: fix/production-dev-client-residue against main
- Commit: 66a4f2c

Request changes: **1 BLOCKING, 1 IMPORTANT, no MINOR findings.** Reviewed `git diff main...HEAD`.

1. **BLOCKING — Returning to a duplicate match screen clears Undo.**  
   [src/app/matches/[matchId]/index.tsx:67](/Users/fernandorequeninacher/code/planificador-periodos/.claude/worktrees/planificador-periodos-cont-57813b/src/app/matches/[matchId]/index.tsx:67)

   Opening `/matches/1` twice creates two grids sharing one session. After marking the upper grid and pressing Back, its cleanup calls `closeMatch()` because ownership is checked only by match ID. Undo history disappears although the coach remains inside the same match, violating RF-057. An executable probe against the installed router confirmed identical pushes create separate routes.

   **Fix:** prevent duplicate same-match grids, or track route-instance ownership so returning to an existing grid preserves its session. Add a regression covering duplicate open → mark → Back → Undo.

2. **IMPORTANT — SMALL-10 lacks recorded completion and verification evidence.**  
   [docs/security.md:46](/Users/fernandorequeninacher/code/planificador-periodos/.claude/worktrees/planificador-periodos-cont-57813b/docs/security.md:46)

   This line states that the local prebuild was checked, but `review.md` contains no SMALL-10 verification or generated-file results, and `summary.md` does not describe the implemented change.

   **Fix:** record the full verification result and actual iOS/Android prebuild observations in `review.md`; add the implementation explanation and remaining release checks to `summary.md`.

| Requested category                             | Result                                                         |
| ---------------------------------------------- | -------------------------------------------------------------- |
| RF/E implementation, tests and scope           | Finding 1                                                      |
| Constitution, layers, conventions and glossary | No additional findings                                         |
| Deleted, skipped or weakened tests             | No findings; placeholder-test deletion was explicitly approved |
| Security                                       | No new findings from static inspection                         |
| Explanation/report accuracy                    | Finding 2                                                      |
| Simplicity, clarity and efficiency             | No findings                                                    |

TypeScript, lint, traceability, focused/skipped-test checks and Gitleaks passed. Jest could not execute because the read-only sandbox blocked cache writes. npm audit and OSV failed on DNS resolution; Semgrep failed during certificate initialization. Full verification therefore remains unconfirmed.
