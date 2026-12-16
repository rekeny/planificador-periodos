# Planificador de periodos

An iOS and Android app that helps youth basketball coaches plan which periods each player plays. It warns when the plan breaks the rules of the format (4, 6 or 8 periods) and never blocks the coach, except that a period never has more than 5 X. It works offline and all data stays on the device. The app is in Spanish.

**Status:** version 1 (spec 001) is finished and closed. It is not in the stores yet: the Android APK is shared directly with some coaches (ADR-009). How a release is built and shared is in [`docs/release.md`](docs/release.md).

## How it is built

- **Technology:** Expo (React Native) with strict TypeScript and Expo Router. The stack and the layers are in [`docs/architecture.md`](docs/architecture.md).
- **Process:** spec-driven development with AI agents. The rules are in [`AGENTS.md`](AGENTS.md), the principles in [`docs/constitution.md`](docs/constitution.md) and each feature in [`specs/`](specs/).
- **Review:** the code review is done by Codex; the automatic verification, by [`scripts/verify.sh`](scripts/verify.sh).

## Local setup

Requirements:

- macOS with Xcode and an iOS simulator;
- Android Studio with an emulator;
- Node 22 or later, in the version of `.nvmrc`;
- Maestro 2.7.0 or later, from maestro.dev, for the end-to-end flows in `e2e/`;
- CocoaPods;
- gitleaks, osv-scanner and semgrep (`brew install cocoapods gitleaks osv-scanner semgrep`).

```bash
npm install
npm run ios       # iOS simulator
npm run android   # Android emulator
npm run verify    # full verification
maestro test e2e/<flow>.yaml   # one end-to-end flow, on a Release build
```

## Structure

```text
src/app/      screens and navigation
src/ui/       components that render
src/state/    match session and undo
src/data/     database and repositories
src/domain/   rules of the regulations, pure
src/i18n/     Spanish texts
tests/        tests outside src: screens, scripts, plugins, setup and helpers
e2e/          Maestro flows
plugins/      config plugins for native settings
scripts/      verification, review and tooling scripts
specs/        one folder per spec, and small changes in specs/small-changes/
docs/         constitution, architecture, security and decisions
.agents/      agent roles and templates
```

The full structure is in [`docs/architecture.md`](docs/architecture.md), "Structure".

## Licence

No licence: the code is public to read, but all rights are reserved.
