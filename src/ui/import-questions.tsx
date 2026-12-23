import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";

import { ChoiceDialog } from "./choice-dialog";

// Only what the question shows: the received team never reaches the interface.
interface ImportSummary {
  readonly name: string;
  readonly playerCount: number;
}

interface ImportQuestionsProps {
  /** `null` while there is nothing to ask. */
  readonly summary: ImportSummary | null;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}

/** The question of an import: the summary before the team is saved (RF-123). */
export function ImportQuestions({
  summary,
  onConfirm,
  onCancel,
}: ImportQuestionsProps): ReactElement {
  const { t } = useTranslation();
  return (
    <ChoiceDialog
      mode="confirm"
      visible={summary !== null}
      title={t("confirm.importTeam.title", { name: summary?.name ?? "" })}
      message={t("confirm.importTeam.message", {
        count: summary?.playerCount ?? 0,
      })}
      confirmLabel={t("confirm.importTeam.confirm")}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}
