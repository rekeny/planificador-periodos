# SMALL-25 · Review

## Verification (2026-12-10)

`scripts/verify.sh` exits 0 on commit `c96bffc`, after merging `main` with the SMALL-24 updates: types, lint, format, no focused or skipped tests, 438 suites and 5243 tests passed with coverage, traceability, database, Expo Doctor 20/20, dependencies, secrets and static analysis. Mutation testing was skipped: `src/domain/` does not change. A first run, before that merge, failed only in Expo Doctor, on six packages that `main` had outdated.

The simulator check and the Security audit below were run before that merge, on the same changed files.

## Check on the simulator (2026-12-10)

Release build of the branch before its commit (`npx expo run:ios --configuration Release`) on an iPhone 18 Pro simulator, iOS 27.2. The phone language and region were set with launch arguments. Nothing was saved in the app, and the build that was installed before was put back afterwards.

| Check                    | `en-US`, `en_US`          | `es-ES`, `es_ES`          |
| ------------------------ | ------------------------- | ------------------------- |
| Date button              | «10 dic 2026»             | «10 dic 2026»             |
| Calendar                 | Spanish, week from Sunday | Spanish, week from Monday |
| Time after «Añadir hora» | «12:00», 24-hour wheels   | not checked               |
| Long press on «Local»    | «Pegar», «Autorrellenar»  | not checked               |

The built `Info.plist` has `CFBundleDevelopmentRegion` «es».

## Security

Audit of the working tree against `HEAD` (704238a) and `origin/main` (2026-12-10).

**No findings:** nothing blocking, important or minor.

- **Configuration:** the only setting that changes is `CFBundleDevelopmentRegion`. `expo config --type introspect` was compared with `app.json` before and after, with and without `APP_VARIANT=production`: apart from the paths of the two copies compared, the one difference is «$(DEVELOPMENT_LANGUAGE)» becoming «es». The URL schemes, App Transport Security, usage descriptions, Android permissions, blocked permissions and `allowBackup: false` are the same. The production variant still blocks `INTERNET`, has no `exp+` scheme and keeps `NSAllowsArbitraryLoads: false` next to the new key.
- **Backup exclusion:** `app.json` still lists `./plugins/with-backup-exclusion.js` once, and the generated `AppDelegate.swift` in the worktree has the tagged block once, inside the launch function and before `let delegate = ReactNativeDelegate()`.
- **Data, navigation and network:** the change in `src/` only passes a constant locale to the two iOS pickers. It adds no route, link, query, log, stored data or network call.
- **Dependencies, workflows and scripts:** unchanged, as are `plugins/` and `app.config.js`.
- **Checks:** `npm audit` has no unapproved high or critical advisory, OSV-Scanner finds no issue outside the approved exceptions, gitleaks (history, and the changed or new files and folders) and Semgrep are clean, and the tests in `tests/plugins/` pass (134).
- **Not checked:** no Android prebuild (its configuration does not change) and no MobSF, which belongs to the release.

## Maestro (phase 9)

Not run, by decision of the developer on 2026-12-10: Maestro is not installed on this Mac and is not installed for this change. The new previous-month selector of `us2-match-and-call-up.yaml` and `us6-matches.yaml` rests on the system string tables of iOS 27.2 and on the Jest tests of the flows, not on a run.

## Codex review (2026-12-10)

Source: `codex-review.md` in this folder, commit `59fe0c6`, branch `fix/ios-native-spanish`, compared with `origin/main` because local `main` is 79 commits behind it.

| Severity  | Finding                    | Status |
| --------- | -------------------------- | ------ |
| Blocking  | None                       | —      |
| Important | None                       | —      |
| Minor     | None in the SMALL-25 delta | —      |

Codex's review by category: requirements and scope, constitution and architecture, test integrity, security, explanations and reports, and simplicity and efficiency, with no findings in any of them.

Points left open by the review, for the orchestrator:

- `summary.md` is absent, so the accuracy of the explanations is checked only at closure.
- Jest did not run inside the Codex sandbox (read-only cache), so Codex did not confirm the full verification or the simulator results. They rest on the verification and simulator sections above.
- The diff requested as `main...HEAD` included earlier merged work because local `main` is stale; the review used `origin/main`.

Verdict: no open blocking finding. Maestro is still not run (waived by the developer, see the section above).
