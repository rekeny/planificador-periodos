import { clearMarks, hasAnyMark } from "@/domain/clear-grid";
import { openMatchOf, type CallUpHost } from "@/state/match-session-call-up";
import { commitMarkChange } from "@/state/match-session-commit";
import { isLocked } from "@/state/match-session-lock";
import { hasPendingQuestion } from "@/state/match-session-pending";
import type { MatchSessionState } from "@/state/match-session-store";
import type { SaveResult } from "@/state/save-result";

type Actions = Pick<MatchSessionState, "clearGrid">;

/**
 * Empties every mark of the open match, saved at once with one undo entry (RF-089, RF-091, RF-093).
 * With a question open, no open match or no mark, nothing is read or written (RF-094, D78).
 */
function clear(host: CallUpHost): SaveResult {
  if (isLocked(host)) {
    return { kind: "unchanged" };
  }
  const current = openMatchOf(host);
  if (
    hasPendingQuestion(host) ||
    current === null ||
    !hasAnyMark(current.grid)
  ) {
    return { kind: "unchanged" };
  }
  return commitMarkChange(host, current, clearMarks(current.grid));
}

export function createClearActions(host: CallUpHost): Actions {
  return { clearGrid: () => clear(host) };
}
