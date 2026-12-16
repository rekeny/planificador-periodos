# Summary · SMALL-25 Native iOS controls in Spanish

- **Date:** 2026-12-10
- **Branch:** `fix/ios-native-spanish`
- **Form:** [form.md](form.md), approved by Fernando on 2026-12-10

## What was done and what changes for the user

On iOS, the date and time pickers of a match and the system menus now show Spanish, whatever the language and region of the phone. Before, the calendar and «Paste» / «AutoFill» were in English, and with a phone in English (US) the time was shown with «a.m.» and «p.m.».

## How: files touched and new pieces

- `src/ui/date-time-field.tsx`: the two iOS pickers get `es_ES` instead of `es-ES`.
- `app.json`: `expo.ios.infoPlist.CFBundleDevelopmentRegion` is `es`.
- `e2e/us2-match-and-call-up.yaml`, `e2e/us6-matches.yaml`, `tests/support/e2e-flows.ts` and `tests/support/us6-scenes.ts`: the iOS selector for the previous month also matches «Mes anterior».
- `tests/plugins/ios-development-region.test.ts` (new): the configuration declares the Spanish region, in the normal and in the production variant.
- `tests/app/new-match.date-time-locale.test.tsx`, `tests/app/new-match.time-states.ios.test.tsx` and `tests/plugins/production-dev-client-residue.test.ts`: made stricter.
- No dependency added, removed or changed.

## Why: decisions along the way

- **Two causes, two fixes:** the picker ignored `es-ES`, and the app did not tell iOS that it is a Spanish app. Neither fix alone covers both the pickers and the system menus.
- **The development region, not `expo-localization`:** one line of configuration, with no new dependency and no per-app language setting that RF-012 does not want.
- **A Release build for the simulator check:** it needs no development server and has no developer menu.
- **No Maestro run:** Maestro is not installed on this Mac, and the developer chose not to install it for this change (2026-12-10).
- **Audit and review:** the Security role and Codex found nothing (see [review.md](review.md)).

## To learn, with the real code

- **Two ways to write a locale:** `es-ES` is the language tag that JavaScript uses; Apple's list has `es_ES`. `@expo/ui` looks the value up in that list and, if it is not there, does nothing and says nothing:

  ```tsx
  const IOS_LOCALE = "es_ES";
  ```

- **`Info.plist` and Continuous Native Generation:** `ios/` is not edited. `app.json` is the source, and `prebuild` writes `CFBundleDevelopmentRegion` into the native file, so the app has to be built again.
- **What a test double cannot show:** Jest replaces the native picker, so the test passed with `es-ES`. It can only check which value is sent; what iOS does with it was seen on the simulator.

## To check it

```bash
npm run ios
```

With the phone in Spanish and then in English (US): open «Nuevo partido», check the date button and the calendar, press «Añadir hora» and check the 24-hour time, and long press on «Local».

## Risks and pending

- Device test by the developer.
- The `us2` and `us6` flows were not run, so the new selector is checked only against the system string tables and the Jest tests of the flows.
- On the simulator, the time and the long-press menu were checked with the phone in English (US), not in Spanish.
- With a phone in a region where the week starts on Sunday, the calendar still starts on Sunday.
- Android is not part of this change.
