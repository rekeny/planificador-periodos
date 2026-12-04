import { createStore } from "zustand/vanilla";
import type { StoreApi } from "zustand/vanilla";
import type { AppDatabase } from "@/data/database-types";
import { loadGridRecords } from "@/data/grid-repository";
import { listPlayers } from "@/data/player-repository";
import type { CellMenuChoice } from "@/domain/cell-menu";
import type { Format } from "@/domain/format";
import type { Cell, MatchGrid } from "@/domain/grid";
import type { UndoEntry } from "@/domain/undo";
import { evaluateWarnings, type Warnings } from "@/domain/warnings";
import { createCallUpActions } from "@/state/match-session-call-up";
import { createClearActions } from "@/state/match-session-clear";
import { createFormatActions } from "@/state/match-session-format";
import { createLockActions } from "@/state/match-session-lock";
import { createMarksActions } from "@/state/match-session-marks";
import { createMenuActions } from "@/state/match-session-menu";
import { createQuestionsActions } from "@/state/match-session-questions";
import { createUndoActions } from "@/state/match-session-undo";
import { gridFromRecords } from "@/state/match-session-grid";
import { buildMatchView, type MatchView } from "@/state/match-view";
import type { SaveResult } from "@/state/save-result";

export interface MatchSessionState {
  readonly status: "closed" | "open" | "notFound";
  readonly grid: MatchGrid | null;
  readonly warnings: Warnings | null; // evaluateWarnings(grid) (RF-060)
  readonly view: MatchView | null; //    what the interface draws
  readonly history: readonly UndoEntry[]; // memory only (RF-057, RF-082)
  readonly pending: PendingQuestion | null; // D3: the question waiting for the coach
  readonly saveFailed: boolean; //       RF-085
  readonly locked: boolean; //           RF-102: memory only, false in EMPTY (RF-108)
  openMatch(id: number): void;
  closeMatch(): void;
  addToCallUp(playerId: number): SaveResult; //       RF-032
  removeFromCallUp(entryId: number): SaveResult; //   RF-033, RF-034
  createPlayerInMatch(input: { name: string; number: string }): SaveResult; // RF-035
  refreshCandidates(): void; //                       RF-023, RF-032 (players deactivated since)
  tapCell(cell: Cell): SaveResult; //                 RF-044, RF-048, RF-049, RF-051
  addOvertime(): SaveResult; //                       RF-058
  removeLastOvertime(): SaveResult; //                RF-059
  undo(): SaveResult; //                              RF-055, RF-057, RF-086
  answerSub(): SaveResult; //                         RF-046
  answerStarter(): SaveResult; //                     RF-047 (opens the choice, writes nothing)
  chooseReplaced(entryId: number): SaveResult; //     RF-047, RF-057
  confirmRemove(): SaveResult; //                     RF-050, RF-054
  cancelQuestion(): void; //                          RF-045, RF-050
  openCellMenu(cell: Cell): SaveResult; //            RF-052 (opens the menu, writes nothing)
  chooseCellMenuOption(choice: CellMenuChoice): SaveResult; // RF-052, RF-053
  changeFormat(format: Format): SaveResult; //        RF-038, RF-040, RF-086
  lock(): void; //                                    RF-102: does nothing while a question is open (E-063)
  unlock(): void; //                                  RF-106, RF-107
  clearGrid(): SaveResult; //                         RF-089, RF-091, RF-093, RF-094
}

export type PendingQuestion =
  | { readonly kind: "subOrStarter"; readonly cell: Cell } //          RF-045
  | { readonly kind: "chooseReplaced"; readonly cell: Cell } //        RF-047, RF-053
  | { readonly kind: "confirmRemoveStarter"; readonly cell: Cell } //  RF-050, RF-052
  | { readonly kind: "cellMenu"; readonly cell: Cell }; //             RF-052

export type MatchSessionStore = StoreApi<MatchSessionState>;

const EMPTY = {
  grid: null,
  warnings: null,
  view: null,
  history: [],
  pending: null,
  saveFailed: false,
  locked: false,
} as const;

type Published = Pick<MatchSessionState, "grid" | "warnings" | "view"> & {
  readonly teamId: number;
};

function load(db: AppDatabase, matchId: number): Published | undefined {
  const records = loadGridRecords(db, matchId);
  if (records === undefined) {
    return undefined;
  }
  const grid = gridFromRecords(records);
  const warnings = evaluateWarnings(grid);
  const teamPlayers = listPlayers(db, records.match.teamId);
  const view = buildMatchView({
    matchId,
    grid,
    warnings,
    history: [],
    teamPlayers,
  });
  return { grid, warnings, view, teamId: records.match.teamId };
}

export function createMatchSessionStore(db: AppDatabase): MatchSessionStore {
  // The open match's team: the grid does not hold it and the call-up actions need it.
  let teamId: number | undefined;
  return createStore<MatchSessionState>()((set, get) => ({
    status: "closed",
    ...EMPTY,
    ...createCallUpActions({ db, get, set, teamId: () => teamId }),
    ...createMarksActions({ db, get, set, teamId: () => teamId }),
    ...createUndoActions({ db, get, set, teamId: () => teamId }),
    ...createQuestionsActions({ db, get, set, teamId: () => teamId }),
    ...createMenuActions({ db, get, set, teamId: () => teamId }),
    ...createFormatActions({ db, get, set, teamId: () => teamId }),
    ...createClearActions({ db, get, set, teamId: () => teamId }),
    ...createLockActions({ db, get, set, teamId: () => teamId }),
    openMatch(id) {
      try {
        const loaded = load(db, id);
        teamId = loaded?.teamId;
        set(
          loaded === undefined
            ? { status: "notFound", ...EMPTY }
            : {
                status: "open",
                ...EMPTY,
                grid: loaded.grid,
                warnings: loaded.warnings,
                view: loaded.view,
              },
        );
      } catch {
        // A read that throws shows the same "not found" screen, with no new text (T041).
        teamId = undefined;
        set({ status: "notFound", ...EMPTY });
      }
    },
    closeMatch() {
      teamId = undefined;
      set({ status: "closed", ...EMPTY });
    },
  }));
}
