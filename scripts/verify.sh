#!/usr/bin/env bash
# Single verification command. Agents run it after every task and CI runs it on every pull request.
# Every step must pass. Set FORCE_MUTATION=1 to run mutation testing without domain changes.
set -euo pipefail
cd "$(dirname "$0")/.."

step() { printf '\n\033[1m▶ %s\033[0m\n' "$1"; }

require_tool() {
  if ! command -v "$1" >/dev/null 2>&1; then
    echo "Missing tool: $1. Install it with: $2" >&2
    exit 1
  fi
}

domain_has_code() {
  [ -d src/domain ] && [ -n "$(find src/domain -type f \( -name '*.ts' -o -name '*.tsx' \) \
    ! -name '*.test.ts' ! -name '*.test.tsx' -print -quit)" ]
}

domain_changed() {
  local base changes=""
  base="$(git merge-base HEAD origin/main 2>/dev/null || true)"
  # Without a base, or when HEAD is the base (push to main), we cannot tell what changed:
  # run mutation testing to be safe.
  if [ -z "$base" ] || [ "$base" = "$(git rev-parse HEAD)" ]; then return 0; fi
  changes="$(git diff --name-only "$base" -- src/domain)"
  changes="${changes}$(git status --porcelain -- src/domain)"
  [ -n "$changes" ]
}

require_tool gitleaks "brew install gitleaks"
require_tool osv-scanner "brew install osv-scanner"
require_tool semgrep "brew install semgrep"

step "Route types"
# Expo Router writes the types of the routes only while the dev server runs, and tsconfig.json
# includes them, so without them a link to a route that does not exist passes "Types". `customize`
# writes them without a server (docs: typed routes, "generate these types ... on the CI"). It exits
# with 0 even when it cannot generate them, so the old file is removed first and the new one checked.
# Telemetry is off, as in the Semgrep step. On a damaged project it may also rewrite tsconfig.json or
# .gitignore or install packages: if its output says so, read `git status`.
rm -f .expo/types/router.d.ts
CI=1 EXPO_NO_TELEMETRY=1 npx expo customize tsconfig.json
if [ ! -f .expo/types/router.d.ts ]; then
  echo "Route types were not generated: .expo/types/router.d.ts is missing." >&2
  exit 1
fi

step "Types"
npx tsc --noEmit

step "Lint"
npx eslint . --max-warnings 0

step "Format"
npx prettier --check .

step "Focused or skipped tests"
if [ ! -x scripts/check-focused-tests.sh ]; then
  echo "scripts/check-focused-tests.sh is missing or not executable." >&2
  exit 1
fi
if ! scripts/check-focused-tests.sh; then
  echo "Remove .only, .skip, x-prefixed and f-prefixed tests before finishing." >&2
  exit 1
fi

step "Tracked files under .claude/worktrees"
# Jest, ESLint and Prettier leave that folder out, so a file committed there would escape them
# (SEC-SMALL31-1). Assigned first so that `set -e` stops the script if git fails.
tracked_worktree_files="$(git ls-files .claude/worktrees)"
if [ -n "$tracked_worktree_files" ]; then
  echo "Git tracks files under .claude/worktrees/, which the checks leave out:" >&2
  echo "$tracked_worktree_files" >&2
  echo "Untrack them with: git rm -r --cached .claude/worktrees" >&2
  exit 1
fi

step "Tests and coverage"
npx jest --ci --coverage

step "Traceability"
node scripts/check-traceability.mjs

if [ -f drizzle.config.ts ]; then
  step "Database schema and migrations"
  npx drizzle-kit check
fi

step "Expo Doctor"
npx expo-doctor@1.21.6

if domain_has_code && { [ "${FORCE_MUTATION:-0}" = "1" ] || domain_changed; }; then
  step "Mutation testing"
  # CI sets STRYKER_INCREMENTAL=1: only mutants whose code or tests changed are run again,
  # using the file cached between runs. STRYKER_FORCE=1 reruns every mutant and rebuilds the file.
  stryker_args=()
  if [ "${STRYKER_INCREMENTAL:-0}" = "1" ]; then
    stryker_args+=(--incremental --incrementalFile reports/stryker-incremental.json)
    if [ "${STRYKER_FORCE:-0}" = "1" ]; then stryker_args+=(--force); fi
  fi
  npx stryker run ${stryker_args[@]+"${stryker_args[@]}"}
else
  step "Mutation testing (skipped: no domain changes)"
fi

step "Dependencies"
AUDIT_JSON="$(mktemp)"
npm audit --omit=dev --json >"$AUDIT_JSON" || true # a non-zero exit only means "found something"
node scripts/check-npm-audit.mjs <"$AUDIT_JSON" || { rm -f "$AUDIT_JSON"; exit 1; }
rm -f "$AUDIT_JSON"
osv-scanner scan source --lockfile=package-lock.json

step "Secrets"
gitleaks git --redact --no-banner

step "Static analysis"
semgrep scan --config p/typescript --config p/react --config p/secrets --error --metrics=off --quiet src scripts

printf '\n\033[1;32m✔ All checks passed\033[0m\n'
