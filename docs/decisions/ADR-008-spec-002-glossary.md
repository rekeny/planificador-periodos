# ADR-008 · Glossary terms of spec 002 and the grid colour file

- **Status:** Accepted <!-- Proposed | Accepted | Superseded by ADR-NNN -->
- **Date:** 2026-12-03
- **Decided by:** Fernando, 2026-12-03 (chat, «Sí, apruebo»), with the approval of spec 002 and its plan, which lists this ADR

## Context

Spec 002 (`specs/002-match-screen-improvements/`) adds three concepts that the code will name: clearing the grid, the locked match screen, and the row in red. Fernando approved their Spanish words on 2026-12-03 (spec 002, D76). The glossary of `docs/architecture.md` says that a new concept is added there before it is used in the code, and the file is part of the architecture, so adding rows needs an approved ADR (constitution, `AGENTS.md` rule 11), as ADR-006 did for the D3 terms of spec 001.

The plan of spec 002 also adds a second colour file, `src/ui/theme/grid-colors.ts`, with the neutral colours of the grid lines and row shading (RF-095, RF-096) and the colours of the lock's hint and unlock control. The "Visual design" section of `docs/architecture.md` says there is only "a minimal file with the warning colours", so that sentence changes too.

## Decision

1. **Glossary.** Add these rows to the glossary of `docs/architecture.md`, before any code uses the names:

   | In the app (Spanish)                      | Meaning                                                                                                                    | In the code                                             |
   | ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
   | Limpiar la cuadrícula                     | Delete every mark of a match at once; the call-up, the format, the overtime columns and the details stay                   | `clearMarks`, `hasAnyMark`, `clearGrid`, `canClearGrid` |
   | Pantalla bloqueada; Bloquear, Desbloquear | The match screen locked by the coach so that nothing on it changes anything; held «Desbloquear» unlocks it; never saved    | `locked`, `lock`, `unlock`, `isLocked`, `UnlockControl` |
   | —                                         | The short message on how to unlock, shown by a tap on something blocked                                                    | `LockHint`, `useLockHint`                               |
   | Fila en rojo                              | How a «Jugador en rojo» is drawn: the whole row shaded red, from the player column to the last overtime. Not a new warning | `isInRed` (unchanged), `RED_ROW`                        |

2. **Visual design.** The sentence of `docs/architecture.md`, "Visual design", becomes: "For now there are only basic components and two minimal colour files: the warning colours (`src/ui/theme/warning-colors.ts`) and the neutral colours of the grid and of the lock (`src/ui/theme/grid-colors.ts`, spec 002). Making the app nicer and easier to use will be a spec of its own later on."

## Discarded alternatives

- **Using the names without glossary rows:** breaks the rule "a new concept is added here before it is used in the code".
- **Putting the grid's neutral colours in `warning-colors.ts`:** that file says "nothing is coloured by default (RF-061)"; mixing neutral greys into it blurs which colours are warnings, which is what RF-096 asks to keep apart.
- **Making task IDs global in this ADR:** proposed in the first draft and declined by Fernando on 2026-12-03 (chat, «Sí, acepto las cinco», option 2 of the plan's pending points): task IDs stay per spec, as ADR-004 says.

## Consequences

- The glossary grows by four rows and the "Visual design" sentence changes. No layer, convention or rule changes, and the constitution does not change.
- No spec 002 code uses these names before the documentation commit that accepts this ADR (task T001 of spec 002). If Fernando rejects or renames a term, the Planner renames it in `plan.md` and `tasks.md` first.
