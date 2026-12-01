# Small change form · The US4 Maestro flow passes again on the iPad

- **ID:** SMALL-13
- **Date:** 2026-11-30
- **Branch:** `fix/us4-warnings-flow`, from `fix/other-match-link` (PR 40, open with its CI green on 2026-11-30)
- **Approved by:** Fernando, 2026-12-01 (chat)

## What

Two fixes in `e2e/us4-warnings.yaml`:

1. The check of the last saved player reads the row of the team screen with the pattern of F-E2E-01: `assertVisible: "Iker"` becomes `assertVisible: "Iker|.*, Iker.*"`.
2. In matches 1, 3, 5 and 6, right after `tapOn: "Nuevo partido"`, the flow waits until the team screen is gone before it looks for a player: `extendedWaitUntil` with `notVisible: "Nuevo jugador"` and a timeout of 20 seconds.

## Why

Both faults are in the flow. The app behaved as specified.

**First failure.** Since T074 the player rows can be pressed, so iOS reads each one as a single element. Reproduced on 2026-11-30: the hierarchy at the failed step holds `12, Iker` and no `Iker`. This is the cause already fixed in the other flows by F-E2E-01, which did not include this one.

**Second failure: a race.** Evidence: the Maestro artifacts of the run recorded in "SMALL-12 resumed" (still in that session's temporary folder on 2026-11-30; they are not in the repository), a copy of the flow with `.*Iker.*` as the first selector.

| Time (22:05) | Log of that run                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| 34.29        | The tap on «Nuevo partido» ends. The form is still opening.                                                                                      |
| 34.44        | `scrollUntilVisible` of `.*Iker.*` ends without scrolling. The element it matched is 1210 wide at y=690: the row of the team screen behind.      |
| 35.42        | `.*Hugo.*` matches the row `11, Hugo` of the team screen, bounds [0,646][1210,690].                                                              |
| 36.35        | The tap goes to (605, 668). The form is now there, with the button «Mi equipo es visitante» (y 630 to 673).                                      |
| 54.05        | `.*Iker.*` is not found: the team screen is gone and the form was never scrolled to the call-up. The screenshot shows «Alevín A» in «Visitante». |

The rows of the team screen and of the call-up are both read as `12, Iker`, so no pattern of the name tells them apart. In a passing run the same step waits about 6 seconds and matches the call-up row (904 wide, inside the form). The failure is therefore intermittent.

**Runs on 2026-11-30**, on the iPad Pro 11-inch (M5), iOS 27.2, with the Release build left by SMALL-12 (no change in `src/`, `app.json`, `plugins/` or the package files since the code commit `8ea3a21`):

- The unchanged flow stops at `assertVisible: "Iker"`. That run was in portrait: the rotation of the simulator tool had not taken effect.
- A copy outside the repository, with `setOrientation` and only the first fix, passes whole in landscape (1210 × 834) and in portrait. The race did not happen in either run.
- Both runs include the restart steps at the end, which had never run: `stopApp`, `launchApp`, «Todos los partidos» and the first row with `index: 0` open match 1 with its saved marks and warnings.

## How

- `e2e/us4-warnings.yaml`: the new selector, the four waits and a comment with the reason.
- `tests/e2e/merged-row-labels.test.ts`: this flow and «Iker» join the checked flows.
- `tests/e2e/us4-flow.test.ts`: its text check accepts the pattern of a typed player, as the other flow tests do, and a new test requires the wait.
- `tests/e2e/us4-journeys.test.ts` and `tests/support/us4-flow.ts` only if their command lists need the new step. No assertion is removed or weakened.
- No change in `src/`, `es.json`, dependencies or the spec.

Discarded:

- **A fixed pause:** it hides the race and depends on how busy the machine is.
- **Waiting for «12 convocados»**, as matches 2 and 4 already do: it waits for the form, but does not prove that the rows behind are gone.
- **A test ID or another label in the call-up rows:** it changes the app, and what a screen reader says, to please a test tool.
- **`setOrientation` in the flow:** the flow passed in both orientations, and neither fault comes from it.

`notVisible: "Nuevo jugador"` relies on iOS removing the screen behind the form from the accessibility tree: the hierarchy of the failed run, taken with the form open, does not hold that button. The wait itself has not run yet. On Android it is not checked.

## Why it is small

It changes no specified behaviour and does not touch `src/domain/` or the app: only a Maestro flow and the static tests that read it.

## Tests

- **Red first:** the new case of `merged-row-labels.test.ts` and the test of the wait fail on the current flow. The race cannot be forced, so the static test is what holds the wait in place.
- **After:** `npm run verify` green, and the whole flow, as committed, passes three times in a row on the iPad in landscape, on a new Release build made from this branch. The orientation is set before each run with a Maestro file kept outside the repository. In each run the log must show that the four searches for «Iker» matched a row inside the form.
- **Simulator data:** the flow clears the app data. It is copied before and restored after.
- **Not covered:** Android, the iPad in portrait with the final flow, a physical device.
