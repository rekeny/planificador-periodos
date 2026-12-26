import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";

import { ChoiceDialog } from "./choice-dialog";

// Only what a question shows: the received team never reaches the interface.
type ImportQuestion =
  | {
      readonly kind: "summary";
      readonly name: string;
      readonly playerCount: number;
    }
  | {
      readonly kind: "nameInUse";
      readonly name: string;
      readonly newName: string;
    };

interface ImportQuestionsProps {
  /** `null` while there is nothing to ask. */
  readonly question: ImportQuestion | null;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}

/**
 * The one question of an import before the team is saved: the summary (RF-123) or, when the
 * received name is in use, the name question, with no field to type another (RF-127, RF-128).
 */
export function ImportQuestions({
  question,
  onConfirm,
  onCancel,
}: ImportQuestionsProps): ReactElement {
  const { t } = useTranslation();
  const name = question?.name ?? "";
  const texts =
    question?.kind === "nameInUse"
      ? {
          title: t("confirm.nameInUse.title", { name }),
          message: t("confirm.nameInUse.message", {
            newName: question.newName,
          }),
          confirmLabel: t("confirm.nameInUse.confirm"),
        }
      : {
          title: t("confirm.importTeam.title", { name }),
          message: t("confirm.importTeam.message", {
            count: question?.playerCount ?? 0,
          }),
          confirmLabel: t("confirm.importTeam.confirm"),
        };
  return (
    <ChoiceDialog
      mode="confirm"
      visible={question !== null}
      {...texts}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}
