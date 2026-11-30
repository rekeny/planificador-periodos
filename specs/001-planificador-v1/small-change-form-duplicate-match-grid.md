# Small change form · A second grid of the same match no longer closes its session

- **Date:** 2026-11-30
- **Branch:** `fix/duplicate-match-grid`
- **Approved by:** Fernando, 2026-11-30 (chat)

## What

1. The two match lists (team screen and «Todos los partidos») open the grid with `router.navigate` instead of `router.push`, so two quick taps on a row create one grid, not two.
2. The match session is closed only when the **last** mounted grid screen of that match is removed. While another grid of the same match is still in the stack, removing one keeps the session and the Undo history.

## Why

F-SMALL-9, reported by Codex on 2026-11-29 and reproduced on 2026-11-30 (`review.md`, "Investigation of F-SMALL-9"). Each grid screen closes the session when it is removed if the open session has its match ID, even when another grid of that match remains. RF-057 says the history is lost only when going back out of the match.

- **Two quick taps** on a match row create two grids. After a mark, Back stays on the grid of the same match with «Deshacer» disabled. Seen in the app on the iOS simulator.
- **A `planificadorperiodos://matches/<id>` link** received with the call-up or the details of that match open stacks a second grid. After Back, the session is closed under the screen in front, which says the match was not found («puede que se haya borrado») although it exists. Seen in the app (call-up) and in a Jest probe (call-up and details). The app publishes no such link and has no notifications, so this way in is unlikely.

Both parts are needed: part 1 does not cover the link, and part 2 alone leaves a second grid after a double tap, so the first Back would seem to do nothing.

Discarded:

- `dangerouslySingular` on the grid route (Expo Router): it removes the double tap, but with the link it moves the only grid above the call-up or the details, and going back still closes the session under them (checked with a Jest probe).
- A guard in each press handler (a flag or a time window): more state, and it does not cover the link.
- Closing the session by reading the navigator state in the cleanup: it depends on the shape of that state while a screen is being removed.

## How

- `src/app/matches/index.tsx` and `src/app/teams/[teamId]/index.tsx`: `router.navigate` for the match rows.
- `src/state/match-screen-owners.ts` (new): counts the mounted grid screens of each match, per session store; releasing one tells whether it was the last.
- `src/app/matches/[matchId]/index.tsx`: `useOwnSession` registers on mount and calls `closeMatch()` only when it releases the last grid of its match (and, as now, only when the open session is that match's).
- Nothing in `src/domain/`, `es.json`, the database, dependencies or configuration.

**Left as it is:** after the link of the second case, the extra grid stays in the stack, so the coach goes back through one screen more. The history and the screens work.

## Why it is small

It changes no specified behaviour (it makes the app do what RF-057 already says) and does not touch `src/domain/`. Because it touches navigation, the Security role audits it.

## Tests

New file in `tests/app/`, with the real routes, the real router and the real session store on the in-memory database. Each one fails before the change.

- RF-057: two presses on a row of «Todos los partidos», and of the team screen, before the screen changes: one grid in the stack; after a mark, one Back leaves the match.
- RF-057: duplicate open with `router.push`, mark, Back: the same match is shown and «Deshacer» removes the mark.
- RF-057: with the call-up or the details open, a second grid of the match is pushed and removed: the screen below still shows the match, and back on the grid «Deshacer» works.
- RF-057 (passes before and after): going back out of the last grid closes the session and empties the history.

**On the simulator:** repeat the double tap with a Release build when there is disk space; the installed build has the current code, not the fix. Android has not been checked.
