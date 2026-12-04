# Review · SMALL-20

## Codex review (phase 8)

- Source: `codex-review.md` in this folder (commit b44995c, branch `fix/android-keyboard-after-fling` against `main`).
- Codex verdict: **changes requested**. No blocking finding.

| ID      | Severity  | File:line                                                            | Summary                                                                                                                                               | Decision                                                                                                              |
| ------- | --------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| F-SC-01 | Important | specs/small-changes/SMALL-20-android-keyboard-after-fling/form.md:44 | `review.md` and `summary.md` are listed but missing; no verification output for the final revision and no Release Maestro results on Android and iOS. | Answered: this file now records the verification and the Maestro runs of the final revision, and `summary.md` exists. |
| F-SC-02 | Minor     | tests/app/form-scroll.keyboard.test.tsx:12                           | Test comment attributes the defect to stale scroll events after a fling, which contradicts the revised diagnosis (layout race).                       | Fixed in `4b6fd58` (comments only).                                                                                   |

Note: the IDs F-SC-01 and F-SC-02 are assigned here for traceability; Codex did not give IDs.

Codex also reported that Jest could not run in its environment (`jest: command not found`), so runtime behaviour and full verification were not confirmed by the review.

## Security

Not run: the change touches no dependency, data, navigation or configuration (`AGENTS.md`, "Change levels").

## Reproduction and diagnosis (2026-12-04)

Android 17 emulator `Medium_Phone_API_37.0` (1080×2400, density 2.625, English, gesture navigation, Gboard), Release builds (arm64), Maestro 2.12.1, short flows kept outside `e2e/`.

| Build                                                                     | Short flow (new match, tap the home score, type) | Result                                   |
| ------------------------------------------------------------------------- | ------------------------------------------------ | ---------------------------------------- |
| Spec 002 build (before SMALL-20)                                          | run A                                            | fails: the field ends under the keyboard |
| `2dcbe2a` (real position measured)                                        | run A                                            | fails, same screen                       |
| Temporary build with logs and a re-scroll on `onLayout` (never committed) | run A, 3 times                                   | passes 3 of 3                            |
| `b44995c` (the approved fix)                                              | run A, 3 times                                   | passes 3 of 3                            |

Logs of the temporary build (dp): at `keyboardDidShow` the form still measured 834 high, so it could scroll at most 169 of the 180 asked; the KeyboardAvoidingView then shrank it to 578 and the animated scroll stopped at 0 or about 85. With the re-scroll, the layout event at 578 scrolled to 181 and the field stayed above the keyboard.

## Maestro (phase 9)

| Flow                                                                                                                                           | Device                                       | Build                | Result                                                                                                                                                                                                             |
| ---------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `us2-match-and-call-up`                                                                                                                        | Android 17 emulator, `Medium_Phone_API_37.0` | Release at `b44995c` | went past «123» (F-M-04 fixed); failed at step 260, the «not visible» check of the 501-character notes: Gboard's suggestion strip showed the whole word, the field held 500 (`~/.maestro/tests/2026-12-04_203808`) |
| `us2-match-and-call-up`, with `commit-typed-text.yaml` before that check (the steps committed in `0018d95`; only the two comment lines differ) | same                                         | same                 | **passes**, exit 0, 296 completed steps (`~/.maestro/tests/2026-12-04_204731`)                                                                                                                                     |
| `us2-match-and-call-up` at `0018d95`                                                                                                           | iPhone 17 simulator, iOS 26.5                | Release at `0018d95` | **passes**, exit 0, 286 completed steps (`~/.maestro/tests/2026-12-04_210247`)                                                                                                                                     |

The iPhone 17 with iOS 27.2 used by earlier runs is listed as unavailable (runtime not found) since the app restarted on 2026-12-04, so the iOS 26.5 one was used. Not run: the Android tablet, a real device, and the other flows. The team and player forms share the component; on Android they were only covered by Jest in this change.

After the runs the Android emulator got back the spec 002 build that was installed before them.

## Verification (final revision)

`scripts/verify.sh` on `e7c44db` (2026-12-04): exit 0, "All checks passed". Types, lint, format, no focused or skipped tests, 380 of 380 suites and 4557 of 4557 tests, traceability OK, database "Everything's fine", Expo Doctor 20/20, mutation testing skipped (no change in `src/domain/`), no dependency issues, no leaks, static analysis passed. A first run on the same commit failed only the format check, on this file while it was being written; it was formatted and the run repeated. Earlier runs: green on `2dcbe2a` and on `b44995c`.
