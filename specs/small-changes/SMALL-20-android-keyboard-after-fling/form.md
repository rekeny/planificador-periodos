# Small change form · SMALL-20 · The Android keyboard no longer hides the focused field after a fast scroll

- **Date:** 2026-12-04
- **Branch:** `fix/android-keyboard-after-fling`
- **Approved by:** Fernando, 2026-12-04 (chat: "Yes, fix the app")

## What

On Android, when the coach scrolls a form quickly (a fling) and then taps a field near the bottom, the form scrolls that field above the keyboard, as it already does after a slow scroll. Today, after a fling, the form jumps back almost to the top and the field and what is typed in it stay under the keyboard. The change is in `src/ui/form-scroll.tsx`, the one component the team, player and match forms share. iOS is not touched.

## Why

Finding F-M-04 of the Maestro run of spec 002 on Android (`specs/002-match-screen-improvements/review.md`, 2026-12-04): `e2e/us2-match-and-call-up.yaml` fails at `assertVisible: "123"` after typing 1234 in «Resultado final» of «Nuevo partido». Spec 002 recorded it as a flow defect; reproducing it shows it is an app defect, the same symptom as F-A1 (`specs/001-planificador-v1/small-change-form-android-keyboard.md`), in a case F-A1 did not cover.

Reproduced on 2026-12-04 on the Android 17 emulator `Medium_Phone_API_37.0` (1080×2400, Gboard), Release build, with a short Maestro flow outside `e2e/`:

- **A, fails:** a new match form, `scrollUntilVisible` of «Notas» (a fast swipe, with momentum), tap the home score, type «12»: the form ends almost at the top (the «Fecha» box is the first thing under the header) and the score field is under the keyboard. The same screen as the failed us2 run.
- **B, passes:** the same steps after a slow scroll (the number-keyboard subflow scrolls up to «Local» and back): the field sits just above the keyboard.
- **C, passes:** the same as A with one short, slow swipe between the fling and the tap.

Cause: the F-A1 fix scrolls to `offset.current + hidden`, where `offset.current` is the scroll position the form remembers from its `onScroll` events and `hidden` is how far the field is under the keyboard. After a fling the remembered position is stale (close to 0 in run A, while the real one is several hundred pixels), so the form scrolls to a position near the top instead of a bit further down. A slow scroll after the fling refreshes it, which is why B and C pass. A coach who flings the form and taps a score field meets the same problem: it is not specific to Maestro.

Approach, and what is discarded:

- **Chosen:** do not trust the remembered position. When the keyboard has shown, measure the focused field twice: on the screen (`measureInWindow`, as today, to know whether the keyboard covers it and by how much) and inside the form's content (`measureLayout` against the ScrollView's content view). The difference between the two gives the real scroll position at that moment, and the form scrolls to the real position plus what is hidden plus the margin. The `onScroll` tracking goes away if nothing else needs it. No new dependency, no native code. The exact React Native 0.88 API for the content view is checked in its docs and source before writing the code, and the result is **checked on the emulator before it is accepted** (run A must pass).
- **Discarded: also remember the position in `onMomentumScrollEnd` and `onScrollEndDrag`.** Smaller, but it still depends on which scroll events reach JavaScript, and that is what failed here.
- **Discarded: only change the Maestro flow** (a slow swipe or a wait before the tap, as in run C). The flow would pass and the coach would still type under the keyboard after a fling.
- **Discarded: `react-native-keyboard-controller`.** A new dependency with native code; that would be a medium change (rule 10, `plan.md`).

## How

- `src/ui/form-scroll.tsx`: the Android `keyboardDidShow` listener computes the scroll from the two measurements instead of the remembered offset.
- `tests/app/form-scroll.keyboard.test.tsx`: the Android tests give the focused field a position inside the content as well as on the screen, and a new test covers a stale scroll position (the form must scroll to the real position plus what is hidden, not to the remembered one).
- `e2e/us2-match-and-call-up.yaml`: no change expected. It is the proof on Android, run unchanged. If its run shows anything else, it is recorded here and asked before changing the flow.
- `specs/small-changes/SMALL-20-android-keyboard-after-fling/`: this form, `review.md`, `codex-review.md` and `summary.md`.

No change in `src/domain/`, in `es.json`, in dependencies, in the spec or in what any form saves or validates. Spec 002's files are not touched: its `review.md` keeps F-M-04 as recorded, and this folder explains it.

## Why it is small

It changes no specified behaviour (RF-076 already asks that no field is out of reach with the keyboard open) and does not touch `src/domain/`. One shared component of the interface changes, and the three forms keep the same fields, messages and buttons.

## Tests

Jest has no real keyboard or scroll, so the test that fails before the change is the stale-position one: on Android, with the form's remembered offset at 0, the field at a known position in the content and on the screen, and the keyboard covering it, the form must scroll to the real position plus the hidden part and the margin. Today it scrolls to the hidden part only. The existing Android tests (field already visible, no field focused, iOS, listener removed on unmount) keep passing.

The real proof is the emulator: run A passes, and `us2-match-and-call-up` passes on the Android emulator and on the iPhone 17 simulator, both Release builds.

## To learn

- **Window coordinates versus content coordinates:** `measureInWindow` says where a view is on the screen now; `measureLayout` says where it is inside another view, here the scrollable content, which does not move when the form scrolls. The scroll position is the gap between the two.
- **Why remembered state can go stale:** a `useRef` only holds what the last event wrote. If the native side scrolls without the expected events reaching JavaScript, the ref is wrong; asking the native views at the moment of use avoids that.
- **Fling and momentum:** a fast swipe keeps scrolling after the finger lifts; React Native reports that part with its own events.

## To check it

On the Android emulator, Release build: open «Nuevo partido», fling the form down until «Notas» shows, tap the home score and type: the field and the digits stay above the keyboard. The same with «Notas» and the away score. The Maestro flow `e2e/us2-match-and-call-up.yaml` on Android and on the iPhone 17 simulator.

## Pending

Nothing to ask beyond the approval. Not covered: the Android tablet, a real Android device, other Android versions and keyboards other than Gboard.
