# Small change form · The not-found screen says only what `replace` really does

- **Date:** 2026-11-28
- **Branch:** `fix/not-found-history-wording`
- **Approved by:** Fernando, 2026-11-28 (chat)

## What

The comment of `src/app/+not-found.tsx` and the title of one test stop saying that «Volver a los equipos» leaves "nothing to go back to". They say what `router.replace("/")` does: it replaces the unknown address with the list of teams, so the unknown address is not kept in the history. The test also gets a second case that checks the same button when the app was already running, not only when the unknown address was the first screen.

## Why

Found on 2026-11-28 by the Codex review of PR 29 (finding MINOR, recorded in `review.md`). `replace` replaces only the current screen; earlier entries of the stack can remain. The comment at `src/app/+not-found.tsx:6` and the title at `tests/app/not-found.test.tsx:72` overstate it, and the test checks only the cold start (the unknown address as the initial route), where the history happens to be empty.

## How

- `src/app/+not-found.tsx`: the comment only. No code line changes.
- `tests/app/not-found.test.tsx`: the title of the existing RF-073 case says it is the cold-start case, and a new RF-073 case opens the unknown address from the list of teams (the app already running), presses «Volver a los equipos» and checks that the list of teams shows and that going back never shows the unknown screen again. If the test router of `expo-router/testing-library` cannot express that, the case checks what it can (the pathname is `/` and the unknown address is not the current screen) and the limit is written in the case and in `review.md`.

No change in `src/domain/`, `es.json`, dependencies or `package-lock.json`, and no change in what the app does.

## Why it is small

It changes no behaviour: one comment and the tests that describe the button. It does not touch `src/domain/`.

## Tests

- **Before:** the comment and the title claim an empty history, and there is no test with the app already running.
- **After:** the new running-app case passes with the code as it is (the code already does what the new wording says, so this case is a characterisation test and is not red first: said plainly); the cold-start case keeps passing; `npm run verify` stays green. The test is checked for strength by changing `router.replace("/")` to `router.push("/")` by hand: the new case must fail, and the change is reverted.
