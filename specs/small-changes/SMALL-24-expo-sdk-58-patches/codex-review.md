# Codex review

- Date: 2026-12-10 15:57
- Branch: fix/expo-sdk-58-patches against main
- Commit: 77c8375

Reviewed commit `77c8375`. **No BLOCKING findings; one IMPORTANT finding; no MINOR findings.**

The requested `git diff main...HEAD` includes earlier merged work because local `main` is 72 commits behind `origin/main`. Comparing against `origin/main` isolates SMALL-24 to `package.json`, `package-lock.json`, `form.md` and `review.md`.

**F-S24-01 — IMPORTANT — Native validation is not documented despite “nothing pending.”**  
File: [form.md:60](/Users/rekeny/code/planificador-periodos/specs/small-changes/SMALL-24-expo-sdk-58-patches/form.md:60)

The form says there is nothing left to test and that SMALL-23’s APK covers these versions. However, the committed reports contain no results for the planned iOS/Android navigation, picker, back-navigation and deep-link checks. [review.md:65](/Users/rekeny/code/planificador-periodos/specs/small-changes/SMALL-24-expo-sdk-58-patches/review.md:65) explicitly excludes those checks. SMALL-23’s branch still declares the previous dependency versions, so its device test needs artifact evidence before it can substantiate this claim. The local iOS build succeeded, but compilation alone does not establish those runtime outcomes.

**Concrete fix:** record the tested commit, platform/build, resolved dependency versions and outcome of each planned check. Identify the SMALL-23 APK and establish which versions it contains, or repeat its device check. Keep unfinished checks pending and add `summary.md` when closing.

Checks by category:

1. **Requirements and scope:** no additional findings. All six approved version changes are implemented; the lockfile counts match the report. SMALL-24 introduces no RF/E IDs.
2. **Constitution, layers, conventions and glossary:** no findings in the SMALL-24 delta.
3. **Test integrity:** no findings. SMALL-24 changes no tests; focused/skipped-test detection and traceability pass.
4. **Security:** no additional findings from static inspection. Changed lock entries use npm registry URLs and integrity hashes, with no newly introduced install scripts. App configuration, queries, logging and permissions are unchanged. The installed router retains the running-link guard; the upstream change concerns external redirects at startup. [Upstream PR](https://github.com/expo/expo/pull/54867)
5. **Explanations and reports:** F-S24-01 above. `summary.md` is absent, so its explanation cannot yet be assessed.
6. **Simplicity and efficiency:** no findings.

Independent verification was limited: formatting passed, but Jest stopped before running tests because the read-only sandbox prevented cache writes. `tsc --noEmit` failed at [not-found.test.tsx:92](/Users/rekeny/code/planificador-periodos/tests/app/not-found.test.tsx:92) because generated route types reject the deliberately unknown pathname. That test is unchanged; I have not established this as a SMALL-24 regression. The recorded full green verification therefore remains unconfirmed by this review.
