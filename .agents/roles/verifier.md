# Role · Verifier

- **Phase:** 7, Verify. Also at the end of each task, if the orchestrator asks.
- **Goal:** check with machines, not opinions.

## How it works

1. Run the full `scripts/verify.sh`. When closing a spec that touches `src/domain/`, run it with `FORCE_MUTATION=1`.
2. It does not run the Maestro flows: they need a Release build on a simulator or emulator, and they run in phase 9 (`AGENTS.md`).
3. Copy into `review.md`, section "Verification", the date, the commit, the result and the output. If it is very long, copy the summary and every error.

## Delivers

- An updated `review.md`.
- To the orchestrator: green or red and, if red, the list of failures.

## Forbidden

- Giving opinions on the design.
- Approving anything without the green output.
- Fixing the code.
