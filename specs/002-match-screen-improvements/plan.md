# Plan · 002 Match screen improvements

- **Spec:** [spec.md](spec.md) (RF-089–RF-111, E-034–E-065, D53–D78)
- **Level:** Large
- **Status:** Draft <!-- Draft | Approved -->
- **Approved by:** — <!-- name and date -->
- **ADR:** [ADR-008](../../docs/decisions/ADR-008-spec-002-glossary-and-task-ids.md) (Proposed): glossary terms, the grid colour file and global task IDs.
- **Branch:** `002-match-screen-improvements`, one delivery, one PR (see "Deliveries").

## Explanation before running

- **What:** four improvements to the match screen, all asked for after the iPad test. (1) A player in red gets their whole row shaded red, from the name to the last overtime, so nobody misses it during a match; the legend says «Fila en rojo: …» and VoiceOver and TalkBack say it too. (2) Every cell of the grid gets a thin grey border and the rows alternate white and very light grey, so each X sits clearly in its own row and period. (3) The match details screen (the one «Editar» opens) gets «Limpiar cuadrícula», which asks first and then empties every cell; one press of «Deshacer» brings everything back. (4) A «Bloquear» button next to «Deshacer» locks the match screen: taps, long presses, buttons and every way of leaving stop working, while scrolling and reading still work; holding «Desbloquear» for 2 seconds unlocks it.
- **How:** 19 tasks, T101–T119, one commit each, in the order of `tasks.md`:
  1. **Documents first (T101, T102).** ADR-008 is accepted and its glossary rows go to `docs/architecture.md`, so the code can use the new names; ADR-004's counter line is updated; spec 002 goes to "In progress"; spec 001 gets a dated note on each requirement that spec 002 reads differently, and stays "Closed".
  2. **US3 · Row in red (T103–T106).** No rule changes: the domain already says who is in red. The view examples of spec 002 are pinned in tests (T103), the colours are chosen with their contrast checked by a test (T104), the row is shaded across the player column and the cells, with the light red cell's own border (T105), and the legend text and the screen-reader phrase change (T106).
  3. **US2 · Grid lines (T107).** Borders and alternating shading in the cells, the player column and the header row, without changing any size.
  4. **US1 · Clear the grid (T108–T110).** A pure domain function empties the marks (T108); the session saves the clear like any other change of marks, in one transaction and with one undo entry (T109); the details screen gets the button and its confirmation (T110).
  5. **US4 · Lock (T111–T115).** The session store learns `locked` and refuses every change while it is set (T111); the screen gets «Bloquear», the greyed buttons and «Pantalla bloqueada» (T112), the hint (T113), the 2-second «Desbloquear» (T114), and blocks leaving the match (T115).
  6. **Checks and close (T116–T119).** Maestro flows on iOS and Android (T116, T117), the device checklist by hand (T118), and the closing task (T119).
  - **Files.** `src/domain/clear-grid.ts` (new). `src/state/`: `match-session-clear.ts` and `match-session-lock.ts` (new), plus one guard line in each existing action file, `match-session-store.ts` and `match-view.ts`. `src/ui/theme/grid-colors.ts` (new) and `warning-colors.ts`; `src/ui/grid/`: `row-colors.ts`, `lock-hint.tsx`, `unlock-control.tsx`, `use-match-lock.tsx` (new), and `grid-cell.tsx`, `player-column.tsx`, `column-header.tsx`, `match-grid.tsx`, `grid-toolbar.tsx`, `match-body-actions.tsx`, `match-header-buttons.tsx`, `use-match-actions.tsx`; `src/ui/match-clear-grid.tsx` (new); `src/app/matches/[matchId]/index.tsx` and `edit.tsx`; `src/i18n/es.json`. No change in `src/data/`: the clear uses the existing `saveCellChanges`. New Maestro flows `e2e/002-*.yaml`.
- **Why:**
  - **The lock lives in the session store, next to the Undo history.** The spec says the lock behaves exactly like the history: it survives rotation and going to the background, and it ends when the coach leaves the match or the app is closed (RF-108). The session store already lives exactly that long. And because every action of the store checks `locked` first, nothing can change while locked even if some path in the interface is forgotten, which is how the questions of spec 001 already work (D3-7). Discarded: a `useState` in the screen (each action would be blocked only where a button remembers to check it) and saving the lock in the database (the spec says it is not saved).
  - **Clearing is "one more change of marks".** The session already saves any change of marks with `commitMarkChange`: it reads first, writes every changed cell in one SQLite transaction, pushes one undo entry with the previous state of every cell, and publishes. A clear is the grid with no marks, so the same function saves it at once (RF-091), fails cleanly (RF-092) and is undone in one press (RF-093) with no new database code. Discarded: a new repository function that deletes every mark of the match with one SQL statement (a second path for the same job, and the undo entry would still have to be built from the grid).
  - **One mechanism blocks every way of leaving.** `usePreventRemove`, which Expo Router added in SDK 58, stops the screen from being removed and tells us so; the native stack of SDK 58 passes it to iOS as "prevent native dismiss", so it covers the header back button, the iOS swipe-back and the Android Back button and gesture at once, and every one of them shows the hint (RF-105). Discarded: `gestureEnabled: false` (the swipe would do nothing and show no hint), replacing the back button with our own (it would lose the native look), and our own `BackHandler` listener (the router already turns Android Back into a "go back" that `usePreventRemove` blocks; it stays as the fallback if the device check shows otherwise).
  - **The lock takes no height.** On the 5th-generation iPad the grid of 12 players only just fits (spec 001, RF-081). So «Pantalla bloqueada» goes in the empty corner above the player column, the hint floats over the grid for 3 seconds without moving anything, and «Bloquear» and «Desbloquear» take the same place next to «Deshacer».
  - **Colours chosen by numbers.** The row in red, the light red cell and the warning banner get three different reds, text and marks stay dark, and a test computes the WCAG contrast of every pair (RF-100), so it is not left to anyone's eye.
  - **Only one change in `src/domain/`, and no new dependency.** The clear is a pure function, so mutation testing runs from T108 on. The 2-second progress uses React Native's own `Animated`; no haptics and no keep-awake (D77).
  - **One branch and one PR.** 19 tasks, about the size of D3 of spec 001, and the four stories share the same screen files; three device checks and three Codex reviews for parts that cannot be used apart would cost more than they find (ADR-004 split spec 001 because it had 88 requirements).
- **To learn:**
  - **TypeScript:** adding a field to a store type and to its `EMPTY` value; `Pick<…>` to give each slice of the store only its own actions; a pure function that returns a new object instead of changing the old one (`{ ...grid, marks: {} }`).
  - **React:** state that lives longer than a screen (a store) against state that lives with the screen (`useState`); timers with `setTimeout` and their cleanup in `useEffect`; a list where each row's colour depends on its index (`rows.map((row, index) => …)`).
  - **React Native:** `Pressable` with `onPressIn` and `onPressOut` to time a hold; `Animated.Value` and `Animated.timing` with a completion callback, so the progress bar and the unlock share one clock; `position: "absolute"` with `pointerEvents="none"`, so the hint floats without catching touches or blocking the scroll; accessibility: `accessibilityActions` and `onAccessibilityAction` (the «Desbloquear» action of VoiceOver and TalkBack), `accessibilityState={{ disabled }}`, and an `accessibilityLabel` that adds «no cumple la regla del tramo».
  - **Expo Router (SDK 58):** `usePreventRemove`, and `navigation.setOptions` to grey the header's back button with `headerTintColor`.
  - **Tests:** a fast-check property "clear, then undo, gives the same grid back"; Jest fake timers to prove "1 second does not unlock, 2 seconds do"; the WCAG contrast formula written as a test; Maestro holding a button with a swipe that does not move.
- **To check it:**
  - `STRYKER_INCREMENTAL=1 npm run verify` green after each task from T108 on (mutation testing applies), and a full local Stryker run in T108 and T119.
  - **On a device (T118):** a player with X in P1–P4 of 6 periods turns the whole row red, his P5 still reads as light red; every cell has its border, also in landscape and on the tablet with 12 players and 8 periods. Open «Editar», press «Limpiar cuadrícula», «Cancelar» (nothing changes), then «Limpiar» (all empty, overtimes kept), go back and press «Deshacer» once (all marks back). Press «Bloquear»: tap cells, long-press, press every button, the back button, swipe back on iOS and press Back on Android: nothing changes and the hint appears; scroll still works; hold «Desbloquear» 1 second (still locked), then 2 seconds (unlocked). With VoiceOver and TalkBack: the red player is announced, and the «Desbloquear» action unlocks at once. Go to the home screen and back: still locked. Close the app from the switcher and reopen: unlocked.
  - Maestro: `e2e/002-red-row.yaml`, `e2e/002-clear-grid.yaml` and `e2e/002-lock.yaml` on Release builds of the iPhone simulator and the Android emulator, and every older flow at the close.
- **Pending (questions for Fernando, each with a recommendation):**
  1. **One delivery.** Recommended: one branch and one PR for the whole spec. Alternative: two deliveries, D1 with US3 and US2 (the look) and D2 with US1 and US4, each with its own PR, device test and Codex review.
  2. **Task IDs.** ADR-004 says task IDs start again at `T001` in each spec. Recommended (ADR-008): global IDs, so this spec uses T101–T119 and a commit like `T105 RF-098: …` can only mean one task. Alternative: T001–T019, as ADR-004 says today.
  3. **After confirming the clear.** The spec does not say where the coach ends up. Recommended: the details screen stays open, with «Limpiar cuadrícula» now inactive, as the format change does (D50); going back would lose anything typed and not yet saved with «Guardar». Alternative: go back to the grid at once.
  4. **The light red cell.** RF-099 asks that the light red cell's tint differ from the row's and from the warning banner's. Today the cell and the banner are the same `#fecaca`. Recommended: the cell becomes a paler `#fee2e2` with a 2-point dark red border (`#b91c1c`) in every row, the banner keeps `#fecaca`, and the row in red is `#fca5a5`: three different reds. Alternative: the cell keeps `#fecaca` and only gets the border; then cell and banner stay equal.
  5. **Spacing of the header buttons.** On the 5th-generation iPad in portrait (768 points wide), «Convocatoria», «Editar», «Deshacer», «Bloquear», «Añadir prórroga» and «Quitar prórroga» do not fit in the header with today's spacing (estimate in "Interface"). The spec leaves spacing outside the grid out of scope. Recommended: in the header only, each button's side padding goes from 12 to 8 points and the gap from 8 to 4. Alternative: keep the spacing and accept that, with an overtime, the header of the iPad in portrait may be cut; the device check decides and a finding goes to you.

## Constitution check

| Principle                              | Met? | How                                                                                                                                                                                                                                                                                                                                               |
| -------------------------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Inform, never block                 | Yes  | The row in red is only drawn, never refuses a mark. The lock blocks the match screen only because the coach turns it on, and the coach turns it off; Fernando confirmed it needs no ADR (D75). The clear only removes marks, so it never makes a sixth X, and its undo is checked by a property (no period above 5 X after undoing a clear).      |
| 2. Nothing changes by itself           | Yes  | The clear only happens after the coach confirms (RF-089, RF-090); the confirmation closes only with its buttons. Locking and unlocking change no data (RF-109). Nothing is cleared, locked or unlocked by a timer: only the coach's hold unlocks.                                                                                                 |
| 3. Offline and no data leaving         | Yes  | No new dependency, no network. `usePreventRemove` on web also guards page unload; the app is not built for web.                                                                                                                                                                                                                                   |
| 4. Every tap is saved at once          | Yes  | A confirmed clear is written in one SQLite transaction before it is published (RF-091), through `commitMarkChange`; a failed write publishes nothing (RF-092). The lock is not data and is not saved (RF-108, decided by Fernando).                                                                                                               |
| 5. Children's data                     | Yes  | No new stored field and no logs. The accessible phrase of a player in red uses the name already on screen; nothing leaves the device.                                                                                                                                                                                                             |
| 6. Simple                              | Yes  | One button and one confirmation to clear, one button to lock; no new table, no migration, no new repository function, no new dependency. The lock is one boolean in the existing session store.                                                                                                                                                   |
| 7. In Spanish                          | Yes  | The eleven keys of the spec's approved table go to `src/i18n/es.json` (T106, T110, T112–T114); no other text is added. Separators joined in an accessible label (", ") are punctuation, as the grid's labels already use.                                                                                                                         |
| 8. The repository is the source        | Yes  | Spec, plan, tasks, ADR-008, the notes on spec 001 and every review go to `main` in the PR. Every colour and its contrast is written in this plan and checked by a test.                                                                                                                                                                           |
| 9. A single rules file                 | Yes  | No rule outside `AGENTS.md`. The task-ID change is an ADR (ADR-008) and touches the planner role and the tasks template, not a second rules file.                                                                                                                                                                                                 |
| 10. Machines check and people decide   | Yes  | Contrast ratios, "no warning colour by default", "nothing changes while locked" and "clear then undo gives the grid back" are tests. What only a device can show (the iOS swipe, TalkBack, sleep, the header width) is listed in T118. Fernando approves the plan and the five pending questions.                                                 |
| 11. Whoever writes does not review     | Yes  | Codex reviews the branch with `scripts/review.sh`; Security audits it (it touches navigation and deletes data).                                                                                                                                                                                                                                   |
| 12. Nothing is invented                | Yes  | Every behaviour is in the spec (D53–D78). The five open points the spec leaves to the plan or does not cover are questions in "Pending", each with a recommendation; nothing is coded on them before Fernando answers.                                                                                                                            |
| 13. Process proportional to the change | Yes  | Large level, full flow, one delivery. The reading changes of spec 001 are recorded as notes there (T102), keeping it "Closed".                                                                                                                                                                                                                    |
| 14. Small, checkable steps             | Yes  | 19 tasks of at most three hours, one commit each, `verify.sh` green after each.                                                                                                                                                                                                                                                                   |
| 15. Nothing is coded without approval  | Yes  | The plan is a draft; no code before Fernando approves the spec and this plan.                                                                                                                                                                                                                                                                     |
| 16. Rules only in `src/domain/`        | Yes  | Clearing and "is there any mark" are domain functions (`clear-grid.ts`). Who is in red and which cells are light red still come from the domain through the view. The interface only picks a colour from a flag (`row-colors.ts`, no rule); the lock is not a regulation rule, and the store, not the interface, refuses actions while it is set. |
| 17. A single code style                | Yes  | Existing layers and the ESLint limits; new names enter the glossary through ADR-008 before any code uses them (T101).                                                                                                                                                                                                                             |
| 18. Tests look for bugs                | Yes  | Every task has the seven kinds of scenario; spec examples as tables; a fast-check property for clear and undo; the whole-session property of spec 001 (T098) learns the clear and the lock; mutation testing ≥ 80 % and coverage ≥ 90 % of `src/domain/`.                                                                                         |
| 19. Explain before and after           | Yes  | This section, and `summary.md` in T119.                                                                                                                                                                                                                                                                                                           |

## Deliveries

One delivery on the current branch, `002-match-screen-improvements`, which already holds the clarified spec. The spec, this plan, `tasks.md`, ADR-008, the phase 4 `review.md` and the code all go to `main` in one PR, "002: match screen improvements", once T119 is done. There is no documentation-only PR: ADR-004 asks for it only when a spec is split into deliveries. If Fernando chooses two deliveries (Pending 1), the split is: D1 = T101–T107 and a reduced T116 and T118 (US3, US2), D2 = T108–T119, with a `002-match-screen-improvements-spec` branch first, as ADR-004 says.

The spec goes to "In progress" in T101 and to "Closed" in T119.

## Design

### Data

No change. No new table, column or migration. The clear writes through the existing `saveCellChanges(db, matchId, changes)` of `src/data/grid-repository.ts`, which already writes any number of cell changes in one transaction and checks that every entry belongs to the match before the first write (RF-056, RF-085). A clear of a full grid (12 players, 8 periods, 2 overtimes) is at most 120 deletions in one transaction.

### Domain: types and functions

One new file, `src/domain/clear-grid.ts`:

```ts
/** RF-089: the same grid with every mark deleted; format, overtimes and call-up untouched. */
export function clearMarks(grid: MatchGrid): MatchGrid;
/** RF-094: whether any cell of the grid holds a mark (X or circled X). */
export function hasAnyMark(grid: MatchGrid): boolean;
```

- `clearMarks` returns `{ ...grid, marks: {} }`; it never mutates its argument.
- `hasAnyMark` looks only at the cells that exist (`cellExists`), so a stray key never makes the button active.
- Nothing else in `src/domain/` changes. The undo entry of a clear is `undoEntryFor(before, clearMarks(before))`, which already holds the previous state of every changed cell; `undoLast` already restores them in one step, X last so that no period goes above 5 X, and skips cells that no longer exist (RF-086). Who is in red, which cells are light red and the legend do not change (spec scope).
- **Mutation testing:** this is the only change in `src/domain/`, so from T108 on `verify.sh` runs Stryker on every local run (it compares the branch with `main`).

### State

**The view.** `MatchView` (in `src/state/match-view.ts`) gains `canClearGrid: boolean`, from `hasAnyMark(grid)` (RF-094). `RowView.isInRed` and `CellView.isLightRed` already exist and do not change.

**The session store** (`src/state/match-session-store.ts`) gains:

```ts
readonly locked: boolean; //        RF-102: memory only, false in EMPTY (RF-108)
lock(): void; //                    RF-102: does nothing while a question is open (E-063)
unlock(): void; //                  RF-106, RF-107
clearGrid(): SaveResult; //         RF-089, RF-091, RF-092, RF-093, RF-094
```

- **`src/state/match-session-lock.ts` (new):** `createLockActions(host)` with `lock` and `unlock`, and `isLocked(host)`. `lock` sets `locked: true` only when the session is open and nothing is pending; `unlock` sets it to `false`. Neither reads or writes the database, touches the history or `saveFailed`, or publishes a new view (RF-109).
- **`EMPTY`** gains `locked: false`, so `openMatch` and `closeMatch` leave the match unlocked (RF-108: leaving and reopening). The screen reopens the session only when it is not already open for its match, so coming back from the background or rotating keeps the lock (E-060, E-061); a new process starts with a new store, so closing the app unlocks (E-059).
- **Guards (RF-103).** These actions start with `if (isLocked(host)) return { kind: "unchanged" }`, before any read: `tapCell`, `openCellMenu`, `undo`, `addOvertime`, `removeLastOvertime`, `addToCallUp`, `removeFromCallUp`, `createPlayerInMatch`, `changeFormat`, `clearGrid`. A refused action reads and writes nothing, pushes and drops no undo entry, and leaves `saveFailed` as it was. The interface cannot reach the call-up, the details or a new player while locked, but a deep link can open those routes over the locked grid (`src/app/+native-intent.ts`), so the store is where "nothing changes" is enforced, as with the questions (D3-7). The answers to a question are not guarded: a question can never be open while locked (`lock` refuses while one is pending, and nothing can open one while locked); a property test pins that invariant. `refreshCandidates` only reads and is not guarded.
- **`src/state/match-session-clear.ts` (new):** `createClearActions(host)` with `clearGrid()`:
  1. locked or a question pending → `unchanged` (RF-103, D78, E-065);
  2. no open match or `!hasAnyMark(grid)` → `unchanged`, nothing read or written (RF-094, E-042);
  3. otherwise `commitMarkChange(host, current, clearMarks(current.grid))`: the team's players are read first, `saveCellChanges` writes every emptied cell in one transaction, one undo entry is pushed, and `publish` recomputes the warnings and the view (RF-091). A read or write that throws changes no grid, pushes no entry and sets `saveFailed` (RF-092), as every other change of marks.
- **The whole-session property** of spec 001 (`src/state/match-session-store.sequences.properties.test.ts`, T098) gets `clearGrid`, `lock` and `unlock` steps in its generator (`tests/support/session-arbitraries.ts`, `session-interpreter.ts`, `session-reference.ts`), so "never a sixth X" and "the database holds what was published" are also checked across clears and locks, plus "a step taken while locked changes neither the grid, the history nor the database".

### Interface and navigation

#### Colours

The app has no dark theme: Expo Router uses its light default theme whatever the system setting (checked in `node_modules/expo-router/build/ExpoRoot.js` and the vendored `DefaultTheme`, background `rgb(242, 242, 242)`), and `app.json`'s `"userInterfaceStyle": "automatic"` only affects system pieces such as the status bar and the native pickers. So the grid sets an explicit colour on every background and every text it draws, and the same ratios hold with the system in light or dark mode; T118 looks at it with the device in dark mode. A dark theme belongs to the visual design spec announced in `docs/architecture.md`.

| Name, file                                      | Colour    | Used for                                                                              |
| ----------------------------------------------- | --------- | ------------------------------------------------------------------------------------- |
| `GRID_TEXT`, `grid-colors.ts`                   | `#111827` | Number, name, counter, X, the circle of a circled X, header titles, «!» and «≠»       |
| `ROW_BASE`, `grid-colors.ts`                    | `#ffffff` | First, third… player row (player column and cells)                                    |
| `ROW_SHADE`, `grid-colors.ts`                   | `#f3f4f6` | Second, fourth… player row: the "very light" alternate shading (D60)                  |
| `HEADER_ROW`, `grid-colors.ts`                  | `#e5e7eb` | The header row of periods and the corner above the player column                      |
| `GRID_LINE`, `grid-colors.ts`                   | `#9ca3af` | 1-point line on the right and bottom of every cell, player-column row and header cell |
| `RED_ROW`, `warning-colors.ts` (replaces `RED`) | `#fca5a5` | The whole row of a player in red (RF-098)                                             |
| `LIGHT_RED`, `warning-colors.ts`                | `#fee2e2` | Fill of a light red cell (was `#fecaca`; Pending 4)                                   |
| `LIGHT_RED_BORDER`, `warning-colors.ts`         | `#b91c1c` | 2-point border of every light red cell, in any row (RF-099)                           |
| Warning banner, `rule-impossible-banner.tsx`    | `#fecaca` | Unchanged                                                                             |
| Hint, `lock-hint.tsx`                           | `#111827` | Hint background, with white text                                                      |
| Unlock progress, `unlock-control.tsx`           | `#1d4ed8` | 4-point bar filling under «Desbloquear», on a `#e5e7eb` track                         |
| Blocked control, existing                       | `#9ca3af` | Text of a greyed button and tint of the header back button while locked               |

WCAG 2.x contrast ratios, computed with the relative luminance formula (T104 writes the same computation as a test and fails below each threshold):

| Pair                                                    | Ratio           | Required               |
| ------------------------------------------------------- | --------------- | ---------------------- |
| `GRID_TEXT` on `ROW_BASE`                               | 17.74:1         | 4.5:1 text, 3:1 marks  |
| `GRID_TEXT` on `ROW_SHADE`                              | 16.12:1         | 4.5:1                  |
| `GRID_TEXT` on `HEADER_ROW` («Pantalla bloqueada», «!») | 14.33:1         | 4.5:1                  |
| `GRID_TEXT` on `RED_ROW` (RF-100)                       | 9.35:1          | 4.5:1 text, 3:1 marks  |
| `GRID_TEXT` on `LIGHT_RED`                              | 14.52:1         | 4.5:1                  |
| `LIGHT_RED_BORDER` on `LIGHT_RED`                       | 5.30:1          | 3:1 (non-text, RF-099) |
| `LIGHT_RED_BORDER` on `RED_ROW`                         | 3.41:1          | 3:1 (non-text, RF-099) |
| `LIGHT_RED_BORDER` on `ROW_BASE` / `ROW_SHADE`          | 6.47:1 / 5.88:1 | 3:1                    |
| White hint text on `#111827`                            | 17.74:1         | 4.5:1                  |
| «Desbloquear» `#1d4ed8` on white                        | 6.70:1          | 4.5:1                  |
| Progress `#1d4ed8` on its track `#e5e7eb`               | 5.41:1          | 3:1 (non-text)         |
| «Limpiar cuadrícula» `#b00020` on white / on `#f2f2f2`  | 7.33:1 / 6.54:1 | 4.5:1                  |

Told apart, not required to reach a ratio (they are fills that differ by hue as well as by lightness): `RED_ROW` against `ROW_BASE` 1.90:1 and against `ROW_SHADE` 1.72:1; `RED_ROW` against the banner `#fecaca` 1.31:1 and against `LIGHT_RED` 1.55:1 (three different reds, RF-098, RF-099); `GRID_LINE` against `ROW_BASE` 2.54:1, `ROW_SHADE` 2.31:1, `HEADER_ROW` 2.05:1 and `RED_ROW` 1.34:1 (grey on pink; if T118 finds the lines faint in a red row, `GRID_LINE` becomes `#6b7280`, 4.83:1 on white, recorded in "Deviations"). A greyed control at 2.54:1 is an inactive control, which WCAG exempts. No neutral colour is red, so a grid with no warnings shows no warning colour (RF-096); a test checks that no neutral colour has a red channel above its green or its blue one (they are greys, slightly blue), and that none equals a warning colour.

#### The grid (US2, US3)

- **`src/ui/grid/row-colors.ts` (new, pure):** `rowBackground(index, isInRed)` → `RED_ROW` when in red, else `ROW_SHADE` for odd indexes and `ROW_BASE` for even ones. No rule: it only reads the view's flag.
- **`GridCell`:** new prop `rowBackground: string`. Its pressable draws `borderRightWidth: 1`, `borderBottomWidth: 1`, `borderColor: GRID_LINE`, and `backgroundColor: rowBackground`; a light red cell draws `LIGHT_RED` and `LIGHT_RED_BORDER` with `borderWidth: 2` instead. The X and the circle use `GRID_TEXT`. Borders are inside the cell's width and height, so `gridLayout` and `viewportLayout` do not change and every size rule of RF-078–RF-081 holds as before (RF-097).
- **`PlayerColumn`:** each row gets `rowBackground(index, row.isInRed)`, the same bottom and right line, and `GRID_TEXT` for number, name and counter; the name is never red any more (D64). The name's `accessibilityLabel` is the name plus `grid.playerInRedLabel` when `isInRed` (RF-111); nothing else of what is read changes.
- **`ColumnHeader` and the header row:** `HEADER_ROW` background, the same lines, `GRID_TEXT`.
- **`MatchGrid`:** passes each row's background to its cells, gives the corner above the player column the header row's look, and draws `grid.locked` («Pantalla bloqueada», 12 points, bold, up to two lines) in that corner while locked (RF-102). New props: `locked: boolean` and `onLockedPress: () => void`.
- **Free periods and overtimes** in a red row are shaded red like the rest of the row, but never light red and never «!» (D62, RF-006 as read by spec 002).

#### Clear in the details (US1)

- **`src/ui/match-clear-grid.tsx` (new):** `ClearGridButton({ matchId })`. It reads `view.canClearGrid` from the session store and draws «Limpiar cuadrícula» (`grid.clear`) with the outline style of «Borrar partido»; with `canClearGrid` false it is `disabled`, greyed, `accessibilityState={{ disabled: true }}`, and pressing it opens nothing (RF-094, E-042). Pressing it opens a `ChoiceDialog` in confirm mode with `confirm.clearGrid.title`, `.message`, `.confirm` and «Cancelar», which closes only with its buttons, like every confirmation of spec 001 (RF-090, E-038). «Limpiar» calls `clearGrid()`; `saved` closes the dialog and the screen stays on the details (Pending 3); `saveFailed` closes it and shows `SaveErrorBanner` under the button (RF-092, E-039); `unchanged` closes it.
- **`src/app/matches/[matchId]/edit.tsx`:** `Details` renders `<ClearGridButton />` between «Guardar» and the footer with «Borrar partido», away from the grid (D59).

#### The lock (US4)

- **«Bloquear»:** `GridButtons` (`grid-toolbar.tsx`) draws «Deshacer», then «Bloquear» (`grid.lock`), then «Añadir prórroga» and «Quitar prórroga», in the header or in the toolbar as RF-076 says (D59). Pressing it calls `lock()` at once, with no confirmation (RF-102, D67). While locked, the same place shows the `UnlockControl`.
- **Blocked controls (RF-103, D70):** while locked, «Deshacer», «Añadir prórroga», «Quitar prórroga», «Convocatoria» and «Editar» stay where they are with their text in the greyed colour and `accessibilityState={{ disabled: true }}`, but stay pressable: a press calls `onLockedPress` (the hint) and nothing else; «Quitar prórroga» never opens its confirmation. `ToolbarButton` and `ActionButton` gain a `locked` prop for this. Cells keep their look, so the grid can be read (RF-104), get `accessibilityState={{ disabled: true }}`, and a tap or a long press on any cell, empty or marked, calls `onLockedPress` and never `tapCell` or `openCellMenu`.
- **«Pantalla bloqueada»:** in the grid's corner (see "The grid"). It takes no height. The greyed buttons and «Desbloquear» show the locked state too when a phone has scrolled the corner out of view.
- **The hint (RF-105):** `src/ui/grid/lock-hint.tsx` (new): `useLockHint()` returns `{ visible, show, hide }`; `show` makes it visible and (re)starts a 3,000 ms `setTimeout` that hides it, cleared on unmount and on unlock. `LockHint` is absolutely positioned at the bottom centre of the grid area (inside a wrapper around `MatchGrid`, so it never covers «Desbloquear»), `pointerEvents="none"` so the grid still scrolls under it, white 16-point text `grid.lockedHint` on `#111827`, `accessibilityLiveRegion="polite"`. It takes no layout space.
- **«Desbloquear» (RF-106, RF-107):** `src/ui/grid/unlock-control.tsx` (new): `UnlockControl({ onUnlock })`, a `Pressable` with the label `grid.unlock`, `accessibilityHint` `grid.unlockHint`, at least 44 points high. `onPressIn` starts `Animated.timing(progress, { toValue: 1, duration: 2000, useNativeDriver: false })` with a completion callback that calls `onUnlock()` only when `finished` is true; `onPressOut` (release, or the finger leaving the control) stops it and sets the progress back to 0, so the next hold starts again. The 4-point bar's width is the animated value, so what the coach sees and the moment of unlocking share one clock. A long press anywhere else never unlocks (it only shows the hint). `accessibilityActions={[{ name: "unlock", label: t("grid.unlock") }]}` and `onAccessibilityAction` unlock at once for VoiceOver and TalkBack (D71); a plain double tap is a quick press and release and does not unlock.
- **Leaving the match (RF-103, RF-105, RF-110):** `src/ui/grid/use-match-lock.tsx` (new) reads `locked` from the session store, owns the hint, and calls `usePreventRemove(locked, () => show())` from `expo-router`. The match screen sets `headerTintColor` to the greyed colour while locked (with `headerRight`, in its existing `useLayoutEffect`), so the native back button looks blocked.
  - **What the SDK 58 docs and code say (read on 2026-12-03):** `https://docs.expo.dev/router/advanced/prevent-screen-removal.md` and `https://docs.expo.dev/versions/v58.0.0/sdk/router.md`: `usePreventRemove(preventRemove, callback?, options?)`, available from SDK 58, "prevents the screen from being removed while `preventRemove` is `true` and calls `callback` with the blocked navigation action"; the docs do not list which gestures it covers. The installed `expo-router` 58.0.34 vendors React Navigation's native stack (`build/react-navigation/native-stack/views/NativeStackView.native.js`): it passes `preventNativeDismiss: isRemovalPrevented` to each `ScreenStackItem` of react-native-screens (iOS cancels the native swipe-back and the header back and reports it with `onNativeDismissCancelled`, which dispatches a pop that the hook blocks), sets `gestureEnabled` to `false` on Android because Android back is handled in JavaScript, and turns `headerBackButtonMenuEnabled` off on a prevented screen. `https://docs.expo.dev/router/advanced/stack.md`: `gestureEnabled` (iOS) "Whether you can use gestures to dismiss this screen", `headerBackVisible`, `headerLeft` replaces the back button. `https://docs.expo.dev/llms.txt` has no page on `BackHandler`.
  - **Android:** the router turns the system Back button and gesture into a "go back" that `usePreventRemove` blocks (`predictiveBackGestureEnabled` is already `false` in `app.json`). T115 proves it in Jest with React Native's `BackHandler` mock and T117 and T118 on the emulator and a device. **Fallback** if it does not hold on a device: a `BackHandler.addEventListener("hardwareBackPress", …)` inside `useFocusEffect` that returns `true` and shows the hint while locked, recorded in "Deviations".
- **Not blocked (D73, out of scope):** going home, switching apps, notifications; Guided Access and screen pinning; a deep link opening another route over the grid (the store refuses any change from it; recorded under "Risks").

#### Header width with «Bloquear» (Pending 5)

Estimates at 16-point semibold (about 8.5 points per letter), to be confirmed on the device in T118:

| Header content (tablet or phone in landscape)           | Today's spacing (12 / 8) | Proposed in the header (8 / 4) |
| ------------------------------------------------------- | ------------------------ | ------------------------------ |
| Five buttons with an overtime, no «Bloquear» (spec 001) | about 630 + 80 of system | —                              |
| Six buttons with «Bloquear»                             | about 715 + 80 = 795     | about 645 + 80 = 725           |
| Six with «Desbloquear» (locked)                         | about 740 + 80 = 820     | about 670 + 80 = 750           |

The 5th-generation iPad in portrait is 768 points wide: only the proposed spacing fits, with about 18 points to spare. A phone in landscape of 667 points (iPhone SE) does not fit five buttons with an overtime even today; that is not new and is recorded as a risk.

#### Texts

`src/i18n/es.json`, only the keys of the spec's approved table: `grid.clear`, `confirm.clearGrid.title`, `confirm.clearGrid.message`, `confirm.clearGrid.confirm` (T110); `warning.playerInRed` changed to «Fila en rojo: no cumple la regla del tramo.» and `grid.playerInRedLabel` (T106); `grid.lock`, `grid.locked` (T112); `grid.lockedHint` (T113); `grid.unlock`, `grid.unlockHint` (T114).

## New dependencies

| Package | Version | Reason                                                                                                                                                                                                                    | Alternative without dependency | Security review |
| ------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | --------------- |
| —       | —       | None. `Animated`, `Pressable`, accessibility actions and `BackHandler` are React Native; `usePreventRemove` is in the installed `expo-router` 58. No haptics (`expo-haptics`) and no keep-awake (`expo-keep-awake`, D77). | —                              | —               |

## Risks

| Risk                                                                                                 | Likelihood                      | Mitigation                                                                                                                                                                                                                                             |
| ---------------------------------------------------------------------------------------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| The header with «Bloquear» does not fit the 5th-generation iPad in portrait with an overtime.        | High with today's spacing       | Pending 5; tested in the assembled screen at 768 × 1024 with an overtime (configuration only, Jest has no layout); measured on the iPad in T118; a finding to Fernando if it is still cut.                                                             |
| `usePreventRemove` does not stop the iOS swipe-back or Android Back on a real device.                | Low (read in the vendored code) | Jest for the router's back and `BackHandler`; Maestro swipe from the left edge on iOS and `back` on Android (T117); device check (T118); `BackHandler` fallback for Android.                                                                           |
| `Animated.timing`'s completion callback does not run under Jest fake timers.                         | Medium                          | The Test designer checks it first in T114; if it does not, the unlock uses one `setTimeout` of 2,000 ms started and cleared with the animation, recorded in "Deviations".                                                                              |
| Existing tests that read the red name (`color: RED`) or "no background" fail when the row is shaded. | Certain                         | Listed by task ("Existing tests updated here"); they are rewritten to read the row's background, keeping their intent (who is in red, no warning colour by default). The spec changed how the player in red is drawn, so this is not weakening a test. |
| The old legend text is asserted literally in Maestro flows and test helpers.                         | Certain                         | T106 changes `e2e/us4-warnings.yaml`, `e2e/us5-subs.yaml`, `tests/support/warning-reading.ts` and `tests/support/call-up-screen.ts` with `es.json`, so no `assertNotVisible` of the old text passes for the wrong reason.                              |
| Grey lines look faint inside a red row (1.34:1).                                                     | Medium                          | Device check (T118); fallback `GRID_LINE` `#6b7280`.                                                                                                                                                                                                   |
| A deep link opens the call-up or the details over a locked grid.                                     | Low                             | Not blocked (out of scope); every store action refuses while locked, so nothing changes. Security looks at it in T119.                                                                                                                                 |
| The lock hint covers the last rows of a phone for 3 seconds.                                         | Certain, small                  | It never catches touches, the grid scrolls under it, and it disappears by itself (D70).                                                                                                                                                                |
| Mutation testing slows every local run from T108.                                                    | Certain                         | `STRYKER_INCREMENTAL=1`; full runs only in T108, the tasks that change `tests/support/` and T119.                                                                                                                                                      |
| Maestro cannot hold a button for a set time.                                                         | Medium                          | A `swipe` that starts and ends on the same point with a `duration` holds it; if a platform turns it into a tap, the 1-second release is proven in Jest only and on the device (T118).                                                                  |

## Test strategy

- **Domain (T108):** `it.each` tables for E-034, E-035, E-041 and E-042 through `clearMarks`, `hasAnyMark`, `undoEntryFor` and `undoLast`; fast-check properties on random valid grids of the three formats (existing generators in `tests/support/`, unchanged): the clear keeps format, overtimes and call-up and leaves no mark; undoing its entry gives the same grid back; the warnings of a cleared grid equal those of the same call-up with no marks; `hasAnyMark` is false exactly when every cell is empty. Coverage ≥ 90 % and Stryker ≥ 80 %.
- **State (T103, T109, T111):** the real in-memory database (`tests/support/`), a new store on the same database to prove what was saved, spies that make the read or the write throw, and the whole-session property extended with clear, lock and unlock.
- **Interface (T104–T107, T110, T112–T115):** React Native Testing Library with real stores; styles read with `StyleSheet.flatten`; screen tests through `renderRouter` at 375 × 667, 667 × 375, 1024 × 768 and 768 × 1024 with an overtime (configuration only, as in spec 001); Jest fake timers for the hint and the hold; `fireEvent(element, "accessibilityAction", { nativeEvent: { actionName: "unlock" } })`; the router's back and `BackHandler` for leaving; `AppState` events for the background.
- **Maestro (T116, T117):** new flows `e2e/002-red-row.yaml`, `e2e/002-clear-grid.yaml` and `e2e/002-lock.yaml`, on a phone in portrait, each with a static Jest test in `tests/e2e/` and its IDs in `name`.
- **By hand (T118):** what neither Jest nor Maestro can prove: colours and lines as seen, the iOS swipe, TalkBack and VoiceOver, sleep and the app switcher, the header width on the iPad, dark mode.
- **Tests that only pin existing behaviour.** T103's view examples pass as soon as they are written, because spec 002 does not change who is in red (RF-098: same conditions). They are written first, as in spec 001's T019, so E-043–E-048 are pinned at the view before the interface changes; the Test designer records that they were green on first run, and why.

## ADR

[ADR-008](../../docs/decisions/ADR-008-spec-002-glossary-and-task-ids.md), proposed: the glossary rows of D76 plus the code names of this plan, the "Visual design" sentence that names the new colour file, and global task IDs from spec 002 on (Pending 2). It is accepted, and applied, in T101, before any code. No constitution change: Fernando confirmed that the lock fits principle 1 (D75).

## Deviations

| Date | What changes from the plan | Reason | Approved by |
| ---- | -------------------------- | ------ | ----------- |
