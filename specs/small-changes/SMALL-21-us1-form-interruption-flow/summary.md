# Summary · SMALL-21 The us1-form-interruption flow reads the merged player row on iOS

- **Date:** 2026-12-05
- **Branch:** `fix/us1-form-interruption-flow`
- **Form:** [form.md](form.md), approved by Fernando on 2026-12-05

## What was done and what changes for the user

Nothing changes for the coach: the app is the same. What changes is the end-to-end test `e2e/us1-form-interruption.yaml`, which checks that a half-filled form is lost when the app closes or on Back, and that what was saved stays. It failed on iOS at its first check of the player «Luis» (finding F-M-02 of spec 002). Now it passes with a Release build twice in a row on the iPhone 17 simulator (iOS 26.5) and twice on the Android 17 emulator.

## How: files touched and new pieces

- `e2e/us1-form-interruption.yaml`: the five checks of the team screen now use the merged row pattern. «Luis» is asserted visible three times with `Luis|.*, Luis.*`, and «Ana» is asserted not visible twice with `Ana|.*, Ana.*`. A comment before the first one explains why.
- `tests/e2e/merged-row-labels.test.ts`: the flow joins `ROW_CHECKS` with «Luis» and «Ana», plus two new tests. One says no check of the flow uses the bare «Luis»; the other says both «Ana is not visible» checks use the pattern and none uses the bare name.
- `specs/small-changes/SMALL-21-us1-form-interruption-flow/`: the form, `review.md` with the verification and the Maestro runs, `codex-review.md` and this summary.

## Why: decisions along the way

- **The «Ana» checks changed too, although they did not fail.** On iOS the row reads «9, Ana», so `assertNotVisible: "Ana"` could never find it: the check passed whatever happened. With the pattern it would catch a player saved by mistake.
- **`assertVisible: "Ana"` inside the form stays as it is.** There it checks the text of the name field, which is its own element. That is also why the new test only looks at the `assertNotVisible` checks of Ana, and not at every check, as the test does for Luis.
- **The team names stay bare.** «Alevín A» and «Cadete B» have no category, and the team row only adds the category when there is one, so it reads the bare name.
- **The worktree.** The work was done in a separate git worktree so the shared checkout stayed on `main` for the other sessions.
- **Verification hiccups outside the change.** CocoaPods needed a UTF-8 locale (`LANG=en_US.UTF-8`) to install. Stryker could not copy the generated `ios/` folder into its sandbox, so the folder was deleted after the Maestro runs. Both are recorded in `review.md`.
- **Codex's finding:** F-SC-01 (minor: this summary said the CocoaPods problem was in `review.md`, and it was not yet) was fixed in `ecda8f7` by adding that note. No blocking finding.

## To learn, with the real code

- **One element, many texts.** In the team screen each player is a `Pressable` with a `Text` for the number and another for the name (`src/ui/team-sections.tsx`). On iOS the accessibility system joins them into one element whose label is «7, Luis», and Maestro reads the screen through that system, as VoiceOver does. On Android the two `Text` stay separate.
- **Maestro texts are regular expressions that must match the whole element.** `Luis` does not match «7, Luis». `.*, Luis.*` does: anything, a comma and a space, the name, anything. The `|` joins two alternatives, so `Luis|.*, Luis.*` passes on Android (the bare `Text`) and on iOS (the merged label).
- **A negative check needs a text that could really appear.** `assertNotVisible` passes when nothing matches, so a text that never matches makes it pass always.

## To check it

On the iPhone 17 simulator, with a Release build of the branch (on Android, `npx expo run:android --variant release` and the same Maestro command):

```bash
npx expo run:ios --configuration Release --no-bundler
```

```bash
maestro test e2e/us1-form-interruption.yaml
```

Every step ends in COMPLETED.

## Risks and pending

- The emulator got back the APK it had before (spec 002's build), but not its data: the flow clears the app's data when it starts.
- Spec 002's `review.md` still records F-M-02 as left for a small change; the spec 002 session can point it to this one. Its files were not touched here.
