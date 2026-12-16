# Small change form · Native iOS controls in Spanish

- **Date:** 2026-12-10
- **Branch:** `fix/ios-native-spanish`, from `main`
- **Approved by:** Fernando, 2026-12-10 (chat)

## What

On iOS, the native date and time pickers and the system menus show Spanish, whatever the language and region of the phone.

## Why

RF-012 and constitution principle 7 ask for an interface only in Spanish. Reproduced on the iPhone 18 Pro simulator (iOS 27.2), with the installed development build. There are two separate causes:

1. **`locale="es-ES"` does nothing.** `@expo/ui` 58 applies it only if `Locale.availableIdentifiers` contains the value (`ios/Modifiers/EnvironmentModifier.swift`), and that list uses `es_ES`, with an underscore. With the phone set to English (US), the time picker also shows 12-hour time («12:00 p.m.»), which breaks RF-083.
2. **The app does not declare Spanish to iOS.** `Info.plist` has `CFBundleDevelopmentRegion` «en» and no localizations, so system texts are in English, even on a Spanish phone («Paste», «AutoFill» on a long press in a text field).

| Phone      | Today                          | `es_ES` only                                  | Development region `es` only              |
| ---------- | ------------------------------ | --------------------------------------------- | ----------------------------------------- |
| es-ES      | «10 Dec 2026», «December 2026» | «10 dic 2026», 24 h                           | «10 dic 2026», «Diciembre de 2026», «LUN» |
| en-US      | English                        | «10 dic 2026», 24 h, week starts on Sunday    | «Dic 10, 2026», «12:00 p.m.»              |
| Paste menu | «Paste», «AutoFill»            | not changed (it does not depend on this prop) | «Pegar», «Autorrellenar», also with en-US |

The `es_ES` column was checked with a throwaway copy of the project, and the region column with a copy of the installed `.app` whose `Info.plist` was edited. The repository was not touched, and the original app is installed again.

## How

- `src/ui/date-time-field.tsx`: `locale="es_ES"` on both pickers.
- `app.json`: `expo.ios.infoPlist.CFBundleDevelopmentRegion: "es"`. `expo config --type introspect` shows it reaches `Info.plist`, with and without `APP_VARIANT=production`.
- Tests (below).
- `e2e/us2-match-and-call-up.yaml` and `e2e/us6-matches.yaml`: the iOS selector for the previous month was `(?i)previous.*|anterior.*`, which has to match the whole label, so it missed the Spanish label of iOS, «Mes anterior» (read in the system string tables of iOS 27.2, `calendar.change.month.decrement`). It is now `(?i)previous.*|(mes )?anterior.*`, in the two flows and in `tests/support/e2e-flows.ts` and `tests/support/us6-scenes.ts`. Not yet run with Maestro.
- No new dependency. `ios/` is not edited by hand: it is generated again.

Discarded:

- `expo-localization` with `supportedLocales`: a new dependency, and it adds a per-app language setting that RF-012 does not want.
- Top-level `locales` with `CFBundleAllowMixedLocalizations`: needs one JSON file per language, only to translate permission texts.
- `CFBundleLocalizations`: not needed, the development region alone was enough.

## Why it is small

It fixes a bug against RF-012 and RF-083, which already describe the behaviour. It does not touch `src/domain/`. It changes the configuration, so it needs the Codex review and the Security audit.

## Tests

- `tests/app/new-match.date-time-locale.test.tsx`: the iOS cases ask for exactly `es_ES`. Today's expression, `^es([-_]ES)?$`, accepts the value that does not work. It is made stricter, not weaker.
- A new test in `tests/plugins/`: the configuration has the Spanish development region, in the normal and in the production variant (RF-012).
- `tests/app/new-match.time-states.ios.test.tsx`: the iOS time picker is now asked for exactly `es_ES`, with the same expression made stricter.
- `tests/plugins/production-dev-client-residue.test.ts`: it assumed that `app.json` has no `ios.infoPlist`. It now requires exactly the Spanish region block there (plus the ATS block in production), so it is not weaker.

They fail before the change and pass after it.

## To learn

- **Locale identifiers:** `es-ES` (language tag, used by JavaScript `Intl`) and `es_ES` (the form in Apple's list) name the same thing, but a text comparison treats them as different.
- **`Info.plist` and Continuous Native Generation:** `app.json` is the source, and `prebuild` writes the native file.
- **Why a double did not catch it:** Jest replaces the native picker, so it can only check which value is passed, not what iOS does with it.

## To check it

On the iOS simulator, after `npm run ios` (the native change needs a new build), once with the phone in Spanish and once in English (US):

1. «Nuevo partido»: the date button and the calendar are in Spanish.
2. «Añadir hora»: the time is in 24-hour format.
3. Long press on «Local»: the menu is in Spanish.

## Pending

- With a phone in a region where the week starts on Sunday, the calendar still starts on Sunday: `@expo/ui` has no way to set the calendar. The texts are Spanish.
- Android is not part of this change: its calendar keeps following the phone language, as accepted on 2026-11-14.
