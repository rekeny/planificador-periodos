# Small change form · Links received while the app is open are ignored

- **Date:** 2026-11-30
- **Branch:** `fix/other-match-link`
- **Approved by:** Fernando, 2026-11-30 (chat)

## What

A `planificadorperiodos://` link received while the app is already running no longer navigates: the app comes to the front on the screen where it was. A link that **starts** the app keeps working as now.

## Why

SEC-S11-1, reproduced on 2026-11-30 (`review.md`, "Investigation of SEC-S11-1"). A link to another match, or to a missing one, stacks a grid that takes over the only match session. The first match loses its Undo history (against RF-057), and its call-up, new-player screen and details say it was not found although it exists.

No requirement asks the app to follow links, the app publishes none and has no notifications. The scheme stays in the build because Expo Router and the dev client use it. Not following a link while the app is open removes this whole family of cases, the same-match link of F-SMALL-9 included.

Discarded:

- Keeping one Undo history per match with a grid in the stack, and making the call-up, new-player and details screens take the session back on focus: it keeps links working while the app is open, but it changes the session store and four screens for a path that nobody is expected to use. It is the way to go if links become a feature.
- Ignoring only links to matches: the other routes have no use for links either, and the rule would be harder to explain and test.

## How

- `src/app/+native-intent.ts` (new): Expo Router's `redirectSystemPath({ path, initial })` returns `path` when `initial` is true and `null` otherwise. It has no other logic, so there is nothing in it that can throw (Expo warns that an error there can crash the app).
- No change to the session store, the screens, `src/domain/`, `es.json`, dependencies or configuration.

**What changes for the coach:** only what happens with an external link while the app is open. This includes an address the app does not have: it showed the not-found screen of F-SMALL-2, and now it does nothing; that screen still appears when such a link starts the app. Navigation inside the app does not pass through this function.

**SMALL-11 stays as it is.** `router.navigate` is what covers the double tap. Its screen counter also covered the same-match link; after this change no known way stacks two grids of one match, and the counter remains as a safeguard.

## Why it is small

It fixes a bug without changing any specified behaviour and does not touch `src/domain/`: no requirement describes incoming links. The reviewer may raise the level if they see it as new behaviour. Because it touches navigation, the Security role audits it.

## Tests

New file in `tests/app/`, with the real routes and session store. Links are sent through the listener that Expo Router registers.

- RF-057: with a mark made, a link to another match or to a missing one, on the grid, the call-up, the new-player screen and the details: the screen and the stack do not change, and «Deshacer» on the grid removes the mark. They fail before the change.
- A link that starts the app on a match opens its grid (passes before and after).

**Simulator or device:** not possible without a new build; disk is short. Android has not been checked.

## Extension (2026-11-30): the Maestro flows

- **Approved by:** Fernando, 2026-11-30 (chat)

The form above missed that six flows in `e2e/` send `openLink` with the app running (11 links), which this change ignores (`review.md`, "SMALL-12: implementation and an impact the form missed"). Most were written when there was no match list.

| Link today                                                          | Where                                                                        | New step                                                                                                                                                      |
| ------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Reopen match 1 after `stopApp` and `launchApp`                      | `us3-interruption` (2), `us4-warnings`, `us5-subs`, `us5-undo-after-call-up` | «Todos los partidos», then the match row, as a coach would                                                                                                    |
| Reopen match 1 after going back to the team                         | `us3-planning`                                                               | The match row on the team screen                                                                                                                              |
| Match 1 shows not-found, to prove the half-filled form created none | `us2-match-and-call-up`                                                      | «Todos los partidos» shows its empty-list message                                                                                                             |
| Not-found for `matches/99`, `matches/abc` and `matches/01`          | `us3-interruption`                                                           | The link **starts** the app: `stopApp`, then `openLink` with no `launchApp` before it                                                                         |
| (new) the filter in the real app                                    | `us3-interruption`                                                           | With the app running on the list of teams, a link to `matches/1` leaves the list on screen. After the iOS question, if it is shown, the match must not appear |

- **Tests of the flow text** (`tests/e2e/`): the cases of `us2-flow`, `us3-flow`, `us3-dialogs`, `us4-flow`, `us4-journeys`, `us5-flow` and `us5-menu` that require those links are rewritten to require the new steps, in the same order and with the same checks after them; `tests/support/` helpers as needed. None is deleted and no assertion about what the app shows is dropped. The rule "wait for the list of teams after each launch" stays. The rules "every link is followed by the iOS question" and "the planning flow never stops the app" stay as they are.
- **Comments** that become false are corrected: the headers of the flows ("D2 has no match list") and `pushGrid` in `tests/support/duplicate-grid.ts`.
- **Running them:** a Release build on the iOS simulator, and the six changed flows there. No Android emulator was found on this machine on 2026-11-30 (`~/.android/avd` is empty or missing), so Android is written as not run, to be done before publishing. The not-found cases that start the app from a link are the main risk (on Android a link sent while the app starts was lost once): if they do not work, the change stops and the problem is reported; no check is removed to make a flow pass. Running them also checks the fix itself; the double tap of SMALL-11 is repeated by hand on the same build.
- **Level:** still small; no specified behaviour changes. The Codex review and the Security audit cover the whole of SMALL-12.
