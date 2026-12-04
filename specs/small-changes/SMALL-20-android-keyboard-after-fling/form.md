# Small change form · SMALL-20 · The Android keyboard no longer hides the focused field when the form shrinks

- **Date:** 2026-12-04
- **Branch:** `fix/android-keyboard-after-fling`
- **Approved by:** first version approved by Fernando, 2026-12-04 (chat: "Yes, fix the app"). This revised version: Fernando, 2026-12-04 (chat: "Apruebo").

## Revision of 2026-12-04: the first diagnosis was wrong

The first version of this form said the cause was a stale scroll position after a fling, and proposed measuring the real position instead of remembering it. That change was made (commit `2dcbe2a`) and `scripts/verify.sh` was green, but on the emulator the failing case still failed with the same screen. Screenshots after each step and a temporary build with logs (never committed) showed the real cause, described below. The measurement of the real position stays: the new fix needs it. What the first version got wrong is the cause, so «Why», «How» and «Tests» are rewritten.

## What

On Android, when a field near the bottom of a form (a score field, «Notas») gets the focus, the form scrolls it above the keyboard every time. Today it only works some of the time: the form starts to scroll, stops early, and the field and what is typed in it stay under the keyboard. The change is in `src/ui/form-scroll.tsx`, the one component the team, player and match forms share. iOS is not touched.

## Why

Finding F-M-04 of the Maestro run of spec 002 on Android (`specs/002-match-screen-improvements/review.md`, 2026-12-04): `e2e/us2-match-and-call-up.yaml` fails at `assertVisible: "123"` after typing 1234 in «Resultado final» of «Nuevo partido». Spec 002 recorded it as a flow defect. It is an app defect, the same symptom as F-A1 (`specs/001-planificador-v1/small-change-form-android-keyboard.md`), and F-A1's fix only worked by timing.

Seen on 2026-12-04 on the Android 17 emulator `Medium_Phone_API_37.0` (1080×2400, density 2.625, Gboard), Release build, with a short Maestro flow outside `e2e/`: a new match form (no scroll needed, «Notas» is already on screen), tap the home score, type «12». The form ends scrolled 85 dp instead of the 180 dp it asked for, and the field is under the keyboard.

Cause, from the logs of the temporary build (sizes in dp):

1. The keyboard opens. `keyboardDidShow` fires while the form still has its full height (834). The form measures the field (180 hidden) and starts an animated scroll to 180.
2. With the full height, the form can only scroll 169 (content 1003 − 834). Right after, the `KeyboardAvoidingView` shrinks the form to 578. That change of layout cancels the animation halfway: the form stays at 0 or around 85, depending on timing.
3. Nothing scrolls again, so the field stays under the keyboard.

Whether the animation finishes before the layout changes is a matter of timing, which is why the same steps sometimes pass (F-A1 on 2026-11-21, run B of this form) and sometimes fail.

Also seen: the shrunk form ends at 1727 px while the keyboard starts at 1517 px. The `KeyboardAvoidingView` leaves the form 210 px (the header) behind the keyboard, because it computes the overlap from its own position. The fix below does not depend on that, so it is left as it is.

Approach, and what is discarded:

- **Chosen:** keep the scroll when the keyboard shows, and repeat the same measurement and scroll when the form's layout changes while the keyboard is open (`onLayout` of the ScrollView). The second time the form already has its final height, so the scroll can reach its target and nothing cancels it. If the field is already visible, the measurement finds nothing hidden and does not scroll. When the keyboard hides, the form forgets it. **Checked on the emulator with the temporary build:** with this, the failing case passed 3 times out of 3, and the log showed the keyboard scroll cancelled and the scroll after the layout reaching 181. The measured real position (commit `2dcbe2a`) is what makes the second scroll right, wherever the first one stopped.
- **Discarded: delaying the scroll** (a timer or the next frame after `keyboardDidShow`). It guesses how long the layout takes; on a slower device it would fail again.
- **Discarded: `keyboardVerticalOffset` with the header height**, to fix the 210 px. It would not remove the race, and it changes the size of every form.
- **Discarded: only change the Maestro flow.** The coach would still type under the keyboard.
- **Discarded: `react-native-keyboard-controller`.** A new dependency with native code; that would be a medium change (rule 10, `plan.md`).

## How

- `src/ui/form-scroll.tsx`: the measurement and scroll become one function of the hook; `keyboardDidShow` stores the top of the keyboard and calls it, `keyboardDidHide` clears it, and the ScrollView's `onLayout` calls it while the keyboard is open. Both listeners are removed when the form goes away.
- `tests/app/form-scroll.keyboard.test.tsx` and, if needed, `tests/support/keyboard-spies.ts`: new tests for the layout path.
- `e2e/us2-match-and-call-up.yaml`: no change expected. It is the proof on Android, run unchanged. **Update, 2026-12-04:** with the fix the flow went past «123» and stopped later, at the «not visible» check of the 501-character notes: Gboard shows the whole word in its suggestion strip, which Maestro counts as visible, while the field holds 500. The flow now calls `subflows/commit-typed-text.yaml` before that check, as it already does for the 41-character names. Approved by Fernando, 2026-12-04 (chat: "Yes, add it").
- `specs/small-changes/SMALL-20-android-keyboard-after-fling/`: this form, `review.md`, `codex-review.md` and `summary.md`. The folder and branch keep the name of the first version; this section explains why.

No change in `src/domain/`, in `es.json`, in dependencies, in the spec or in what any form saves or validates. Spec 002's files are not touched.

## Why it is small

It changes no specified behaviour (RF-076 already asks that no field is out of reach with the keyboard open) and does not touch `src/domain/`. One shared component of the interface changes, and the three forms keep the same fields, messages and buttons.

## Tests

Jest has no real keyboard or layout, so the new tests fail before the change on what they can see: on Android, with the keyboard shown and the focused field still hidden, a layout change of the form scrolls it again by what is hidden; with the field already visible a layout change does not scroll; after the keyboard hides a layout change does not scroll; on iOS a layout change does nothing; the hide listener is removed on unmount. The tests already committed for the measured real position stay.

The real proof is the emulator: the short flow passes several times in a row, and `us2-match-and-call-up` passes on the Android emulator and on the iPhone 17 simulator, both Release builds.

## To learn

- **Races between JavaScript and native layout:** `keyboardDidShow` and the `KeyboardAvoidingView`'s change of height happen close together, and their order is not guaranteed. Acting again on `onLayout`, when the size is final, removes the dependence on order.
- **Window coordinates versus content coordinates:** `measureInWindow` says where a view is on the screen now; `measureLayout` says where it is inside the scrollable content. The scroll position is the gap between the two.
- **Animated scroll:** a `scrollTo` with `animated: true` takes several frames, and a layout change in the middle can cancel it.

## To check it

On the Android emulator, Release build: open «Nuevo partido», tap the home score and type; the field and the digits stay above the keyboard. The same with the away score and «Notas», and after scrolling the form first. The Maestro flow `e2e/us2-match-and-call-up.yaml` on Android and on the iPhone 17 simulator.

## Pending

Nothing to ask beyond the approval. Not covered: the Android tablet, a real Android device, other Android versions and keyboards other than Gboard.
