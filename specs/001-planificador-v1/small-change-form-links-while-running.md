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
