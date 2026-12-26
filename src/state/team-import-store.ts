// The session of one import, one per reader screen: from the texts the camera reads to a saved or
// cancelled team. It is never saved, so leaving the reader imports nothing (RF-120, RF-130).
import { createStore } from "zustand/vanilla";
import type { StoreApi } from "zustand/vanilla";
import type { AppDatabase } from "@/data/database-types";
import { listTeams } from "@/data/team-repository";
import { importedTeamName } from "@/domain/imported-team-name";
import type { SharedTeam } from "@/domain/team-code";
import { decodeTeamCode } from "@/domain/team-code-decode";
import type { SquadStore } from "@/state/squad-store";

export type ImportMessage = "notATeam" | "newerVersion";

export type ImportStep =
  | { readonly kind: "reading"; readonly message: ImportMessage | null }
  | {
      readonly kind: "summary";
      readonly name: string;
      readonly playerCount: number;
    }
  | {
      readonly kind: "nameInUse";
      readonly name: string;
      readonly newName: string;
    }
  | { readonly kind: "saved"; readonly teamId: number }
  | { readonly kind: "cancelled" }
  | { readonly kind: "failed" };

export interface TeamImportState {
  readonly step: ImportStep;
  /** A text the camera read; only heeded while `reading`, so one code opens one question (D108). */
  codeRead(text: string): void;
  /** Creates the team of the open question. */
  confirm(): void;
  /** Drops the team of the open question. */
  cancel(): void;
}

export type TeamImportStore = StoreApi<TeamImportState>;

/** The received team and the name it would be saved under, while its question is open. */
interface Question {
  readonly team: SharedTeam;
  readonly name: string;
}

interface Opened {
  readonly step: ImportStep;
  readonly question: Question;
}

/** The summary (RF-123), or the single name question when the name is taken (RF-127). */
function openQuestion(db: AppDatabase, team: SharedTeam): Opened {
  const existing = listTeams(db).map((other) => other.name);
  const result = importedTeamName(team.name, existing);
  if (result.kind === "free") {
    const playerCount = team.players.length;
    return {
      step: { kind: "summary", name: result.name, playerCount },
      question: { team, name: result.name },
    };
  }
  const { newName } = result;
  return {
    step: { kind: "nameInUse", name: team.name, newName },
    question: { team, name: newName },
  };
}

export function createTeamImport(
  db: AppDatabase,
  squad: SquadStore,
): TeamImportStore {
  return createStore<TeamImportState>()((set, get) => {
    // Out of the state, so the screen cannot pass another team or name to be saved.
    let question: Question | null = null;

    /** The open question, which can be answered only once. */
    function takeQuestion(): Question | null {
      const taken = question;
      question = null;
      return taken;
    }

    function fail(failure: "saveFailed" | "readFailed"): void {
      squad.getState().markImportFailure(failure);
      set({ step: { kind: "failed" } });
    }

    return {
      step: { kind: "reading", message: null },
      codeRead(text) {
        if (get().step.kind !== "reading") return;
        const reading = decodeTeamCode(text);
        if (reading.kind !== "team") {
          set({ step: { kind: "reading", message: reading.kind } });
          return;
        }
        let opened: Opened;
        try {
          opened = openQuestion(db, reading.team);
        } catch {
          fail("readFailed");
          return;
        }
        question = opened.question;
        set({ step: opened.step });
      },
      confirm() {
        const taken = takeQuestion();
        if (taken === null) return;
        const result = squad.getState().importTeam(taken.team, taken.name);
        if (result.kind === "saveFailed") {
          fail("saveFailed");
          return;
        }
        set({ step: { kind: "saved", teamId: result.teamId } });
      },
      cancel() {
        if (takeQuestion() === null) return;
        set({ step: { kind: "cancelled" } });
      },
    };
  });
}
