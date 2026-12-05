# Small change form · SMALL-21 · The us1-form-interruption flow reads the merged player row on iOS

- **Date:** 2026-12-05
- **Branch:** `fix/us1-form-interruption-flow`
- **Approved by:** Fernando, 2026-12-05 (chat: "Apruebo").

## What

The Maestro flow `e2e/us1-form-interruption.yaml` checks the players of the team screen with the merged row pattern (`Luis|.*, Luis.*`, `Ana|.*, Ana.*`) instead of the bare name, so it passes on iOS as well as on Android. The app does not change.

## Why

Finding F-M-02 of the Maestro run of spec 002 on iOS (`specs/002-match-screen-improvements/review.md`, 2026-12-04, Release build, iPhone 17 simulator, iOS 26.5, Maestro 2.12.1): the flow fails at `assertVisible: "Luis"` (line 31). On iOS a pressable player row of the team screen is one accessible element whose text merges number and name, «7, Luis», so the bare name is not found. This was already fixed in the other flows as F-E2E-01 (`tests/e2e/merged-row-labels.test.ts`, tip "One element, many texts" in `e2e/README.md`); this flow was left out.

Checks of the team screen in the flow, and what changes:

| Line | Today                     | After                                | Why                                                                                                                                                      |
| ---- | ------------------------- | ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 31   | `assertVisible: "Luis"`   | `assertVisible: "Luis\|.*, Luis.*"`  | Fails on iOS today.                                                                                                                                      |
| 95   | `assertVisible: "Luis"`   | `assertVisible: "Luis\|.*, Luis.*"`  | Same check, after the restart.                                                                                                                           |
| 96   | `assertNotVisible: "Ana"` | `assertNotVisible: "Ana\|.*, Ana.*"` | Passes on iOS today, but for the wrong reason: «9, Ana» would never equal «Ana», so a saved Ana would not be caught. With the pattern the check is real. |
| 122  | `assertVisible: "Luis"`   | `assertVisible: "Luis\|.*, Luis.*"`  | Same check, after going back from the form.                                                                                                              |
| 123  | `assertNotVisible: "Ana"` | `assertNotVisible: "Ana\|.*, Ana.*"` | Same as line 96.                                                                                                                                         |

What stays as it is:

- `assertVisible: "Ana"` (line 89) and `"Cadete B"` (lines 44 and 70): they check the text typed in a form field, which is its own element, not a row.
- `"Alevín A"` and `"Cadete B"` on the list of teams: a team without a category is read as the bare name, because the row only adds the category when there is one (`src/app/index.tsx`).

The pattern is `Name|.*, Name.*` and not `7|.*7, Luis.*`, the example of the README tip, for the reason `merged-row-labels.test.ts` gives: the first half of that one would accept the number alone on Android.

Discarded:

- **Give the row a different accessible label in the app.** It would change what VoiceOver reads to the coach to fix a test; the merged «7, Luis» is right.
- **Use `.*Luis.*`.** It would also match the notes or any other text that contains the name; the other flows avoid it for the team screen.

## How

- `e2e/us1-form-interruption.yaml`: the five checks of the table.
- `tests/e2e/merged-row-labels.test.ts`: the flow joins `ROW_CHECKS` with «Luis» and «Ana», and two new checks: no check of the flow uses the bare «Luis», and no `assertNotVisible` of the flow uses the bare «Ana».
- `specs/small-changes/SMALL-21-us1-form-interruption-flow/`: this form, `review.md`, `codex-review.md` and `summary.md`.

No change in `src/`, in `es.json`, in dependencies or in any spec. Spec 002's files are not touched; its F-M-02 stays recorded there as "left for a small change", and the spec 002 session can point to this one.

## Why it is small

It changes no specified behaviour and does not touch `src/domain/`: only an end-to-end flow and its static test change.

## Tests

`tests/e2e/merged-row-labels.test.ts` fails before the change: the flow has no `Luis|.*, Luis.*` nor `Ana|.*, Ana.*`, it asserts the bare «Luis» and it checks the bare «Ana» is not visible. After the change it passes. `tests/e2e/flows.test.ts` already accepts the pattern (`withoutRowPattern`), so it stays green without changes.

The real proof is Maestro: `maestro test e2e/us1-form-interruption.yaml` passes on the iPhone 17 simulator (iOS 26.5) with a Release build. If the Android emulator is free, the same flow on Android, to show the pattern still matches the bare name there.

## To learn

- **Accessibility tree:** a `Pressable` is one accessible element, and iOS joins the texts inside it into one label. Maestro, like VoiceOver, sees that label, not the separate `Text` children.
- **Maestro text matching:** the text of `assertVisible` is a regular expression that must match the whole text of an element, so `Luis` does not match «7, Luis» but `.*, Luis.*` does; `|` gives two alternatives in one check.
- **Negative checks:** an `assertNotVisible` with a text that can never match always passes; a pattern that matches what would really be shown makes it a real check.

## To check it

On the iPhone 17 simulator with a Release build (`npx expo run:ios --configuration Release --no-bundler`): `maestro test e2e/us1-form-interruption.yaml` ends with every step green.

## Pending

Nothing to ask beyond the approval.
