# Summary · SMALL-20 The Android keyboard no longer hides the focused field when the form shrinks

- **Date:** 2026-12-04
- **Branch:** `fix/android-keyboard-after-fling`
- **Form:** [form.md](form.md), approved by Fernando on 2026-12-04, revised and approved again the same day after the first diagnosis proved wrong

## What was done and what changes for the user

On Android, when the coach taps a field near the bottom of a form (the scores or «Notas» of a match, but also any field of the team and player forms), the form now always lifts it above the keyboard. Before, it only worked some of the time: the form started to scroll, stopped halfway, and the coach typed into a field hidden by the keyboard. This was finding F-M-04 of spec 002, where the Maestro flow `us2-match-and-call-up` stopped at the home score on Android. iOS does not change.

The same flow then reached a check it had never reached on this emulator and failed on a Maestro artefact, not on the app: Gboard's suggestion strip showed the whole 501-character note. The flow now closes the keyboard before that check, as it already did for the 41-character names.

## How: files touched and new pieces

- `src/ui/form-scroll.tsx`: the Android keyboard handling of the shared form component.
  - `scrollFocusedFieldAbove(scroll, keyboardTop)`, a new function: it measures the focused field on the screen and inside the scrollable content, works out how far the form is really scrolled and how much of the field the keyboard hides, and scrolls by that amount when something is hidden.
  - `useScrollToFocusedField()` stores the top of the keyboard when it shows (`keyboardDidShow`), forgets it when it hides (`keyboardDidHide`), and returns an `onLayout` handler for the ScrollView that calls the function again while the keyboard is open.
  - The form no longer remembers its scroll position from `onScroll` events.
- `tests/support/keyboard-spies.ts`: `layOut()` describes where the form, the field and the content really are, and `recordKeyboard()` can also hide the keyboard and report which listeners were removed. The three screen tests that use `focusFieldAt()` go through it unchanged.
- `tests/app/form-scroll.keyboard.test.tsx`: tests for scrolling from the real position and for the scroll after a layout change; `tests/app/player-screen.keyboard.test.tsx` and `tests/app/match-details.keyboard.test.tsx`: their unmount tests now expect both keyboard listeners to be removed.
- `e2e/us2-match-and-call-up.yaml`: one `runFlow: subflows/commit-typed-text.yaml` before the «not visible» check of the 501-character notes.

## Why: decisions along the way

- **The first diagnosis was wrong, and the form records it.** Reproducing the failure with a short flow, a fast scroll followed by a tap failed and a slow one passed, so the first form blamed a scroll position remembered from `onScroll` events that went stale after a fling. The change to measure the real position was made and verified, and the case still failed on the emulator with the same screen. Screenshots after each step and a temporary build with logs (never committed) showed the real cause: `keyboardDidShow` starts an animated scroll while the form still has its full height (834 dp, so it can only scroll 169), and the KeyboardAvoidingView then shrinks the form to 578 dp, which cancels the animation halfway. The failing short flow had not even needed a scroll before the tap. Fernando approved the revised form, and the folder and branch keep their first name.
- **Scroll again on `onLayout`, not after a delay.** The layout event arrives when the form has its final size, whatever the device's speed; a timer would guess. When the field is already visible the second measurement finds nothing hidden and does not scroll.
- **The measurement of the real position stays.** The second scroll must start from where the first one stopped (0 or about 85 dp in the logs), which only measuring gives.
- **The 210 px the KeyboardAvoidingView leaves behind the keyboard are left as they are.** It computes the overlap from its own position and does not count the header; fixing it with `keyboardVerticalOffset` would not remove the race and would change the size of every form.
- **The extra Maestro step was asked for before it was added,** as the form said; Fernando approved it.
- **Codex's findings:** F-SC-01 (no `review.md` and `summary.md` with the verification and the Maestro runs) is answered by those two files; F-SC-02 (a test comment that still blamed the fling) was fixed in `4b6fd58`.

## To learn, with the real code

- **A race between JavaScript and native layout.** In `useScrollToFocusedField()` the `keyboardDidShow` listener and the KeyboardAvoidingView's change of height both follow the keyboard, and their order is not guaranteed. `onLayout={onLayout}` on the ScrollView runs after every change of its size, so the scroll is tried again when the size is final.
- **Window coordinates versus content coordinates.** `field.measureInWindow` gives the field's place on the screen now; `field.measureLayout(content, …)`, with `content = scroll.getInnerViewRef()`, gives its place inside the scrollable content, which does not move when the form scrolls. `realOffset = fieldInContent - (fieldTop - scrollTop)` is how far the content has moved up.
- **Refs as memory between events.** `keyboardTop` is a `useRef`: it keeps the keyboard's top between the keyboard event and the later layout events without causing a render, and `null` means «no keyboard».
- **Why Jest could not catch it.** Jest has no real keyboard, layout or animation: the tests check what the form asks for with measurements chosen by the test. The emulator and the logs are what showed the race.

## To check it

- On the Android emulator, Release build: open «Nuevo partido», tap the home score and type; the field and the digits stay above the keyboard. The same with the away score, «Notas», and after scrolling the form first.
- `maestro test e2e/us2-match-and-call-up.yaml` on the Android emulator and on the iPhone 17 simulator (results in [review.md](review.md)).
- `npm run verify` on the branch, and the CI of the PR.

## Review

- **Codex** (commit `b44995c`): no blocking finding; one important (F-SC-01) and one minor (F-SC-02), both answered. [codex-review.md](codex-review.md), [review.md](review.md)
- **Security:** not run. The change touches no dependency, data, navigation or configuration (AGENTS.md, "Change levels").

## Pending

- Not covered: the Android tablet, a real Android device, other Android versions and keyboards other than Gboard.
- The KeyboardAvoidingView still leaves the form 210 px behind the keyboard on Android. It does no harm now; it is noted in case a form ever needs that space.
- The iPhone 17 simulator with iOS 27.2 used by earlier runs became unavailable (its runtime was not found) after the app restarted on 2026-12-04; the iOS run used the iPhone 17 with iOS 26.5.
- Spec 002's `review.md` calls F-M-04 «a flow defect, not an app defect». It is an app defect; that line belongs to spec 002 and is not changed here.
